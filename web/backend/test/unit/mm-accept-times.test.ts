import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { json, makeApp, testEnv } from '../helpers';
import { makeKey, signToken, userClaims, type TestKey } from '../jwt';

// Administración › Matchmaking › Aceptaciones (replanteo 169, docs/bitacora/2026-11-29-aceptar-a-mano) con PostgREST
// simulado. El tiempo mínimo, las señales y el permiso de la base los prueba pruebas/prueba_169.sql.
const USER = '77777777-7777-4777-8777-777777777777';
const PLAYER = '88888888-8888-4888-8888-888888888888';
let key: TestKey;
beforeAll(async () => {
  key = await makeKey();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

type Call = { method: string; url: string; body: string | null };
function postgrest(role: string, handler: (url: URL) => Response | undefined) {
  const calls: Call[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const raw = String(input instanceof Request ? input.url : input);
      const method = (input instanceof Request ? input.method : init.method) ?? 'GET';
      calls.push({ method, url: decodeURIComponent(raw), body: typeof init.body === 'string' ? init.body : null });
      if (raw.endsWith('/auth/v1/.well-known/jwks.json')) return Response.json({ keys: [key.jwk] });
      const url = new URL(raw);
      if (url.pathname.endsWith('/profiles') && url.searchParams.get('select') === 'role') return Response.json([{ role }]);
      return handler(url) ?? new Response('no simulado: ' + raw, { status: 599 });
    }),
  );
  return calls;
}
const get = async (path: string) =>
  makeApp().request(path, { headers: { Authorization: `Bearer ${await signToken(key, userClaims(USER))}` } }, testEnv());
const counted = (rows: unknown[], total = rows.length) =>
  Response.json(rows, { headers: { 'Content-Range': `0-${Math.max(rows.length - 1, 0)}/${total}` } });
const row = {
  user_id: USER, player_id: PLAYER, nick: 'romanxz', accepts: 12, median_ms: 1180, min_ms: 950, spread_ms: 120, fast: 11,
  too_fast: 2, last_at: '2026-11-29T20:00:00Z', signals: ['muy_rapido', 'rapido', 'parejo'],
};
const rpc = (url: URL) => (url.pathname.endsWith('/rpc/mm_admin_accept_times') ? counted([row], 1) : undefined);

describe('aceptaciones del matchmaking', () => {
  it('un moderador no las ve (solo admin)', async () => {
    postgrest('moderator', () => undefined);
    expect((await get('/api/v1/admin/mm/accept-times')).status).toBe(403);
  });

  it('por defecto: 30 días, de la más rápida a la más lenta', async () => {
    const calls = postgrest('admin', rpc);
    const res = await get('/api/v1/admin/mm/accept-times');
    expect(res.status).toBe(200);
    const body = await json(res);
    expect(body.total).toBe(1);
    expect(body.items[0].signals).toEqual(['muy_rapido', 'rapido', 'parejo']);
    const c = calls.find((x) => x.url.includes('/rpc/mm_admin_accept_times'))!;
    expect(JSON.parse(c.body!)).toEqual({ p_days: 30, p_game: null });
    expect(c.url).toContain('order=median_ms.asc');
    expect(c.url).not.toContain('has_signals');
  });

  it('filtra por señales y por nick, y ordena en la base', async () => {
    const calls = postgrest('admin', rpc);
    expect((await get('/api/v1/admin/mm/accept-times?days=7&signals=true&q=Roman&sort=too_fast&order=desc')).status).toBe(200);
    const c = calls.find((x) => x.url.includes('/rpc/mm_admin_accept_times'))!;
    expect(JSON.parse(c.body!)).toEqual({ p_days: 7, p_game: null });
    expect(c.url).toContain('has_signals=eq.true');
    expect(c.url).toContain('search=ilike.%roman%');
    expect(c.url).toContain('order=too_fast.desc');
  });

  it('un período que no es 7, 30 ni 90 da 400', async () => {
    postgrest('admin', rpc);
    expect((await get('/api/v1/admin/mm/accept-times?days=45')).status).toBe(400);
  });
});
