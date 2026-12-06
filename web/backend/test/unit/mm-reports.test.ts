import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { makeApp, testEnv } from '../helpers';
import { makeKey, signToken, userClaims, type TestKey } from '../jwt';

// Reportes de jugadores: moderadores y admins (replanteo 176; antes solo el admin), con PostgREST simulado.
const USER = '66666666-6666-4666-8666-666666666666';
const REPORT = '88888888-8888-4888-8888-888888888888';
let key: TestKey;
beforeAll(async () => {
  key = await makeKey();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function stub(role: 'admin' | 'moderator' | 'support') {
  const rpcs: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = decodeURIComponent(String(input instanceof Request ? input.url : input));
      if (url.endsWith('/auth/v1/.well-known/jwks.json')) return Response.json({ keys: [key.jwk] });
      if (url.includes('/rest/v1/profiles')) return Response.json([{ role }]);
      if (url.includes('/rpc/')) {
        rpcs.push(url.slice(url.indexOf('/rpc/') + 5));
        return url.includes('/rpc/mm_admin_lists') ? Response.json([]) : new Response(null, { status: 204 });
      }
      return new Response('no simulado: ' + url, { status: 599 });
    }),
  );
  return rpcs;
}

const auth = async () => ({ Authorization: `Bearer ${await signToken(key, userClaims(USER))}`, 'Content-Type': 'application/json' });
const list = async () => makeApp().request('/api/v1/admin/mm/reports', { headers: await auth() }, testEnv());
const resolve = async () =>
  makeApp().request(`/api/v1/admin/mm/reports/${REPORT}/resolve`, { method: 'POST', headers: await auth(), body: JSON.stringify({ action: 'dismiss' }) }, testEnv());

describe('reportes del matchmaking', () => {
  it('el soporte: 403 al verlos y al resolverlos, sin llegar a la base', async () => {
    const rpcs = stub('support');
    expect((await list()).status).toBe(403);
    expect((await resolve()).status).toBe(403);
    expect(rpcs).toEqual([]);
  });

  it.each(['admin', 'moderator'] as const)('%s los ve y los resuelve', async (role) => {
    const rpcs = stub(role);
    expect((await list()).status).toBe(200);
    expect((await resolve()).status).toBe(200);
    expect(rpcs).toEqual(['mm_admin_lists', 'mm_admin_resolve_report']);
  });

  it('reportar desde una partida llama a mm_report_match', async () => {
    const rpcs = stub('admin');
    const res = await makeApp().request(
      `/api/v1/matches/${REPORT}/reports`,
      { method: 'POST', headers: await auth(), body: JSON.stringify({ player_id: USER, reason: 'cheat', note: 'wall' }) },
      testEnv(),
    );
    expect(res.status).toBe(204);
    expect(rpcs).toEqual(['mm_report_match']);
  });

  it('reportar desde una partida: sin sesión 401 y motivo desconocido 400', async () => {
    const rpcs = stub('admin');
    const send = async (headers: Record<string, string>, reason: string) =>
      makeApp().request(`/api/v1/matches/${REPORT}/reports`, { method: 'POST', headers, body: JSON.stringify({ player_id: USER, reason }) }, testEnv());
    expect((await send({ 'Content-Type': 'application/json' }, 'cheat')).status).toBe(401);
    expect((await send(await auth(), 'spam')).status).toBe(400);
    expect(rpcs).toEqual([]);
  });
});
