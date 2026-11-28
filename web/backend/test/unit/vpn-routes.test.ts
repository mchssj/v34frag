import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { json, makeApp, testEnv } from '../helpers';
import { makeKey, signToken, userClaims, type TestKey } from '../jwt';

// Freno de VPN (replanteo 165, docs/bitacora/2026-11-28-bloqueo-vpn) con PostgREST simulado. Las reglas (categorías,
// modos, excepciones, el freno en la cola) las prueba la base: pruebas/prueba_165.sql.
const USER = '16516516-5165-4165-8165-165165165165';
const PLAYER = 'dddddddd-0000-4000-8000-000000000165';
const EXC = 'eeeeeeee-0000-4000-8000-000000000165';
let key: TestKey;
beforeAll(async () => {
  key = await makeKey();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

type Call = { method: string; url: string; body: string | null };
function postgrest(role: 'admin' | 'user', handler: (url: URL) => Response | undefined) {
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
const call = async (method: string, path: string, body?: unknown) =>
  makeApp().request(
    path,
    {
      method,
      headers: { Authorization: `Bearer ${await signToken(key, userClaims(USER))}`, 'Content-Type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    },
    testEnv(),
  );
const counted = (rows: unknown[], total = rows.length) =>
  Response.json(rows, { headers: { 'Content-Range': `0-${Math.max(rows.length - 1, 0)}/${total}` } });
const rpcIs = (url: URL, fn: string) => url.pathname.endsWith(`/rpc/${fn}`);
const STATUS = { mode: 'marcar', block_relays: false, updated_at: '2026-11-28T00:00:00Z', updated_by_alias: null, sources: [] };

describe('admin: estado y configuración', () => {
  it('solo admins', async () => {
    postgrest('user', () => undefined);
    expect((await call('GET', '/api/v1/admin/vpn/config')).status).toBe(403);
    expect((await call('PUT', '/api/v1/admin/vpn/config', { mode: 'frenar', block_relays: false })).status).toBe(403);
  });

  it('lee y cambia el modo', async () => {
    const calls = postgrest('admin', (url) =>
      rpcIs(url, 'admin_vpn_status') ? Response.json(STATUS) : rpcIs(url, 'admin_vpn_config_set') ? Response.json({ ...STATUS, mode: 'frenar' }) : undefined);
    expect((await json(await call('GET', '/api/v1/admin/vpn/config'))).mode).toBe('marcar');
    const res = await call('PUT', '/api/v1/admin/vpn/config', { mode: 'frenar', block_relays: true });
    expect(res.status).toBe(200);
    expect((await json(res)).mode).toBe('frenar');
    expect(JSON.parse(calls.find((x) => x.url.includes('/rpc/admin_vpn_config_set'))!.body!)).toEqual({ p_mode: 'frenar', p_block_relays: true });
  });

  it('un modo inventado no llega a la base', async () => {
    postgrest('admin', () => undefined);
    expect((await call('PUT', '/api/v1/admin/vpn/config', { mode: 'apagar', block_relays: false })).status).toBe(400);
  });

  it('los números', async () => {
    const period = { accounts: 120, marked: { vpn: 3, datacenter: 1 }, blocks: 0 };
    postgrest('admin', (url) => (rpcIs(url, 'admin_vpn_stats') ? Response.json({ 7: period, 14: period }) : undefined));
    expect((await json(await call('GET', '/api/v1/admin/vpn/stats')))['7'].marked.vpn).toBe(3);
  });
});

describe('admin: listados (paginan, filtran y ordenan en la base)', () => {
  it('cuentas marcadas con filtros', async () => {
    const row = {
      user_id: USER, player_id: PLAYER, alias: 'Kyan', ip: '192.0.2.10', category: 'vpn', source: 'x4b_vpn',
      first_seen_at: '2026-11-28T00:00:00Z', last_seen_at: '2026-11-28T01:00:00Z', times: 3, excepted: false,
    };
    const calls = postgrest('admin', (url) => (rpcIs(url, 'admin_vpn_accounts') ? counted([row], 41) : undefined));
    const res = await call('GET', '/api/v1/admin/vpn/accounts?q=Kyán&category=vpn&excepted=false&from=2026-11-01&per=10&page=2&sort=alias&order=asc');
    expect(res.status).toBe(200);
    const body = await json(res);
    expect(body).toMatchObject({ total: 41, page: 2, per: 10, sort: 'alias', order: 'asc' });
    const url = calls.find((x) => x.url.includes('/rpc/admin_vpn_accounts'))!.url;
    expect(url).toContain('alias=ilike.%kyan%');
    expect(url).toContain('category=eq.vpn');
    expect(url).toContain('excepted=eq.false');
    expect(url).toContain('last_seen_at=gte.2026-11-01');
    expect(url).toContain('order=alias.asc.nullslast,ip.asc');
  });

  it('intentos frenados por acción', async () => {
    const calls = postgrest('admin', (url) => (rpcIs(url, 'admin_vpn_block_log') ? counted([]) : undefined));
    expect((await call('GET', '/api/v1/admin/vpn/blocks?action=signup')).status).toBe(200);
    const url = calls.find((x) => x.url.includes('/rpc/admin_vpn_block_log'))!.url;
    expect(url).toContain('action=eq.signup');
    expect(url).toContain('order=created_at.desc.nullslast,id.asc');
    expect((await call('GET', '/api/v1/admin/vpn/blocks?action=borrar')).status).toBe(400);
  });

  it('excepciones', async () => {
    postgrest('admin', (url) => (rpcIs(url, 'admin_vpn_exceptions') ? counted([]) : undefined));
    expect((await json(await call('GET', '/api/v1/admin/vpn/exceptions'))).items).toEqual([]);
  });
});

describe('admin: excepciones', () => {
  it('una ficha o una cuenta, no las dos ni ninguna', async () => {
    postgrest('admin', () => undefined);
    expect((await call('POST', '/api/v1/admin/vpn/exceptions', {})).status).toBe(400);
    expect((await call('POST', '/api/v1/admin/vpn/exceptions', { player_id: PLAYER, user_id: USER })).status).toBe(400);
  });

  it('agrega y saca', async () => {
    const calls = postgrest('admin', (url) =>
      rpcIs(url, 'admin_vpn_exception_add') ? Response.json(EXC) : rpcIs(url, 'admin_vpn_exception_remove') ? new Response(null, { status: 204 }) : undefined);
    const res = await call('POST', '/api/v1/admin/vpn/exceptions', { player_id: PLAYER, note: 'usa VPN del trabajo' });
    expect(res.status).toBe(201);
    expect((await json(res)).id).toBe(EXC);
    expect(JSON.parse(calls.find((x) => x.url.includes('/rpc/admin_vpn_exception_add'))!.body!)).toEqual({ p_player: PLAYER, p_user: null, p_note: 'usa VPN del trabajo' });
    expect((await call('DELETE', `/api/v1/admin/vpn/exceptions/${EXC}`)).status).toBe(204);
  });
});

describe('matchmaking', () => {
  const vpnError = () => Response.json(
    { code: 'V6501', message: 'Desactiva la VPN o el proxy para buscar partida. Si crees que es un error, escríbenos por Discord.', details: null, hint: 'VPN_BLOCKED' },
    { status: 400 },
  );

  for (const [path, fn, what] of [
    ['/api/v1/mm/queue', 'mm_join', 'queue'],
    ['/api/v1/mm/lobby/accept', 'mm_accept', 'accept'],
    [`/api/v1/mm/party/invites/${EXC}/accept`, 'mm_party_respond', 'party'],
    ['/api/v1/mm/party/invites', 'mm_party_invite', 'party'],
  ] as const) {
    it(`${fn} frenado: 403 VPN_BLOCKED y registra el intento (${what})`, async () => {
      const calls = postgrest('user', (url) =>
        rpcIs(url, fn) ? vpnError()
          : rpcIs(url, 'vpn_block_log') ? Response.json(true)
            : rpcIs(url, 'account_ip_seen') ? new Response(null, { status: 204 }) : undefined);
      const body = fn === 'mm_join' ? { mode: '5v5' } : fn === 'mm_party_invite' ? { player_id: PLAYER } : undefined;
      const res = await call('POST', path, body);
      expect(res.status).toBe(403);
      const err = (await json(res)).error;
      expect(err.code).toBe('VPN_BLOCKED');
      expect(err.message).toContain('Desactiva la VPN');
      expect(JSON.parse(calls.find((x) => x.url.includes('/rpc/vpn_block_log'))!.body!)).toEqual({ p_action: what });
    });
  }

  it('otro error no se registra', async () => {
    const calls = postgrest('user', (url) =>
      rpcIs(url, 'mm_accept') ? Response.json({ code: 'P0001', message: 'No hay sala' }, { status: 400 }) : undefined);
    expect((await call('POST', '/api/v1/mm/lobby/accept')).status).toBe(400);
    expect(calls.some((x) => x.url.includes('/rpc/vpn_block_log'))).toBe(false);
  });

  it('el estado dice si la conexión está frenada', async () => {
    postgrest('user', (url) =>
      rpcIs(url, 'mm_my_state') ? Response.json({ lobby: null }) : rpcIs(url, 'request_vpn_blocked') ? Response.json(true) : undefined);
    expect((await json(await call('GET', '/api/v1/mm/state'))).vpn_blocked).toBe(true);
  });

  it('si la base no responde el freno, el estado sale igual (sin freno)', async () => {
    postgrest('user', (url) => (rpcIs(url, 'mm_my_state') ? Response.json({ lobby: null }) : undefined));
    const res = await call('GET', '/api/v1/mm/state');
    expect(res.status).toBe(200);
    expect((await json(res)).vpn_blocked).toBe(false);
  });
});
