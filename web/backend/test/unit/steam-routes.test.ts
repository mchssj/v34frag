import { steamAccountId } from '../../src/schemas/steam';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { STEAM_OPENID } from '../../src/lib/steam-openid';
import { json, makeApp, testEnv } from '../helpers';
import { makeKey, signToken, userClaims, type TestKey } from '../jwt';

// Vincular la cuenta oficial de Steam (CS:GO) con PostgREST y Steam simulados.
const USER = '77777777-7777-4777-8777-777777777777';
const OTHER = '88888888-8888-4888-8888-888888888888';
const PLAYER = '99999999-9999-4999-8999-999999999999';
const S = '76561198000000001';
const env = { ...testEnv(), SUPABASE_SERVICE_KEY: 'clave-de-servicio-de-prueba-123' };
let key: TestKey;
beforeAll(async () => {
  key = await makeKey();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

type World = { states: Map<string, string>; saved: string[]; steamCalls: URLSearchParams[]; role: string; steam: () => Response | Promise<Response>; save?: () => Response };
function world(over: Partial<World> = {}): World {
  const w: World = { states: new Map(), saved: [], steamCalls: [], role: 'user', steam: () => new Response('ns:http://specs.openid.net/auth/2.0\nis_valid:true\n'), ...over };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const raw = String(input instanceof Request ? input.url : input);
      if (raw.endsWith('/auth/v1/.well-known/jwks.json')) return Response.json({ keys: [key.jwk] });
      if (raw === STEAM_OPENID) {
        w.steamCalls.push(new URLSearchParams(String(init?.body)));
        return w.steam();
      }
      const path = new URL(raw).pathname;
      const apikey = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined)).get('apikey');
      const body = path.includes('/rpc/') ? JSON.parse(String(init?.body)) : null;
      if (path.includes('/rpc/steam_link')) expect(apikey).toBe(env.SUPABASE_SERVICE_KEY);
      if (path.endsWith('/rpc/steam_link_begin')) {
        w.states.set(body.p_state_hash, body.p_user);
        return new Response(null, { status: 204 });
      }
      if (path.endsWith('/rpc/steam_link_take')) {
        const ok = w.states.get(body.p_state_hash) === body.p_user;
        if (ok) w.states.delete(body.p_state_hash);
        return Response.json(ok);
      }
      if (path.endsWith('/rpc/steam_link_save')) {
        if (w.save) return w.save();
        w.saved.push(body.p_steam);
        return new Response(null, { status: 204 });
      }
      if (path.endsWith('/profiles')) return Response.json([{ role: w.role }]);
      if (path.endsWith('/players')) return Response.json([{ id: PLAYER }]);
      if (path.endsWith('/player_steam_accounts'))
        return Response.json(w.saved.length ? [{ steam_id: w.saved.at(-1), source: 'openid', linked_at: '2026-12-18T12:00:00+00:00' }] : []);
      return Response.json([]);
    }),
  );
  return w;
}
const call = async (method: string, path: string, body?: unknown, user = USER, e = env) =>
  makeApp().request(
    path,
    {
      method,
      headers: { Authorization: `Bearer ${await signToken(key, userClaims(user))}`, 'Content-Type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    },
    e,
  );

async function begin() {
  const res = await call('POST', '/api/v1/steam/link');
  expect(res.status).toBe(200);
  const url = new URL((await json(res)).url);
  const returnTo = url.searchParams.get('openid.return_to')!;
  return { url, returnTo, state: new URL(returnTo).searchParams.get('state')! };
}
const answer = (returnTo: string, over: Record<string, string> = {}) => ({
  'openid.ns': 'http://specs.openid.net/auth/2.0',
  'openid.mode': 'id_res',
  'openid.op_endpoint': STEAM_OPENID,
  'openid.claimed_id': `https://steamcommunity.com/openid/id/${S}`,
  'openid.identity': `https://steamcommunity.com/openid/id/${S}`,
  'openid.return_to': returnTo,
  'openid.response_nonce': '2026-12-18T12:00:00Zabc',
  'openid.assoc_handle': '1234567890',
  'openid.signed': 'signed,op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle',
  'openid.sig': 'firma=',
  ...over,
});

describe('vincular la cuenta de Steam', () => {
  it('manda a Steam con la dirección de vuelta de la web', async () => {
    world();
    const { url, state } = await begin();
    expect(url.origin + url.pathname).toBe(STEAM_OPENID);
    expect(url.searchParams.get('openid.realm')).toBe('https://csstv.pages.dev');
    expect(url.searchParams.get('openid.return_to')).toBe(`https://csstv.pages.dev/steam-return?state=${state}`);
    expect(state).toMatch(/^[0-9a-f]{64}$/);
  });

  it('guarda la cuenta que Steam confirma, y en la base queda solo el hash del estado', async () => {
    const w = world();
    const { returnTo, state } = await begin();
    expect([...w.states.keys()]).not.toContain(state);
    const res = await call('POST', '/api/v1/steam/link/complete', { state, openid: answer(returnTo) });
    expect(res.status).toBe(200);
    expect((await json(res)).account).toMatchObject({ steam_id: S, source: 'openid' });
    expect(w.steamCalls[0]!.get('openid.mode')).toBe('check_authentication');
    expect(w.steamCalls[0]!.get('openid.sig')).toBe('firma=');
  });

  it.each([
    ['otra dirección de vuelta', { 'openid.return_to': 'https://malo.test/steam-return?state=x' }],
    ['otro proveedor', { 'openid.op_endpoint': 'https://malo.test/openid' }],
    ['una cuenta de otro dominio', { 'openid.claimed_id': `https://malo.test/openid/id/${S}` }],
    ['dos identidades distintas', { 'openid.identity': 'https://steamcommunity.com/openid/id/76561198000000002' }],
    ['la cuenta sin firmar', { 'openid.signed': 'signed,op_endpoint,return_to,response_nonce,assoc_handle' }],
    ['cancelado en Steam', { 'openid.mode': 'cancel' }],
  ])('rechaza sin preguntarle a Steam: %s', async (_n, over) => {
    const w = world();
    const { returnTo, state } = await begin();
    const res = await call('POST', '/api/v1/steam/link/complete', { state, openid: answer(returnTo, over) });
    expect(res.status).toBe(400);
    expect(w.steamCalls).toHaveLength(0);
    expect(w.saved).toEqual([]);
  });

  it('rechaza la respuesta falsa que Steam no confirma', async () => {
    const w = world({ steam: () => new Response('ns:http://specs.openid.net/auth/2.0\nis_valid:false\n') });
    const { returnTo, state } = await begin();
    expect((await call('POST', '/api/v1/steam/link/complete', { state, openid: answer(returnTo) })).status).toBe(400);
    expect(w.saved).toEqual([]);
  });

  it('una respuesta repetida, o vencida, no vale', async () => {
    const w = world();
    const { returnTo, state } = await begin();
    await call('POST', '/api/v1/steam/link/complete', { state, openid: answer(returnTo) });
    const again = await call('POST', '/api/v1/steam/link/complete', { state, openid: answer(returnTo) });
    expect(again.status).toBe(400);
    expect((await json(again)).error.code).toBe('INVALID_LINK');
    expect(w.saved).toEqual([S]);
  });

  it('el intento de un usuario no le sirve a otro', async () => {
    const w = world();
    const { returnTo, state } = await begin();
    const res = await call('POST', '/api/v1/steam/link/complete', { state, openid: answer(returnTo) }, OTHER);
    expect((await json(res)).error.code).toBe('INVALID_LINK');
    expect(w.saved).toEqual([]);
  });

  it.each([
    ['no responde', () => Promise.reject(new TypeError('fetch failed'))],
    ['da error', () => new Response('x', { status: 502 })],
  ])('con Steam caído (%s) avisa que se intente después', async (_n, steam) => {
    const w = world({ steam });
    const { returnTo, state } = await begin();
    const res = await call('POST', '/api/v1/steam/link/complete', { state, openid: answer(returnTo) });
    expect(res.status).toBe(503);
    expect(w.saved).toEqual([]);
  });

  it('la cuenta de otro jugador da STEAM_ACCOUNT_TAKEN', async () => {
    world({ save: () => Response.json({ code: 'V9002', message: 'Esa cuenta de Steam ya es de otro jugador' }, { status: 400 }) });
    const { returnTo, state } = await begin();
    const res = await call('POST', '/api/v1/steam/link/complete', { state, openid: answer(returnTo) });
    expect(res.status).toBe(409);
    expect((await json(res)).error.code).toBe('STEAM_ACCOUNT_TAKEN');
  });

  it('sin la clave de servicio responde 501, y sin sesión 401', async () => {
    world();
    expect((await call('POST', '/api/v1/steam/link', undefined, USER, testEnv() as typeof env)).status).toBe(501);
    expect((await makeApp().request('/api/v1/steam/link', { method: 'POST' }, env)).status).toBe(401);
  });
});

describe('la cuenta de Steam en Administración', () => {
  it('solo para admins', async () => {
    world({ role: 'moderator' });
    expect((await call('GET', `/api/v1/admin/players/${PLAYER}/steam-account`)).status).toBe(403);
    expect((await call('PUT', `/api/v1/admin/players/${PLAYER}/steam-account`, { steam: S, reason: 'prueba' })).status).toBe(403);
    expect((await call('POST', `/api/v1/admin/players/${PLAYER}/steam-account/remove`, { reason: 'prueba' })).status).toBe(403);
  });
  it('un admin ve que no hay cuenta, y cambiarla pide un motivo', async () => {
    world({ role: 'admin' });
    expect(await json(await call('GET', `/api/v1/admin/players/${PLAYER}/steam-account`))).toEqual({ account: null });
    expect((await call('PUT', `/api/v1/admin/players/${PLAYER}/steam-account`, { steam: S })).status).toBe(400);
  });
});

it('buscar partida de CS:GO sin Steam: STEAM_NOT_LINKED con a quién le falta', async () => {
  const { fromPostgrest } = await import('../../src/lib/errors');
  const e = fromPostgrest({ code: 'V9001', message: 'A Ana le falta vincular su cuenta de Steam', details: '{"me":false,"others":["Ana"]}' });
  expect(e).toMatchObject({ status: 403, code: 'STEAM_NOT_LINKED', details: { me: false, others: ['Ana'] } });
});

describe('la cuenta que escribe un admin', () => {
  it.each([S, ` ${S} `, `https://steamcommunity.com/profiles/${S}`, `http://www.steamcommunity.com/profiles/${S}/`])('vale %s', (s) =>
    expect(steamAccountId(s)).toBe(S));
  it.each([
    'STEAM_0:1:123456', '[U:1:123456]', S.slice(1), `${S}123`, `https://steamcommunity.com/profiles/${S}123`,
    `https://evil.com/?x=steamcommunity.com/profiles/${S}`, 'https://steamcommunity.com/id/nombre', '76561297960265728', '76561197960265728', '',
  ])('no vale %s', (s) => expect(steamAccountId(s)).toBeNull());
});
