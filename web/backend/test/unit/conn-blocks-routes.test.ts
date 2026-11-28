import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { json, makeApp, testEnv } from '../helpers';
import { makeKey, signToken, userClaims, type TestKey } from '../jwt';

// Bloqueos de KACR por reconexión (replanteo 162, docs/bitacora/2026-11-28-desbloqueo-kacr) con PostgREST simulado.
// Las reglas (quién, IP enmascarada, una sola vez) las prueba la base: pruebas/prueba_162.sql.
const USER = '77777777-7777-4777-8777-777777777777';
const BLOCK = 'cbcbcbcb-0000-4000-8000-000000000001';
const SERVER = '5e5e5e5e-0000-4000-8000-000000000001';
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
const call = async (method: string, path: string) =>
  makeApp().request(path, { method, headers: { Authorization: `Bearer ${await signToken(key, userClaims(USER))}` } }, testEnv());
const counted = (rows: unknown[], total = rows.length) =>
  Response.json(rows, { headers: { 'Content-Range': `0-${Math.max(rows.length - 1, 0)}/${total}` } });
const row = {
  id: BLOCK, server_id: SERVER, server_name: 'Server CM League #1', ip: '181.21.x.x', nick: 'romanxz', steam_id: null,
  blocked_at: '2026-11-28T15:43:03Z', expires_at: '2026-11-28T15:44:03Z', lifted_at: null, lifted_by_name: null, lifted_via: null, status: 'active',
};

describe('bloqueos de KACR', () => {
  it('un usuario común no los ve', async () => {
    postgrest('user', () => undefined);
    expect((await call('GET', '/api/v1/admin/conn-blocks')).status).toBe(403);
  });

  it('el soporte lista los vigentes por defecto, con filtros y orden en la base', async () => {
    const calls = postgrest('support', (url) => (url.pathname.endsWith('/rpc/admin_conn_blocks') ? counted([row], 1) : undefined));
    const res = await call('GET', `/api/v1/admin/conn-blocks?server=${SERVER}&q=Roman`);
    expect(res.status).toBe(200);
    const body = await json(res);
    expect(body.total).toBe(1);
    expect(body.items[0].ip).toBe('181.21.x.x');
    const url = calls.find((x) => x.url.includes('/rpc/admin_conn_blocks'))!.url;
    expect(url).toContain('status=eq.active');
    expect(url).toContain(`server_id=eq.${SERVER}`);
    expect(url).toContain('search=ilike.%roman%');
    expect(url).toContain('order=blocked_at.desc');
  });

  it('con status=all no filtra por estado', async () => {
    const calls = postgrest('moderator', (url) => (url.pathname.endsWith('/rpc/admin_conn_blocks') ? counted([]) : undefined));
    expect((await call('GET', '/api/v1/admin/conn-blocks?status=all&sort=expires_at&order=asc')).status).toBe(200);
    const url = calls.find((x) => x.url.includes('/rpc/admin_conn_blocks'))!.url;
    expect(url).not.toContain('status=');
    expect(url).toContain('order=expires_at.asc');
  });

  it('levantar llama a conn_block_lift', async () => {
    const calls = postgrest('support', (url) => (url.pathname.endsWith('/rpc/conn_block_lift') ? new Response(null, { status: 204 }) : undefined));
    expect((await call('POST', `/api/v1/admin/conn-blocks/${BLOCK}/lift`)).status).toBe(204);
    expect(JSON.parse(calls.find((x) => x.url.includes('/rpc/conn_block_lift'))!.body!)).toEqual({ p_id: BLOCK });
  });

  it('uno ya vencido da 400 con el mensaje de la base', async () => {
    postgrest('admin', (url) =>
      url.pathname.endsWith('/rpc/conn_block_lift')
        ? Response.json({ code: 'P0001', message: 'Ese bloqueo ya no está vigente' }, { status: 400 })
        : undefined,
    );
    const res = await call('POST', `/api/v1/admin/conn-blocks/${BLOCK}/lift`);
    expect(res.status).toBe(400);
    expect((await json(res)).error.message).toBe('Ese bloqueo ya no está vigente');
  });
});
