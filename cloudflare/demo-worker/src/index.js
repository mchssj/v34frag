/**
 * Worker de demos de v34frag (ver docs/bitacora/2026-10-12-demos-r2-worker).
 *
 * Cron cada 10 minutos: pide a Supabase las partidas con la demo pendiente (demo_pending), baja cada
 * demo del servidor por la API de Pterodactyl (con el panel y la key de ese servidor, ver panelFor) y la sube
 * a R2 en stream (sin cargarla en memoria).
 * Marca el resultado con demo_mark y, si DELETE_AFTER_UPLOAD = "true", borra la demo del servidor.
 * Si el servidor no tiene key o el panel no deja entrar (401/403/404, 5xx o sin respuesta), la pasa a la cola
 * de SFTP con demo_fallback, sin gastar intento: la baja la tarea del VPS
 * (ver docs/bitacora/2026-10-28-demos-servidores-externos).
 * Cron diario: demo_expire marca como vencidas las que pasaron RETENTION_DAYS (R2 las borra con su regla).
 * Cron de recorte (TRIM_CRON, dos veces por día): si el bucket pasa de R2_MAX_BYTES, borra las demos y los volcados
 * más viejos hasta quedar en R2_TARGET_BYTES; las partidas pasan antes a vencidas con demo_evict
 * (ver docs/bitacora/2026-11-10-r2-tope-10gb).
 *
 * Hay dos Workers con este código (docs/bitacora/2026-12-31-csgo-primeras-partidas): el de v34 (wrangler.toml, cuenta
 * de Agus) y el de los demás juegos, hoy solo CS:GO (wrangler.csgo.toml, cuenta de Daniel), cada uno con su bucket y su tope. ONLY_SERVERS y
 * SKIP_SERVERS (panel_server_id separados por comas) dicen qué servidores atiende cada uno.
 *
 * Rutas:
 *   GET /demo/<match_uid>      descarga pública, con un nombre legible
 *   GET /run?key=<ADMIN_KEY>   corre el cron a mano (para probar) y devuelve lo que hizo
 *   GET /trim?key=<ADMIN_KEY>  corre el recorte a mano; con &dry=1 solo dice qué borraría
 *   POST /crash?key=<CRASH_KEY> recibe un volcado de Accelerator (MinidumpUrl en core.cfg del servidor)
 *                              y lo guarda en R2 como crashes/<fecha>-<id>.dmp (+ .txt y .json)
 *                              (ver docs/bitacora/2026-10-14-crash-servidor-accelerator)
 */

const UID_RE = /^[A-Za-z0-9_-]{6,80}$/;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const demo = url.pathname.match(/^\/demo\/([A-Za-z0-9_-]{6,80})(?:\.dem)?$/);
    if (demo && (request.method === 'GET' || request.method === 'HEAD')) return download(env, demo[1], request.method);
    if (url.pathname === '/crash' && request.method === 'POST') {
      if (!env.CRASH_KEY || url.searchParams.get('key') !== env.CRASH_KEY) return text('Forbidden', 403);
      return saveCrash(env, request);
    }
    if (url.pathname === '/run') {
      if (!env.ADMIN_KEY || url.searchParams.get('key') !== env.ADMIN_KEY) return text('Forbidden', 403);
      return json(await uploadPending(env));
    }
    if (url.pathname === '/trim') {
      if (!env.ADMIN_KEY || url.searchParams.get('key') !== env.ADMIN_KEY) return text('Forbidden', 403);
      return json(await trimBucket(env, url.searchParams.get('dry') === '1'));
    }
    return text('Not found', 404);
  },

  async scheduled(event, env, ctx) {
    if (event.cron === env.EXPIRE_CRON) {
      ctx.waitUntil(supabase(env, 'demo_expire', { p_days: Number(env.RETENTION_DAYS) || 90 })
        .then((n) => console.log(`demo_expire: ${n} vencidas`)));
    } else if (event.cron === env.TRIM_CRON) {
      ctx.waitUntil(trimBucket(env, false).then((r) => console.log(JSON.stringify(r))));
    } else {
      ctx.waitUntil(uploadPending(env).then((r) => console.log(JSON.stringify(r))));
    }
  },
};

// ---------------------------------------------------------------------------------------------
// Subida
// ---------------------------------------------------------------------------------------------

async function uploadPending(env) {
  const out = { pending: 0, results: [] };
  // Se piden 50 y se toman 10 propias: las del otro Worker no tapan a las de este.
  const pending = (await supabase(env, 'demo_pending', { p_limit: 50 })).filter((m) => isMine(env, m)).slice(0, 10);
  out.pending = pending.length;
  if (!pending.length) return out;

  // Un listado por servidor del panel (normalmente uno solo). Si el listado falla por acceso, se guarda el
  // error y todas las demos de ese servidor pasan a SFTP en esta vuelta.
  const listings = new Map();
  for (const m of pending) {
    const r = { uid: m.external_id };
    out.results.push(r);
    try {
      if (!UID_RE.test(m.external_id)) throw new Error('uid inválido');
      const panel = panelFor(env, m);
      if (!panel.key) {
        await toSftp(env, m, r, 'el servidor no tiene key del panel');
        continue;
      }
      if (!listings.has(m.panel_server_id)) {
        listings.set(m.panel_server_id, await listDemos(env, panel).catch((e) => {
          if (e instanceof PanelError && e.fallback) return e;
          throw e;
        }));
      }
      const listing = listings.get(m.panel_server_id);
      if (listing instanceof PanelError) {
        await toSftp(env, m, r, listing.message);
        continue;
      }
      const file = listing.get(`${m.external_id}.dem`);
      if (!file) {
        r.status = await supabase(env, 'demo_mark', { p_uid: m.external_id, p_result: 'retry' });
        r.note = 'la demo no está en el servidor';
        continue;
      }
      const key = r2Key(m);
      let size;
      try {
        size = await copyToR2(env, panel, file, key);
      } catch (e) {
        if (e instanceof PanelError && e.fallback) {
          await toSftp(env, m, r, e.message);
          continue;
        }
        throw e;
      }
      r.status = await supabase(env, 'demo_mark', { p_uid: m.external_id, p_result: 'uploaded', p_key: key, p_size: size });
      r.via = 'api';
      r.key = key;
      r.size = size;
      if (env.DELETE_AFTER_UPLOAD === 'true') {
        await ptero(panel, '/files/delete', { root: panel.dir, files: [file.name] });
        r.deleted = true;
      }
    } catch (e) {
      r.error = String(e && e.message ? e.message : e);
      try {
        r.status = await supabase(env, 'demo_mark', { p_uid: m.external_id, p_result: 'retry' });
      } catch (e2) {
        r.mark_error = String(e2 && e2.message ? e2.message : e2);
      }
    }
  }
  return out;
}

/** Si este Worker atiende al servidor de esa partida. */
function isMine(env, m) {
  const has = (list) => list.split(',').includes(m.panel_server_id);
  return env.ONLY_SERVERS ? has(env.ONLY_SERVERS) : !has(env.SKIP_SERVERS || '');
}

/** La API no sirve para esta demo: a la cola de SFTP (sin gastar intento). */
async function toSftp(env, m, r, reason) {
  r.fallback = reason;
  r.status = await supabase(env, 'demo_fallback', { p_uid: m.external_id, p_reason: reason });
}

/** Demos del servidor: Map nombre -> { name, size }. */
async function listDemos(env, panel) {
  const list = await ptero(panel, `/files/list?directory=${encodeURIComponent(panel.dir)}`);
  const map = new Map();
  for (const { attributes: f } of list.data) if (f.is_file && f.name.endsWith('.dem')) map.set(f.name, { name: f.name, size: f.size });
  return map;
}

/**
 * Volcado de Accelerator: un formulario con upload_file_minidump (el .dmp), upload_file_metadata
 * (mapa, línea de arranque, versiones y, si se puede, la consola) y algunos campos sueltos.
 * Accelerator anota lo que devolvemos en logs/accelerator.log ("Uploaded crash dump: ...").
 */
async function saveCrash(env, request) {
  const form = await request.formData();
  const dump = form.get('upload_file_minidump');
  if (!dump || typeof dump === 'string') return text('Falta upload_file_minidump', 400);
  if (dump.size > 64 * 1024 * 1024) return text('Volcado demasiado grande', 413);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..*$/, '');
  const id = `${stamp}-${crypto.randomUUID().slice(0, 8)}`;
  const fields = {};
  for (const [k, v] of form.entries()) {
    if (typeof v === 'string') fields[k] = v.slice(0, 200);
  }
  await env.DEMOS.put(`crashes/${id}.dmp`, dump.stream(), { httpMetadata: { contentType: 'application/octet-stream' } });
  const meta = form.get('upload_file_metadata');
  if (meta && typeof meta !== 'string') {
    await env.DEMOS.put(`crashes/${id}.txt`, meta.stream(), { httpMetadata: { contentType: 'text/plain; charset=utf-8' } });
  }
  await env.DEMOS.put(`crashes/${id}.json`, JSON.stringify({ received: new Date().toISOString(), size: dump.size, fields }, null, 2));
  return text(`Crash ID: ${id}`);
}

/** Baja la demo del nodo y la sube a R2 en stream. Devuelve el tamaño subido; falla si no coincide. */
async function copyToR2(env, panel, file, key) {
  const dl = await ptero(panel, `/files/download?file=${encodeURIComponent(`${panel.dir}/${file.name}`)}`);
  const resp = await fetch(dl.attributes.url, { headers: { 'User-Agent': 'v34frag-demos' } });
  if (!resp.ok || !resp.body) throw new Error(`el nodo respondió ${resp.status}`);
  const len = Number(resp.headers.get('content-length'));
  if (!(len > 0)) throw new Error('el nodo no informó el tamaño');
  if (len !== file.size) throw new Error(`tamaño distinto: listado ${file.size}, descarga ${len} (¿se está grabando?)`);

  // R2 necesita el largo del stream; FixedLengthStream además falla si llegan bytes de más o de menos.
  const fixed = new FixedLengthStream(len);
  const pipe = resp.body.pipeTo(fixed.writable);
  const obj = await env.DEMOS.put(key, fixed.readable, {
    httpMetadata: { contentType: 'application/octet-stream' },
    customMetadata: { source: file.name },
  });
  await pipe;
  if (obj.size !== file.size) {
    await env.DEMOS.delete(key);
    throw new Error(`R2 guardó ${obj.size} bytes de ${file.size}`);
  }
  return obj.size;
}

/** demos/AAAA/MM/<uid>.dem, con la fecha de la partida. */
function r2Key(m) {
  const d = new Date(m.played_at || Date.now());
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `demos/${d.getUTCFullYear()}/${mm}/${m.external_id}.dem`;
}

// ---------------------------------------------------------------------------------------------
// Recorte: el bucket no pasa de R2_MAX_BYTES
// ---------------------------------------------------------------------------------------------

/** Lo que se puede borrar para liberar espacio: las demos y los volcados. Lo demás cuenta pero no se toca. */
const TRIM_PREFIXES = ['demos/', 'crashes/'];

async function trimBucket(env, dry) {
  const max = Number(env.R2_MAX_BYTES) || 10e9;
  const target = Number(env.R2_TARGET_BYTES) || 9.5e9;
  const objects = await listAll(env.DEMOS);
  const total = objects.reduce((n, o) => n + o.size, 0);
  const out = { total, max, target, objects: objects.length, deleted: 0, freed: 0, after: total, dry };
  if (total <= max) return out;

  const candidates = objects.filter((o) => TRIM_PREFIXES.some((p) => o.key.startsWith(p)));
  const victims = pickOldest(candidates, total, target);
  out.freed = victims.reduce((n, o) => n + o.size, 0);
  out.after = total - out.freed;
  out.keys = victims.map((o) => o.key);
  if (out.after > target) out.note = 'no alcanza con las demos y los volcados para bajar al objetivo';
  if (dry || !victims.length) return out;

  // Primero la base: si después falla el borrado, en la próxima vuelta siguen siendo los más viejos.
  const demoKeys = out.keys.filter((k) => k.startsWith('demos/'));
  for (let i = 0; i < demoKeys.length; i += 1000) {
    out.expired = (out.expired || 0) + (await supabase(env, 'demo_evict', { p_keys: demoKeys.slice(i, i + 1000) }));
  }
  for (let i = 0; i < out.keys.length; i += 1000) await env.DEMOS.delete(out.keys.slice(i, i + 1000));
  out.deleted = victims.length;
  delete out.keys;
  const gone = new Set(victims);
  out.oldest_kept = objects.filter((o) => !gone.has(o)).sort(byUploaded)[0]?.uploaded ?? null;
  return out;
}

/** Todos los objetos del bucket: { key, size, uploaded (ISO) }. */
async function listAll(bucket) {
  const all = [];
  let cursor;
  do {
    const page = await bucket.list({ cursor, limit: 1000 });
    for (const o of page.objects) all.push({ key: o.key, size: o.size, uploaded: new Date(o.uploaded).toISOString() });
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return all;
}

function byUploaded(a, b) {
  return a.uploaded < b.uploaded ? -1 : a.uploaded > b.uploaded ? 1 : a.key < b.key ? -1 : 1;
}

/** Los candidatos más viejos que hay que borrar para que total quede en target o menos (los que haya, si no alcanzan). */
export function pickOldest(candidates, total, target) {
  const picked = [];
  let left = total;
  for (const o of [...candidates].sort(byUploaded)) {
    if (left <= target) break;
    picked.push(o);
    left -= o.size;
  }
  return picked;
}

// ---------------------------------------------------------------------------------------------
// Descarga pública
// ---------------------------------------------------------------------------------------------

async function download(env, uid, method) {
  const q = `matches?select=game,demo_key,demo_status,map,score1,score2,status,played_at&external_id=eq.${encodeURIComponent(uid)}`;
  const rows = await rest(env, q);
  const m = rows[0];
  if (!m) return text('Esa partida no existe.', 404);
  // Las de los demás juegos están en el otro Worker: la web usa un solo link para todas.
  if (m.game !== 'v34' && env.OTHER_DEMOS_URL) return Response.redirect(`${env.OTHER_DEMOS_URL}/demo/${uid}`, 302);
  if (m.demo_status === 'expired') return text('La demo de esta partida ya venció.', 410);
  if (m.demo_status !== 'uploaded' || !m.demo_key) return text('La demo de esta partida todavía no está disponible.', 404);

  const obj = method === 'HEAD' ? await env.DEMOS.head(m.demo_key) : await env.DEMOS.get(m.demo_key);
  if (!obj) return text('No se encontró el archivo de la demo.', 404);
  const headers = new Headers({
    'Content-Type': 'application/octet-stream',
    'Content-Length': String(obj.size),
    'Content-Disposition': `attachment; filename="${friendlyName(m)}"`,
    'Cache-Control': 'public, max-age=86400',
    ETag: obj.httpEtag,
  });
  return new Response(method === 'HEAD' ? null : obj.body, { headers });
}

/** v34frag_2026-10-12_dust2_16-12.dem (las canceladas terminan en _cancelada). */
function friendlyName(m) {
  const d = new Date(m.played_at || Date.now());
  const date = d.toISOString().slice(0, 10);
  const map = String(m.map || 'mapa').replace(/[^A-Za-z0-9_-]+/g, '') || 'mapa';
  const score = m.score1 != null && m.score2 != null ? `_${m.score1}-${m.score2}` : '';
  const cancelled = m.status === 'cancelled' ? '_cancelada' : '';
  return `v34frag_${date}_${map}${score}${cancelled}.dem`;
}

// ---------------------------------------------------------------------------------------------
// APIs
// ---------------------------------------------------------------------------------------------

/**
 * Panel y key de un servidor (ver docs/bitacora/2026-10-26-demos-rbk y 2026-10-28-demos-servidores-externos):
 *   - URL: game_servers.panel_url o, si está vacía, PTERO_PANEL_URL (Extreme Host).
 *   - Key: PTERO_KEY_<panel_server_id> si existe (otra cuenta, como RBK) y, si no, PTERO_PANEL_API_KEY (la de
 *     nuestra cuenta), pero solo en nuestro panel: nunca se manda a otro. Sin key, la demo va por SFTP.
 *   - Carpeta: DEMO_DIR_<panel_server_id> si existe (los de CS:GO las guardan en /csgo) y, si no, DEMO_DIR.
 */
function panelFor(env, m) {
  return {
    server: m.panel_server_id,
    url: m.panel_url || env.PTERO_PANEL_URL,
    key: env[`PTERO_KEY_${m.panel_server_id}`] || (m.panel_url ? null : env.PTERO_PANEL_API_KEY),
    dir: env[`DEMO_DIR_${m.panel_server_id}`] || env.DEMO_DIR,
  };
}

/** Error del panel. fallback: es de acceso (401/403/404, 5xx o sin respuesta) y la demo puede ir por SFTP. */
class PanelError extends Error {
  constructor(message, status) {
    super(message);
    this.fallback = status === 0 || status === 401 || status === 403 || status === 404 || status >= 500;
  }
}

async function ptero(panel, path, body) {
  const what = `Pterodactyl ${path.split('?')[0]}`;
  let resp;
  try {
    resp = await fetch(`${panel.url}/api/client/servers/${panel.server}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: `Bearer ${panel.key}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'User-Agent': 'v34frag-demos',
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    throw new PanelError(`${what}: sin respuesta (${e && e.message ? e.message : e})`, 0);
  }
  if (!resp.ok) throw new PanelError(`${what}: HTTP ${resp.status}`, resp.status);
  return resp.status === 204 ? null : resp.json();
}

/** Llama a una función del Worker en Supabase (todas reciben el token del Worker). */
async function supabase(env, fn, args) {
  const resp = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: supabaseHeaders(env, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ p_token: env.DEMO_WORKER_TOKEN, ...args }),
  });
  if (!resp.ok) throw new Error(`Supabase ${fn}: HTTP ${resp.status} ${(await resp.text()).slice(0, 200)}`);
  return resp.json();
}

/** Lectura pública (las mismas tablas que lee la web). */
async function rest(env, query) {
  const resp = await fetch(`${env.SUPABASE_URL}/rest/v1/${query}`, { headers: supabaseHeaders(env) });
  if (!resp.ok) throw new Error(`Supabase: HTTP ${resp.status}`);
  return resp.json();
}

function supabaseHeaders(env, extra = {}) {
  return { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${env.SUPABASE_ANON_KEY}`, ...extra };
}

function json(data) {
  return new Response(JSON.stringify(data, null, 2), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}

function text(body, status) {
  return new Response(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
