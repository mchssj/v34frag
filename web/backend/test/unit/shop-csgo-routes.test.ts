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
    expect(urls.filter((u) => u.get('select') === 'rarity,collection').map((u) => u.get('offset'))).toEqual(['0', '1000', '2000']);
    expect(urls.filter((u) => u.get('select') !== 'rarity,collection').map((u) => [u.get('offset'), u.get('limit')])).toEqual([['0', '60']]);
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
    expect(urls.filter((u) => u.get('select') === 'rarity,collection')).toHaveLength(3);
    expect(urls.filter((u) => u.get('select') !== 'rarity,collection').map((u) => [u.get('offset'), u.get('limit')])).toEqual([
      ['0', '60'], ['96', '48'],
    ]);
    expect((await makeApp().request('/api/v1/shop/csgo?kind=sticker&per=601', {}, testEnv())).status).toBe(400);
  });
  // 10 de Antwerp: 4 de equipos y 6 autógrafos; 5 de la cápsula de la comunidad 1; 3 sueltos (replanteo 198).
  const cols = [...Array(4).fill('torneo19'), ...Array(6).fill('torneo19f'), ...Array(5).fill('capsula4016'), ...Array(3).fill('sueltos')] as string[];
  const withCol = (n: number) => ({ ...sticker(n), rarity: n < 4 ? 'ancient' : 'rare', collection: cols[n] }); // las filas van desde la 0
  it.each([
    ['', null, { ancient: 4, rare: 14 }],
    ['&collection=torneo19', ['in.(torneo19,torneo19f)'], { ancient: 4, rare: 6 }],
    ['&collection=torneo19&signed=true', ['in.(torneo19,torneo19f)', 'like.torneo%f'], { rare: 6 }],
    ['&collection=torneo19&signed=false', ['in.(torneo19,torneo19f)', 'not.like.torneo%f'], { ancient: 4 }],
    ['&collection=torneos', ['like.torneo%'], { ancient: 4, rare: 6 }],
    ['&collection=torneo1', ['in.(torneo1,torneo1f)'], {}],
    ['&collection=capsulas', ['like.capsula%'], { rare: 5 }],
    ['&collection=sueltos', ['in.(sueltos,sueltosf)'], { rare: 3 }],
  ])('filtra por torneo o cápsula y cuenta: "%s" (replanteo 198)', async (query, filters, rarities) => {
    postgrest(capped(18, withCol));
    const res = await makeApp().request(`/api/v1/shop/csgo?kind=sticker${query}`, {}, testEnv());
    expect(res.status).toBe(200);
    const body = (await res.json()) as { collections: { code: string; items: number; signed: number }[]; rarities: Record<string, number> };
    expect(body.rarities).toEqual(rarities);
    // Los conteos de las colecciones no cambian al elegir una: se puede pasar de una a otra.
    expect(body.collections.map((x) => [x.code, x.items, x.signed])).toEqual([['torneo19', 10, 6], ['capsula4016', 5, 0], ['sueltos', 3, 0]]);
    const list = (globalThis.fetch as unknown as { mock: { calls: [RequestInfo | URL][] } }).mock.calls
      .map(([i]) => new URL(String(i instanceof Request ? i.url : i)))
      .find((u) => u.pathname.endsWith('/shop_catalog') && u.searchParams.get('select') !== 'rarity,collection')!;
    expect(list.searchParams.getAll('collection')).toEqual(filters ?? []);
  });
  it('la colección solo vale para los stickers y con un código conocido (replanteo 198)', async () => {
    const calls = postgrest(capped(3, (n) => ({ ...sticker(n), kind: 'knife', rarity: null })));
    const res = await makeApp().request('/api/v1/shop/csgo?kind=knife&collection=torneo19&signed=true', {}, testEnv());
    expect(((await res.json()) as { collections: unknown[] }).collections).toEqual([]);
    for (const c of calls.filter((c) => c.url.includes('/shop_catalog'))) expect(c.url).not.toContain('torneo19');
    expect((await makeApp().request('/api/v1/shop/csgo?kind=sticker&collection=otra', {}, testEnv())).status).toBe(400);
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

describe('Ofertas (replanteo 193)', () => {
  const ends = '2026-12-21T03:00:00+00:00';
  const base = { weapon: null, def_index: null, paint_kit: null, vip_reward: false, sticker_kit: null, deal_ends: ends };
  const rows = [
    { ...base, id: 'csgo-skin-ak47-801', kind: 'skin', name: 'AK-47 | Asiimov', weapon: 'weapon_ak47', rarity: 'ancient', vip_only: true, price: null,
      vip_points_price: null, vip_price: 2190, base_price: null, base_vip_points_price: null, base_vip_price: 3000, deal_pct: 27 },
    { ...base, id: 'csgo-cuchillo-css', kind: 'knife', name: 'Classic Knife', weapon: 'weapon_knife_css', rarity: null, vip_only: false, price: 1575,
      vip_points_price: 1260, vip_price: null, base_price: 1750, base_vip_points_price: 1400, base_vip_price: null, deal_pct: 10 },
    { ...base, id: 'csgo-sticker-13', kind: 'weapon_sticker', name: 'Lucky 13', rarity: 'rare', vip_only: true, price: null, vip_points_price: null,
      vip_price: 90, base_price: null, base_vip_points_price: null, base_vip_price: 100, deal_pct: 10, sticker_kit: 13 },
  ];
  const deals = (u: URL) =>
    u.pathname.endsWith('/rest/v1/shop_catalog') ? Response.json(rows, { headers: { 'Content-Range': '0-2/3' } }) : undefined;
  it('sin tipo, las ofertas de todos, con el precio de antes', async () => {
    const calls = postgrest(deals);
    const res = await makeApp().request('/api/v1/shop/csgo?deals=true&sort=discount&per=15', {}, testEnv());
    expect(res.status).toBe(200);
    const body = (await res.json()) as { items: { kind: string; vip_price: number; deal: unknown }[]; total: number };
    expect(body.items.map((i) => i.kind)).toEqual(['skin', 'knife', 'sticker']);
    expect(body.items[0]).toMatchObject({ vip_price: 2190, deal: { pct: 27, ends_at: ends, price: null, vip_points_price: null, vip_price: 3000 } });
    expect(body.items[1]).toMatchObject({ price: 1575, vip_points_price: 1260, deal: { pct: 10, price: 1750, vip_points_price: 1400 } });
    const asked = calls.filter((c) => c.url.includes('/shop_catalog')).map((c) => new URL(c.url).searchParams);
    for (const u of asked) expect([u.get('deal_pct'), u.get('kind')]).toEqual(['not.is.null', null]);
    expect(asked.some((u) => u.get('order')?.startsWith('deal_pct.desc'))).toBe(true);
  });
  it('las rarezas de las ofertas no se guardan: la tanda cambia a una hora fija', async () => {
    const calls = postgrest(deals);
    for (let n = 0; n < 2; n++) await makeApp().request('/api/v1/shop/csgo?deals=true', {}, testEnv());
    expect(calls.filter((c) => c.url.includes('select=rarity&'))).toHaveLength(2);
  });
  it('lo que no está en oferta va con deal null', async () => {
    postgrest((u) => (u.pathname.endsWith('/shop_catalog')
      ? Response.json([{ ...rows[1], deal_pct: null, deal_ends: null }], { headers: { 'Content-Range': '0-0/1' } }) : undefined));
    const body = (await (await makeApp().request('/api/v1/shop/csgo?kind=knife', {}, testEnv())).json()) as { items: { deal: unknown }[] };
    expect(body.items[0]!.deal).toBeNull();
  });
  it('sin tipo ni ofertas, o por precio sin tipo, pide elegir', async () => {
    postgrest(deals);
    for (const q of ['', '?deals=false', '?deals=true&sort=price_asc'])
      expect((await makeApp().request(`/api/v1/shop/csgo${q}`, {}, testEnv())).status).toBe(400);
  });
});

describe('Guantes (replanteo 192)', () => {
  const glove = (n: number) => ({
    id: `csgo-guantes-${n}`, kind: 'glove', name: n < 2 ? `Sport Gloves | G${n}` : `Hydra Gloves | G${n}`, weapon: null, def_index: n < 2 ? 5030 : 5035,
    paint_kit: 10000 + n, rarity: 'unusual', vip_only: true, vip_reward: false, price: null, vip_points_price: null, vip_price: 3000, sticker_kit: null,
  });
  const gloves = (u: URL) => {
    if (!u.pathname.endsWith('/rest/v1/shop_catalog')) return undefined;
    const type = u.searchParams.get('def_index');
    const rows = [0, 1, 2].map(glove).filter((g) => !type || type === `eq.${g.def_index}`);
    return Response.json(rows, { headers: { 'Content-Range': `0-${rows.length - 1}/${rows.length}` } });
  };
  it('el catálogo trae los guantes y sus tipos, y filtra por tipo', async () => {
    const calls = postgrest(gloves);
    const all = await makeApp().request('/api/v1/shop/csgo?kind=glove', {}, testEnv());
    expect(all.status).toBe(200);
    const body = (await all.json()) as { items: { kind: string; weapon: string }[]; types: unknown; weapons: unknown[]; total: number };
    expect([body.total, body.items[0]!.kind, body.items[0]!.weapon, body.weapons]).toEqual([3, 'glove', '', []]);
    const types = [{ def_index: 5035, name: 'Hydra Gloves', items: 1 }, { def_index: 5030, name: 'Sport Gloves', items: 2 }];
    expect(body.types).toEqual(types);
    const one = (await (await makeApp().request('/api/v1/shop/csgo?kind=glove&type=5030', {}, testEnv())).json()) as typeof body & { rarities: unknown };
    // El selector sigue mostrando todos los tipos, y las rarezas son las del tipo elegido.
    expect([one.total, one.types, one.rarities]).toEqual([2, types, { unusual: 2 }]);
    expect(calls.filter((c) => c.url.includes('/shop_catalog')).every((c) => new URL(c.url).searchParams.get('kind') === 'eq.glove')).toBe(true);
  });
  it('el tipo solo vale para los guantes, y tiene que ser un número', async () => {
    const calls = postgrest(gloves);
    expect((await makeApp().request('/api/v1/shop/csgo?kind=knife&type=5030', {}, testEnv())).status).toBe(200);
    for (const c of calls.filter((c) => c.url.includes('/shop_catalog'))) expect(new URL(c.url).searchParams.get('def_index')).toBeNull();
    expect((await makeApp().request('/api/v1/shop/csgo?kind=glove&type=hydra', {}, testEnv())).status).toBe(400);
  });
  it('una página que pasa del final es una lista vacía con el total, no un error', async () => {
    postgrest((u) => {
      if (Number(u.searchParams.get('offset') ?? 0) > 0)
        return Response.json({ code: 'PGRST103', message: 'Requested range not satisfiable' }, { status: 416 });
      return gloves(u);
    });
    const res = await makeApp().request('/api/v1/shop/csgo?kind=glove&type=5030&page=2', {}, testEnv());
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ items: [], total: 2, page: 2 });
  });
  it('se ponen en el lugar gloves', async () => {
    const worn = { ...entry, slot: 'gloves', item_id: 'csgo-guantes-5030-10048', kind: 'glove', weapon: null, def_index: 5030, stickers: [] };
    const calls = postgrest((u) => (u.pathname.endsWith('/rpc/set_my_loadout') ? Response.json([worn]) : undefined));
    const res = await put('/api/v1/shop/csgo/loadout', { slot: 'gloves', item: 'csgo-guantes-5030-10048', wear: 0.06, seed: 7 });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ items: [worn] });
    expect(JSON.parse(calls.find((c) => c.url.includes('/rpc/set_my_loadout'))!.body!)).toEqual({
      p_game: 'csgo', p_slot: 'gloves', p_item: 'csgo-guantes-5030-10048', p_wear: 0.06, p_seed: 7,
    });
    expect((await put('/api/v1/shop/csgo/loadout', { slot: 'guantes', item: null })).status).toBe(400);
  });
});
