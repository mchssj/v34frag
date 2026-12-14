import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { PresetCreate } from '../../src/schemas/skins';
import { makeApp, testEnv } from '../helpers';
import { makeKey, signToken, userClaims, type TestKey } from '../jwt';

// El inventario de CS:GO en el perfil y los presets (replanteo 188) con PostgREST simulado. Las reglas (VIP, el tope de 10, lo
// oculto, lo que falta) las prueba la base: docs/bitacora/2026-12-14-csgo-inventario-en-perfil/pruebas/prueba_188.sql.
const USER = '77777777-7777-4777-8777-777777777777';
const PLAYER = '00000000-0000-4000-8000-0000000ccca1';
const PRESET = '00000000-0000-4000-8000-00000000aaaa';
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
const rpcBody = (calls: Call[], fn: string) => JSON.parse(calls.find((c) => c.url.includes(`/rpc/${fn}`))!.body!);
async function call(method: string, path: string, body?: unknown, auth = true) {
  const headers: Record<string, string> = {};
  if (auth) headers.Authorization = `Bearer ${await signToken(key, userClaims(USER))}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  return makeApp().request(path, { method, headers, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) }, testEnv());
}

const item = {
  id: 'csgo-skin-ak47-801', kind: 'skin', name: 'AK-47 | Asiimov', weapon: 'weapon_ak47', def_index: null, paint_kit: 801,
  rarity: 'ancient', sticker_kit: null, vip_only: true, owned: false, usable: false, cost: 3600,
};
const preset = {
  id: PRESET, name: 'El de A', created_at: '2026-12-14T00:00:00Z', updated_at: '2026-12-14T00:00:00Z',
  source: { id: PLAYER, nick: 'inv_a' },
  items: [{ slot: 'weapon_ak47', wear: 0.05, seed: 321, name_tag: 'La de A', item, stickers: [] }],
};

describe('GET /api/v1/players/{id}/csgo/inventory', () => {
  const inv = {
    account: true, hidden: false, mine: false, public: true, loadout: [], total: 0, counts: { skin: 3 },
    items: [],
  };
  it('sin sesión: pide la página y el tipo a la base y devuelve page y per', async () => {
    const calls = postgrest((u) => (u.pathname.endsWith('/rpc/player_csgo_inventory') ? Response.json(inv) : undefined));
    const res = await call('GET', `/api/v1/players/${PLAYER}/csgo/inventory?kind=sticker&page=2&per=12`, undefined, false);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ...inv, page: 2, per: 12 });
    expect(rpcBody(calls, 'player_csgo_inventory')).toEqual({ p_player: PLAYER, p_kind: 'sticker', p_page: 2, p_per: 12 });
  });
  it('por defecto: skins, página 1, de a 30', async () => {
    const calls = postgrest((u) => (u.pathname.endsWith('/rpc/player_csgo_inventory') ? Response.json(inv) : undefined));
    expect((await call('GET', `/api/v1/players/${PLAYER}/csgo/inventory`, undefined, false)).status).toBe(200);
    expect(rpcBody(calls, 'player_csgo_inventory')).toEqual({ p_player: PLAYER, p_kind: 'skin', p_page: 1, p_per: 30 });
  });
  it('un id que no es uuid, un tipo raro o más de 100 por página no llegan a la base', async () => {
    const calls = postgrest(() => undefined);
    for (const q of ['x/csgo/inventory', `${PLAYER}/csgo/inventory?kind=gorra`, `${PLAYER}/csgo/inventory?per=101`])
      expect((await call('GET', `/api/v1/players/${q}`, undefined, false)).status).toBe(400);
    expect(calls.some((c) => c.url.includes('/rpc/'))).toBe(false);
  });
  it('la ficha que no existe: 404', async () => {
    postgrest((u) =>
      u.pathname.endsWith('/rpc/player_csgo_inventory')
        ? Response.json({ code: 'P0002', message: 'No existe ese jugador' }, { status: 404 })
        : undefined,
    );
    expect((await call('GET', `/api/v1/players/${PLAYER}/csgo/inventory`, undefined, false)).status).toBe(404);
  });
});

describe('PUT /api/v1/shop/csgo/inventory/visibility', () => {
  it('oculta el inventario', async () => {
    const calls = postgrest((u) => (u.pathname.endsWith('/rpc/set_my_csgo_inventory_public') ? Response.json(false) : undefined));
    const res = await call('PUT', '/api/v1/shop/csgo/inventory/visibility', { public: false });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ public: false });
    expect(rpcBody(calls, 'set_my_csgo_inventory_public')).toEqual({ p_public: false });
  });
  it('sin sesión: 401', async () => {
    postgrest(() => undefined);
    expect((await call('PUT', '/api/v1/shop/csgo/inventory/visibility', { public: true }, false)).status).toBe(401);
  });
});

describe('presets', () => {
  it('el nombre: se recorta, de 1 a 40; el jugador es opcional', () => {
    expect(PresetCreate.parse({ name: '  Mío  ' })).toEqual({ name: 'Mío' });
    expect(PresetCreate.safeParse({ name: '   ' }).success).toBe(false);
    expect(PresetCreate.safeParse({ name: 'x'.repeat(41) }).success).toBe(false);
    expect(PresetCreate.safeParse({ name: 'x', player: 'no' }).success).toBe(false);
  });
  it('GET: orden, página y el tope', async () => {
    const calls = postgrest((u) =>
      u.pathname.endsWith('/rpc/csgo_presets') ? Response.json({ items: [preset], total: 1, vip: true }) : undefined,
    );
    const res = await call('GET', '/api/v1/shop/csgo/presets?sort=name');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ items: [preset], total: 1, vip: true, page: 1, per: 10, max: 10 });
    expect(rpcBody(calls, 'csgo_presets')).toEqual({ p_sort: 'name', p_page: 1, p_per: 10 });
  });
  it('POST copiando de un jugador: 201', async () => {
    const calls = postgrest((u) => (u.pathname.endsWith('/rpc/csgo_preset_save') ? Response.json(preset) : undefined));
    const res = await call('POST', '/api/v1/shop/csgo/presets', { name: 'El de A', player: PLAYER });
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual(preset);
    expect(rpcBody(calls, 'csgo_preset_save')).toEqual({ p_player: PLAYER, p_name: 'El de A' });
  });
  it('POST sin jugador guarda lo tuyo; sin VIP, 403 con el motivo', async () => {
    const calls = postgrest((u) =>
      u.pathname.endsWith('/rpc/csgo_preset_save')
        ? Response.json({ code: '42501', message: 'Los presets son para VIP' }, { status: 403 })
        : undefined,
    );
    const res = await call('POST', '/api/v1/shop/csgo/presets', { name: 'Mío' });
    expect(res.status).toBe(403);
    expect(JSON.stringify(await res.json())).toContain('Los presets son para VIP');
    expect(rpcBody(calls, 'csgo_preset_save')).toEqual({ p_player: null, p_name: 'Mío' });
  });
  it('POST con el tope lleno: 400 con el motivo', async () => {
    postgrest((u) =>
      u.pathname.endsWith('/rpc/csgo_preset_save')
        ? Response.json({ code: 'P0001', message: 'Ya tienes 10 presets: borra uno para guardar otro' }, { status: 400 })
        : undefined,
    );
    const res = await call('POST', '/api/v1/shop/csgo/presets', { name: 'Once' });
    expect(res.status).toBe(400);
    expect(JSON.stringify(await res.json())).toContain('Ya tienes 10 presets');
  });
  it('PATCH renombra', async () => {
    const calls = postgrest((u) => (u.pathname.endsWith('/rpc/csgo_preset_rename') ? Response.json(preset) : undefined));
    expect((await call('PATCH', `/api/v1/shop/csgo/presets/${PRESET}`, { name: 'Otro' })).status).toBe(200);
    expect(rpcBody(calls, 'csgo_preset_rename')).toEqual({ p_id: PRESET, p_name: 'Otro' });
  });
  it('DELETE: 204; el que no existe, 404', async () => {
    let calls = postgrest((u) => (u.pathname.endsWith('/rpc/csgo_preset_delete') ? new Response(null, { status: 204 }) : undefined));
    expect((await call('DELETE', `/api/v1/shop/csgo/presets/${PRESET}`)).status).toBe(204);
    expect(rpcBody(calls, 'csgo_preset_delete')).toEqual({ p_id: PRESET });
    calls = postgrest((u) =>
      u.pathname.endsWith('/rpc/csgo_preset_delete')
        ? Response.json({ code: 'P0002', message: 'No existe ese preset' }, { status: 404 })
        : undefined,
    );
    expect((await call('DELETE', `/api/v1/shop/csgo/presets/${PRESET}`)).status).toBe(404);
  });
  it('apply: lo que se puso, lo que falta y lo puesto como Loadout', async () => {
    postgrest((u) =>
      u.pathname.endsWith('/rpc/csgo_preset_apply') ? Response.json({ applied: 1, missing: [item], loadout: [] }) : undefined,
    );
    const res = await call('POST', `/api/v1/shop/csgo/presets/${PRESET}/apply`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ applied: 1, missing: [item], loadout: { items: [] } });
  });
  it('sin sesión: 401; un id que no es uuid no llega a la base', async () => {
    const calls = postgrest(() => undefined);
    expect((await call('GET', '/api/v1/shop/csgo/presets', undefined, false)).status).toBe(401);
    expect((await call('POST', '/api/v1/shop/csgo/presets/xx/apply')).status).toBe(400);
    expect(calls.some((c) => c.url.includes('/rpc/'))).toBe(false);
  });
});
