import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ItemModsPut, ItemStickersPut } from '../../src/schemas/skins';
import { clearCsgoMemo } from '../../src/routes/shop-csgo';
import { makeApp, testEnv } from '../helpers';
import { makeKey, signToken, userClaims, type TestKey } from '../jwt';

// Nombre, StatTrak y stickers de CS:GO (replanteo 182) con PostgREST simulado. Las reglas (lo tuyo, el VIP, 4 lugares,
// un sticker en todas las skins que quieras) las prueba la base: docs/bitacora/2026-12-03-csgo-nombre-stattrak-stickers/pruebas.
const USER = '77777777-7777-4777-8777-777777777777';
let key: TestKey;
beforeAll(async () => {
  key = await makeKey();
});
afterEach(() => {
  clearCsgoMemo();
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
const put = async (path: string, body: unknown) =>
  makeApp().request(
    path,
    {
      method: 'PUT',
      headers: { Authorization: `Bearer ${await signToken(key, userClaims(USER))}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
    testEnv(),
  );
const entry = {
  slot: 'weapon_ak47', item_id: 'csgo-skin-ak47-801', kind: 'skin', name: 'AK-47 | Asiimov', weapon: 'weapon_ak47', def_index: null,
  paint_kit: 801, rarity: 'ancient', wear: 0.07, seed: 42, usable: true, name_tag: 'Mi Bebé', stattrak: true, kills: 12,
  stickers: [{ pos: 0, id: 'csgo-sticker-13', name: 'Lucky 13', sticker_kit: 13, rarity: 'rare' }],
};

describe('esquemas', () => {
  it('nombre: hasta 40 a la API (la base corta en 20), null sin nombre; StatTrak obligatorio', () => {
    expect(ItemModsPut.safeParse({ name: 'Mi Bebé', stattrak: true }).success).toBe(true);
    expect(ItemModsPut.safeParse({ name: null, stattrak: false }).success).toBe(true);
    expect(ItemModsPut.safeParse({ name: 'x' }).success).toBe(false);
    expect(ItemModsPut.safeParse({ name: 'x'.repeat(41), stattrak: true }).success).toBe(false);
  });
  it('stickers: hasta 4 lugares, null vacío, ids válidos', () => {
    expect(ItemStickersPut.safeParse({ stickers: ['csgo-sticker-13', null, 'csgo-sticker-37'] }).success).toBe(true);
    expect(ItemStickersPut.safeParse({ stickers: [] }).success).toBe(true);
    expect(ItemStickersPut.safeParse({ stickers: ['a1', 'b2', 'c3', 'd4', 'e5'] }).success).toBe(false);
    expect(ItemStickersPut.safeParse({ stickers: ['Malo!'] }).success).toBe(false);
  });
});

describe('PUT /api/v1/shop/csgo/items/{id}/…', () => {
  it('mods: llama a set_my_item_mods y devuelve lo puesto', async () => {
    const calls = postgrest((u) => (u.pathname.endsWith('/rpc/set_my_item_mods') ? Response.json([entry]) : undefined));
    const res = await put('/api/v1/shop/csgo/items/csgo-skin-ak47-801/mods', { name: 'Mi Bebé', stattrak: true });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ items: [entry] });
    expect(JSON.parse(calls.find((c) => c.url.includes('/rpc/set_my_item_mods'))!.body!)).toEqual({
      p_item: 'csgo-skin-ak47-801', p_name: 'Mi Bebé', p_stattrak: true,
    });
  });
  it('mods: sin nombre manda vacío', async () => {
    const calls = postgrest((u) => (u.pathname.endsWith('/rpc/set_my_item_mods') ? Response.json([]) : undefined));
    expect((await put('/api/v1/shop/csgo/items/csgo-cuchillo-karambit/mods', { name: null, stattrak: false })).status).toBe(200);
    expect(JSON.parse(calls.find((c) => c.url.includes('/rpc/set_my_item_mods'))!.body!).p_name).toBe('');
  });
  it('stickers: los lugares vacíos van como "" y el error de la base llega con su mensaje', async () => {
    const calls = postgrest((u) => (u.pathname.endsWith('/rpc/set_my_item_stickers') ? Response.json([entry]) : undefined));
    expect((await put('/api/v1/shop/csgo/items/csgo-skin-ak47-801/stickers', { stickers: ['csgo-sticker-13', null] })).status).toBe(200);
    expect(JSON.parse(calls.find((c) => c.url.includes('/rpc/set_my_item_stickers'))!.body!)).toEqual({
      p_item: 'csgo-skin-ak47-801', p_stickers: ['csgo-sticker-13', ''],
    });
    postgrest((u) =>
      u.pathname.endsWith('/rpc/set_my_item_stickers')
        ? Response.json({ code: 'P0001', message: 'Los stickers van en las skins de las armas, no en los cuchillos' }, { status: 400 })
        : undefined,
    );
    const res = await put('/api/v1/shop/csgo/items/csgo-skin-karambit-38/stickers', { stickers: ['csgo-sticker-13'] });
    expect(res.status).toBe(400);
    expect(JSON.stringify(await res.json())).toContain('no en los cuchillos');
  });
  it('GET mods: nombre, StatTrak y stickers de cada skin tuya, puesta o no (Daniel, 2026-12-13)', async () => {
    const mods = { item_id: 'csgo-skin-awp-344', name_tag: null, stattrak: false, kills: 0, stickers: entry.stickers };
    const calls = postgrest((u) => (u.pathname.endsWith('/rpc/my_item_mods') ? Response.json([mods]) : undefined));
    const res = await makeApp().request(
      '/api/v1/shop/csgo/mods', { headers: { Authorization: `Bearer ${await signToken(key, userClaims(USER))}` } }, testEnv(),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ items: [mods] });
    expect(JSON.parse(calls.find((c) => c.url.includes('/rpc/my_item_mods'))!.body!)).toEqual({ p_game: 'csgo' });
    postgrest(() => undefined);
    expect((await makeApp().request('/api/v1/shop/csgo/mods', {}, testEnv())).status).toBe(401);
  });
  it('un id inválido no llega a la base', async () => {
    const calls = postgrest(() => undefined);
    expect((await put('/api/v1/shop/csgo/items/MALO!/mods', { name: 'x', stattrak: true })).status).toBe(400);
    expect(calls.some((c) => c.url.includes('/rpc/'))).toBe(false);
  });
});

describe('GET /api/v1/shop/csgo: listas de más de 1000 (PGRST_DB_MAX_ROWS)', () => {
  // PostgREST simulado con el tope de 1000 filas: devuelve la página que pide offset/limit.
  const capped = (total: number, row: (n: number) => object) => (u: URL) => {
    if (!u.pathname.endsWith('/rest/v1/shop_catalog')) return undefined;
    const from = Number(u.searchParams.get('offset') ?? 0);
    const limit = Math.min(Number(u.searchParams.get('limit') ?? 1000), 1000);
    const n = Math.max(0, Math.min(limit, total - from));
    // Content-Range lleva el total, como con Prefer: count=exact.
    return Response.json(Array.from({ length: n }, (_, i) => row(from + i)), { headers: { 'Content-Range': `${from}-${from + n - 1}/${total}` } });
  };
  const sticker = (n: number) => ({
    id: `csgo-sticker-${n + 1}`, kind: 'weapon_sticker', name: `Sticker ${n + 1}`, weapon: null, def_index: null, paint_kit: null,
    rarity: 'rare', vip_only: true, vip_reward: false, price: null, vip_points_price: null, vip_price: 150, sticker_kit: n + 1,
  });
  it('los stickers llegan de a tandas, con el total y las rarezas de todos (QA 2026-12-10)', async () => {
    const calls = postgrest(capped(2500, sticker));
    const res = await makeApp().request('/api/v1/shop/csgo?kind=sticker', {}, testEnv());
    expect(res.status).toBe(200);
    const body = (await res.json()) as { items: { id: string }[]; total: number; rarities: Record<string, number> };
    expect(body.items).toHaveLength(60);
    expect(body.total).toBe(2500);
    expect(body.rarities).toEqual({ rare: 2500 });
    const urls = calls.filter((c) => c.url.includes('/shop_catalog')).map((c) => new URL(c.url).searchParams);
    // Las rarezas se cuentan leyendo solo esa columna, de a 1000; la lista, una vez y hasta el límite.
    expect(urls.filter((u) => u.get('select') === 'rarity').map((u) => u.get('offset'))).toEqual(['0', '1000', '2000']);
    expect(urls.filter((u) => u.get('select') !== 'rarity').map((u) => [u.get('offset'), u.get('limit')])).toEqual([['0', '60']]);
  });
  it('pagina con page y per, y otra página no vuelve a contar las rarezas (Daniel, 2026-12-13)', async () => {
    const calls = postgrest(capped(2500, sticker));
    expect((await makeApp().request('/api/v1/shop/csgo?kind=sticker', {}, testEnv())).status).toBe(200);
    const res = await makeApp().request('/api/v1/shop/csgo?kind=sticker&page=3&per=48', {}, testEnv());
    expect(res.status).toBe(200);
    const body = (await res.json()) as { items: { id: string }[]; page: number; per: number; total: number };
    expect([body.page, body.per, body.total, body.items[0]!.id]).toEqual([3, 48, 2500, 'csgo-sticker-97']);
    const urls = calls.filter((c) => c.url.includes('/shop_catalog')).map((c) => new URL(c.url).searchParams);
    // Las rarezas se leyeron una sola vez (3 tandas de 1000), en el primer pedido.
    expect(urls.filter((u) => u.get('select') === 'rarity')).toHaveLength(3);
    expect(urls.filter((u) => u.get('select') !== 'rarity').map((u) => [u.get('offset'), u.get('limit')])).toEqual([
      ['0', '60'], ['96', '48'],
    ]);
    expect((await makeApp().request('/api/v1/shop/csgo?kind=sticker&per=601', {}, testEnv())).status).toBe(400);
  });
  it('los cuchillos no se filtran por el arma de las skins (QA 2026-12-10)', async () => {
    const calls = postgrest(capped(3, (n) => ({ ...sticker(n), id: `csgo-cuchillo-${n}`, kind: 'knife', rarity: null })));
    const res = await makeApp().request('/api/v1/shop/csgo?kind=knife&weapon=weapon_ak47', {}, testEnv());
    expect(res.status).toBe(200);
    for (const c of calls.filter((c) => c.url.includes('/shop_catalog'))) expect(new URL(c.url).searchParams.get('weapon')).toBeNull();
  });
  it.each([
    ['Crown (Foil)', ['%crown%', '%foil%']],
    ['AK  redline', ['%ak%', '%redline%']],
    ['AK-47 | Redline', ['%ak-47%', '%redline%']],
    ['100%_fade', ['%100%', '%fade%']],
  ])('busca por palabras sueltas, sin los signos: %s (QA 2026-12-11)', async (q, words) => {
    const calls = postgrest(capped(1, sticker));
    const res = await makeApp().request(`/api/v1/shop/csgo?kind=sticker&q=${encodeURIComponent(q)}`, {}, testEnv());
    expect(res.status).toBe(200);
    const raw = (globalThis.fetch as unknown as { mock: { calls: [RequestInfo | URL][] } }).mock.calls
      .map(([i]) => String(i instanceof Request ? i.url : i))
      .filter((u) => u.includes('/shop_catalog'));
    expect(calls.length).toBeGreaterThan(0);
    for (const u of raw) expect(new URL(u).searchParams.getAll('name')).toEqual(words.map((w) => `ilike.${w}`));
  });
  it('el selector de armas cuenta todas las skins, no solo las primeras 1000', async () => {
    const skin = (n: number) => ({ ...sticker(n), id: `csgo-skin-${n}`, kind: 'skin', weapon: n < 1200 ? 'weapon_ak47' : 'weapon_awp',
      name: n < 1200 ? 'AK-47 | X' : 'AWP | Y' });
    postgrest(capped(1623, skin));
    const res = await makeApp().request('/api/v1/shop/csgo?kind=skin&weapon=weapon_awp', {}, testEnv());
    expect(res.status).toBe(200);
    const body = (await res.json()) as { weapons: { weapon: string; skins: number }[] };
    expect(body.weapons).toEqual([
      { weapon: 'weapon_ak47', name: 'AK-47', skins: 1200 },
      { weapon: 'weapon_awp', name: 'AWP', skins: 423 },
    ]);
  });
});
