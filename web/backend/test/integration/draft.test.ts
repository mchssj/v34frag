import { createClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { admin, createUser, local, localEnv } from './local';

// Draft de capitanes por la API (replanteos 173 y 175). La lógica la prueban docs/bitacora/2026-12-03-torneo-con-draft/
// pruebas/prueba_173.sql y la de 2026-12-05-arreglos-qa; acá, las rutas: permisos, el ETag, el cierre, los capitanes, el
// turno vencido, los equipos de draft y los mensajes de la API.
//
// Necesita jugadores del ranking de la temporada (la copia local de producción los tiene): no se pueden crear sin
// partidas. Entra como ellos con un magic link de la base local, sin crear cuentas. Al final borra el torneo, que se lleva
// sus anotados, sus equipos de draft y sus avisos, y la cuenta de admin que crea.
const app = createApp();
const env = localEnv();
type U = Awaited<ReturnType<typeof createUser>>;

async function req(method: string, path: string, opts: { token?: string; body?: unknown; headers?: Record<string, string> } = {}) {
  const res = await app.request(
    path,
    {
      method,
      headers: {
        ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}),
        ...(opts.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...opts.headers,
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    },
    env,
  );
  const text = await res.text();
  return { status: res.status, etag: res.headers.get('ETag'), body: text ? JSON.parse(text) : null };
}

/** Sesión de una cuenta que ya existe (un jugador del ranking), como e2e/qa/sesion.sh. */
async function sessionOf(userId: string): Promise<string> {
  const a = admin();
  const email = (await a.auth.admin.getUserById(userId)).data.user?.email;
  if (!email) throw new Error(`sin correo: ${userId}`);
  const link = await a.auth.admin.generateLink({ type: 'magiclink', email });
  if (link.error) throw link.error;
  const anon = createClient(local().API_URL, local().ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const v = await anon.auth.verifyOtp({ type: 'magiclink', token_hash: link.data.properties.hashed_token });
  if (v.error || !v.data.session) throw v.error ?? new Error('sin sesión');
  return v.data.session.access_token;
}

let adm: U;
let ev = '';
let other = '';
const tokens = new Map<string, string>(); // player_id -> token
const userOf = new Map<string, string>(); // player_id -> user_id
const tokenOf = async (playerId: string) => {
  let t = tokens.get(playerId);
  if (!t) {
    t = await sessionOf(userOf.get(playerId)!);
    tokens.set(playerId, t);
  }
  return t;
};

beforeAll(async () => {
  const a = admin();
  // Jugadores comunes del ranking, sin baneo: los anotados.
  const el = (await a.rpc('draft_eligible' as never)).data as { player_id: string; user_id: string }[] | null;
  const roles = new Map(
    ((await a.from('profiles').select('id, role').in('id', (el ?? []).map((x) => x.user_id))).data ?? []).map((p) => [p.id, p.role]),
  );
  const users = (el ?? []).filter((x) => roles.get(x.user_id) === 'user').slice(0, 12);
  if (users.length < 10) throw new Error(`Hacen falta 10 jugadores comunes en el ranking de la copia local (hay ${users.length})`);
  for (const x of users) userOf.set(x.player_id, x.user_id);
  adm = await createUser({ role: 'admin' });
  const created = await req('POST', '/api/v1/events', {
    token: adm.token,
    body: {
      name: `Draft de prueba ${Math.random().toString(36).slice(2, 8)}`,
      template: 'single',
      team_source: 'draft',
      draft: { mode: 'turns', max_teams: 2, signup_closes_at: new Date(Date.now() + 3_600_000).toISOString() },
    },
  });
  expect(created.status).toBe(201);
  ev = created.body.id;
  const normal = await req('POST', '/api/v1/events', { token: adm.token, body: { name: `Normal de prueba ${Math.random().toString(36).slice(2, 8)}`, template: 'single' } });
  expect(normal.status).toBe(201);
  other = normal.body.id;
}, 120_000);

afterAll(async () => {
  const a = admin();
  // El trigger events_gone_draft_teams borra los equipos de draft; events_gone_notifications, los avisos.
  if (ev) await a.from('events').delete().eq('id', ev);
  if (other) await a.from('events').delete().eq('id', other);
  if (adm) await a.auth.admin.deleteUser(adm.id);
}, 60_000);

const state = async (token?: string) => (await req('GET', `/api/v1/events/${ev}/draft`, { token })).body;

describe('torneo con draft por la API', () => {
  it('el estado se ve sin sesión y responde 304 si no cambió', async () => {
    const first = await req('GET', `/api/v1/events/${ev}/draft`);
    expect(first.status).toBe(200);
    expect(first.body.status).toBe('signup');
    expect(first.etag).toBeTruthy();
    const again = await req('GET', `/api/v1/events/${ev}/draft`, { headers: { 'If-None-Match': first.etag! } });
    expect(again.status).toBe(304);
  });

  it('las rutas del draft sobre un torneo normal lo dicen', async () => {
    const r = await req('POST', `/api/v1/events/${other}/draft/close-signup`, { token: adm.token });
    expect(r.status).toBe(409);
    expect(r.body.error.message).toBe('Este torneo no arma los equipos con draft');
  });

  it('cómo se arman los equipos no se cambia con un PATCH', async () => {
    const r = await req('PATCH', `/api/v1/events/${ev}`, { token: adm.token, body: { team_source: 'signup' } });
    expect(r.status).toBe(400);
  });

  it('la hora del draft: en el pasado no, y null la quita', async () => {
    const past = await req('PUT', `/api/v1/events/${ev}/draft`, { token: adm.token, body: { scheduled_at: '2020-01-01T00:00:00Z' } });
    expect(past.status).toBe(409);
    const soon = new Date(Date.now() + 86_400_000).toISOString();
    expect((await req('PUT', `/api/v1/events/${ev}/draft`, { token: adm.token, body: { scheduled_at: soon } })).status).toBe(204);
    expect((await state()).scheduled_at).not.toBeNull();
    expect((await req('PUT', `/api/v1/events/${ev}/draft`, { token: adm.token, body: { scheduled_at: null } })).status).toBe(204);
    expect((await state()).scheduled_at).toBeNull();
  });

  it('los jugadores se anotan; la vista previa es solo de quien gestiona', async () => {
    for (const pid of userOf.keys()) {
      const r = await req('POST', `/api/v1/events/${ev}/draft/signup`, { token: await tokenOf(pid), body: { play: true } });
      expect(r.status, `anotar ${pid}`).toBe(200);
      expect(r.body.status).toBe('accepted');
    }
    const s = await state(await tokenOf([...userOf.keys()][0]!));
    expect(s.signed_up).toBeGreaterThanOrEqual(10);
    expect(s.me.entry).toBe('accepted');
    expect(s.me.banned).toBe(false);
    expect((await req('GET', `/api/v1/events/${ev}/draft/preview`, { token: await tokenOf([...userOf.keys()][0]!) })).status).toBe(403);
    const pv = await req('GET', `/api/v1/events/${ev}/draft/preview`, { token: adm.token });
    expect(pv.status).toBe(200);
    expect(pv.body.players.every((p: { banned: boolean }) => typeof p.banned === 'boolean')).toBe(true);
  }, 120_000);

  it('el cierre arma los equipos; un jugador no lo puede cerrar', async () => {
    const pid = [...userOf.keys()][0]!;
    expect((await req('POST', `/api/v1/events/${ev}/draft/close-signup`, { token: await tokenOf(pid) })).status).toBe(403);
    const r = await req('POST', `/api/v1/events/${ev}/draft/close-signup`, { token: adm.token });
    expect(r.status).toBe(200);
    expect(r.body.status).toBe('built');
    expect((await state()).teams).toBe(2);
  });

  it('los capitanes aceptan, el draft empieza y el turno vencido se elige al azar', async () => {
    expect((await req('POST', `/api/v1/events/${ev}/draft/captains`, { token: adm.token })).status).toBe(204);
    const caps = (await state(adm.token)).captains.filter((c: { status: string }) => c.status === 'invited');
    expect(caps).toHaveLength(2);
    for (const c of caps) {
      if (!userOf.has(c.player_id)) {
        // El capitán puede ser un anotado de otro rol que quedó primero por puntaje: no pasa con estos 12, pero por las dudas.
        const u = (await admin().from('players').select('user_id').eq('id', c.player_id).single()).data!;
        userOf.set(c.player_id, u.user_id as string);
      }
      const r = await req('POST', `/api/v1/events/${ev}/draft/captain-answer`, { token: await tokenOf(c.player_id), body: { accept: true } });
      expect(r.status, `capitán ${c.player_id}`).toBe(204);
    }
    expect((await state()).status).toBe('ready');
    expect((await req('POST', `/api/v1/events/${ev}/draft/start`, { token: adm.token })).status).toBe(204);
    const s = await state();
    expect(s.status).toBe('picking');
    // El turno del primer capitán vence (como si nadie lo hubiera mirado) y él intenta elegir tarde.
    await admin().from('event_drafts').update({ turn_ends_at: new Date(Date.now() - 60_000).toISOString() } as never).eq('event_id', ev);
    const late = await req('POST', `/api/v1/events/${ev}/draft/picks`, {
      token: await tokenOf(s.current.player_id),
      body: { player_id: s.pool.find((p: { team_id: string | null; pot: string }) => !p.team_id && p.pot === 'pot1').player_id },
    });
    expect(late.status).toBe(409);
    expect(late.body.error.message).toMatch(/se eligió al azar/);
    const after = await state();
    expect(after.picks).toHaveLength(1);
    expect(after.picks[0].auto).toBe(true);
  }, 120_000);

  it('el equipo de draft: kind draft, su plantel, y la lista de Administración solo con su filtro', async () => {
    const s = await state();
    const team = s.captains[0].team.id as string;
    const t = await req('GET', `/api/v1/teams/${team}`);
    expect(t.status).toBe(200);
    expect(t.body.kind).toBe('draft');
    expect(t.body.next_name_change_at).toBeNull();
    expect(t.body.draft_event.id).toBe(ev);
    const m = await req('GET', `/api/v1/teams/${team}/members?active=true`);
    expect(m.body.total).toBeGreaterThanOrEqual(1);
    const all = await req('GET', `/api/v1/admin/teams?q=${encodeURIComponent(s.captains[0].team.name)}&per=50`, { token: adm.token });
    expect(all.status).toBe(200);
    expect(all.body.items.some((x: { id: string }) => x.id === team)).toBe(false);
    const drafts = await req('GET', `/api/v1/admin/teams?filter=draft&q=${encodeURIComponent(s.captains[0].team.name)}&per=50`, { token: adm.token });
    expect(drafts.body.items.some((x: { id: string }) => x.id === team)).toBe(true);
    // Mi equipo: el capitán llega a su equipo de draft; Mis equipos (los oficiales) no lo lista.
    const capToken = await tokenOf(s.captains[0].player_id);
    const mine = await req('GET', '/api/v1/me/draft-teams', { token: capToken });
    expect(mine.status).toBe(200);
    expect(mine.body.items).toContainEqual(expect.objectContaining({ id: team, my_role: 'leader', event: expect.objectContaining({ id: ev }) }));
    expect((await req('GET', '/api/v1/me/teams', { token: capToken })).body.some((x: { id: string }) => x.id === team)).toBe(false);
    const free = s.pool.find((p: { team_id: string | null; pot: string }) => !p.team_id && p.pot !== 'captain')?.player_id as string | undefined;
    if (free && userOf.has(free)) {
      const none = await req('GET', '/api/v1/me/draft-teams', { token: await tokenOf(free) });
      expect(none.body.items.some((x: { event: { id: string } }) => x.event.id === ev)).toBe(false);
    }
    expect((await req('GET', '/api/v1/me/draft-teams')).status).toBe(401);
  });

  it('nadie reporta el nombre del equipo en el que juega', async () => {
    const s = await state();
    const cap = s.captains[0];
    const r = await req('POST', `/api/v1/teams/${cap.team.id}/name-reports`, { token: await tokenOf(cap.player_id), body: { reason: 'other' } });
    expect(r.status).toBe(409);
  });

  it('cancelar el torneo cierra el draft', async () => {
    expect((await req('POST', `/api/v1/events/${ev}/cancel`, { token: adm.token })).status).toBeLessThan(300);
    expect((await state(adm.token)).status).toBe('closed');
    expect((await req('POST', `/api/v1/events/${ev}/draft/pause`, { token: adm.token })).status).toBe(409);
  });
});
