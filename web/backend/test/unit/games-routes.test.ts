import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { makeApp, testEnv } from '../helpers';
import { makeKey, signToken, userClaims, type TestKey } from '../jwt';

// Juegos habilitables (replanteo 189) con PostgREST simulado. Las reglas (solo admin, v34 fijo, el tope de un aviso por
// día, los bloqueos) las prueba la base: docs/bitacora/2026-12-14-juegos-habilitables/pruebas/prueba_189.sql.
const USER = '77777777-7777-4777-8777-777777777777';
let key: TestKey;
beforeAll(async () => {
  key = await makeKey();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

type Call = { method: string; url: string; body: string | null };
function postgrest(handler: (url: URL) => Response | undefined) {
  const calls: Call[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const raw = String(input instanceof Request ? input.url : input);
      const method = (input instanceof Request ? input.method : init.method) ?? 'GET';
      calls.push({ method, url: decodeURIComponent(raw), body: typeof init.body === 'string' ? init.body : null });
      if (raw.endsWith('/auth/v1/.well-known/jwks.json')) return Response.json({ keys: [key.jwk] });
      return handler(new URL(raw)) ?? new Response('no simulado: ' + raw, { status: 599 });
    }),
  );
  return calls;
}
const role = (r: string) => (u: URL) => (u.pathname.endsWith('/profiles') ? Response.json({ role: r }) : undefined);
async function call(method: string, path: string, body?: unknown, auth = true) {
  const headers: Record<string, string> = {};
  if (auth) headers.Authorization = `Bearer ${await signToken(key, userClaims(USER))}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  return makeApp().request(path, { method, headers, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) }, testEnv());
}

describe('GET /api/v1/games', () => {
  it('sin sesión: pagina, filtra y ordena en la base', async () => {
    const calls = postgrest((u) =>
      u.pathname.endsWith('/games')
        ? new Response(JSON.stringify([{ code: 'csgo', name: 'CS:GO', enabled: false, enabled_changed_at: '2026-12-14T10:00:00Z' }]), {
            status: 200, headers: { 'Content-Type': 'application/json', 'Content-Range': '0-0/1' },
          })
        : undefined,
    );
    const res = await call('GET', '/api/v1/games?enabled=false&page=1&per=5', undefined, false);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      items: [{ code: 'csgo', name: 'CS:GO', enabled: false, changed_at: '2026-12-14T10:00:00Z' }], total: 1, page: 1, per: 5,
    });
    const url = calls.find((c) => c.url.includes('/games'))!.url;
    expect(url).toContain('enabled=eq.false');
    expect(url).toContain('order=sort.asc,code.asc');
    expect(url).toContain('offset=0');
    expect(url).toContain('limit=5');
  });
  it('rechaza un per fuera de rango', async () => {
    postgrest(() => undefined);
    expect((await call('GET', '/api/v1/games?per=500', undefined, false)).status).toBe(400);
  });
});

describe('PUT /api/v1/admin/games/{code}', () => {
  it('admin: llama a la base y devuelve si avisó', async () => {
    const r = { code: 'csgo', name: 'CS:GO', enabled: true, changed_at: '2026-12-14T10:00:00Z', notified: true };
    const calls = postgrest((u) => role('admin')(u) ?? (u.pathname.endsWith('/rpc/admin_set_game_enabled') ? Response.json(r) : undefined));
    const res = await call('PUT', '/api/v1/admin/games/csgo', { enabled: true });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(r);
    expect(JSON.parse(calls.find((c) => c.url.includes('/rpc/admin_set_game_enabled'))!.body!)).toEqual({ p_game: 'csgo', p_enabled: true });
  });
  it('sin sesión 401, sin ser admin 403', async () => {
    postgrest(role('moderator'));
    expect((await call('PUT', '/api/v1/admin/games/csgo', { enabled: false }, false)).status).toBe(401);
    expect((await call('PUT', '/api/v1/admin/games/csgo', { enabled: false })).status).toBe(403);
  });
  it('la regla de la base (v34 fijo) llega como 400', async () => {
    postgrest((u) =>
      role('admin')(u) ??
      (u.pathname.endsWith('/rpc/admin_set_game_enabled')
        ? Response.json({ code: 'P0001', message: 'CS:S v34 siempre queda habilitado' }, { status: 400 })
        : undefined),
    );
    const res = await call('PUT', '/api/v1/admin/games/v34', { enabled: false });
    expect(res.status).toBe(400);
    expect(JSON.stringify(await res.json())).toContain('CS:S v34 siempre queda habilitado');
  });
  it('valida el cuerpo y el código', async () => {
    postgrest(role('admin'));
    expect((await call('PUT', '/api/v1/admin/games/csgo', { enabled: 'si' })).status).toBe(400);
    expect((await call('PUT', '/api/v1/admin/games/CS%20GO', { enabled: true })).status).toBe(400);
  });
});
