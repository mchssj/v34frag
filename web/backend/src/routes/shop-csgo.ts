import { createRoute } from '@hono/zod-openapi';
import type { z } from '@hono/zod-openapi';
import { currentUser, optionalUser, requireUser } from '../lib/auth';
import { mustHave } from '../lib/db';
import { AppError, fromPostgrest } from '../lib/errors';
import { createRouter } from '../lib/router';
import { STICKER_COLLECTIONS } from '../lib/sticker-collections';
import { bearer, errorResponses, json } from '../schemas/common';
import {
  GameItemList, GameItemQuery, InventoryVisibility, ItemModsList, ItemModsPut, ItemParams, ItemStickersPut, Loadout, LoadoutEntry,
  LoadoutPut, PlayerIdParams, PlayerInventory, PlayerInventoryQuery, Preset, PresetApplied, PresetCreate, PresetList, PresetListQuery,
  PresetParams, PresetRename, PRESET_MAX,
} from '../schemas/skins';
import { mine } from './shop';

// Cuchillos y skins de CS:GO (replanteo 179, bitácora docs/bitacora/2026-12-03-csgo-cuchillos-y-skins). Las reglas (quién
// puede usar qué, en qué lugar va cada cosa, el VIP) las valida la base; la compra es la de siempre (shop_buy).

const tags = ['Tienda'];
const GAME = 'csgo';
const FIELDS = 'id, kind, name, weapon, def_index, paint_kit, rarity, vip_only, vip_reward, price, vip_points_price, vip_price, sticker_kit, ' +
  'base_price, base_vip_points_price, base_vip_price, deal_pct, deal_ends';
// En la base, los stickers de arma son kind weapon_sticker (replanteo 182): `sticker` ya es el de los perfiles.
const DB_KIND = { knife: 'knife', glove: 'glove', skin: 'skin', sticker: 'weapon_sticker' } as const;
const kindOf = (k: string | null) => (k === 'weapon_sticker' ? 'sticker' : k) as keyof typeof DB_KIND;
type Row = {
  id: string | null; kind: string | null; name: string | null; weapon: string | null; def_index: number | null; paint_kit: number | null;
  rarity: string | null; vip_only: boolean | null; vip_reward: boolean | null; price: number | null; vip_points_price: number | null;
  vip_price: number | null; sticker_kit: number | null; base_price: number | null; base_vip_points_price: number | null;
  base_vip_price: number | null; deal_pct: number | null; deal_ends: string | null;
};

/** PostgREST devuelve como mucho 1000 filas por pedido (PGRST_DB_MAX_ROWS): las listas largas (las 1623 skins del
 *  selector de armas, los 6945 stickers) se leen de a 1000. `build` arma la consulta de nuevo en cada vuelta. */
const PAGE = 1000;
type Ranged = { range: (from: number, to: number) => PromiseLike<Parameters<typeof mustHave>[0]> };
async function allRows<T>(build: () => Ranged) {
  const out: T[] = [];
  for (let from = 0; from < 20000; from += PAGE) {
    const page = mustHave(await build().range(from, from + PAGE - 1)) as T[];
    out.push(...page);
    if (page.length < PAGE) break;
  }
  return out;
}

/** Lo que no depende de la cuenta y cuesta leer entero (los conteos por rareza de 6945 stickers, el selector de armas con
 *  1623 skins): se guarda unos minutos en memoria, que el catálogo cambia solo con un replanteo o un precio nuevo. */
const MEMO_MS = 10 * 60_000;
const memo = new Map<string, { at: number; value: unknown }>();
async function remember<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = memo.get(key);
  if (hit && Date.now() - hit.at < MEMO_MS) return hit.value as T;
  const value = await load();
  if (memo.size > 500) memo.clear();
  memo.set(key, { at: Date.now(), value });
  return value;
}
/** Para las pruebas. */
export const clearCsgoMemo = () => memo.clear();

/** Los autógrafos de un torneo llevan una f al final (replanteo 198): torneo19f → torneo19. */
const isSigned = (col: string) => /^torneo\d+f$/.test(col);
const bare = (col: string) => (isSigned(col) ? col.slice(0, -1) : col);

/** "AK-47 | Asiimov" → "AK-47". */
const weaponName = (name: string) => name.split(' | ')[0]!.replace(/^★\s*/, '');

const catalog = createRoute({
  method: 'get', path: '/api/v1/shop/csgo', tags, middleware: [optionalUser] as const,
  summary: 'Cuchillos, guantes, skins y stickers de CS:GO',
  description:
    'Los cuchillos (con puntos, más baratos siendo VIP), los guantes, las skins o los stickers (solo VIP, con puntos) a la venta. Los ' +
    'guantes, todos o de un tipo (`type`). Las skins, de un arma (`weapon`), lo que tienes (`owned`) o lo que coincide con `q`. Con sesión, cada uno dice si lo tienes y si lo puedes usar. ' +
    'Se compran con `POST /api/v1/shop/items/{id}/buy`.',
  request: { query: GameItemQuery },
  responses: { 200: { description: 'Catálogo', ...json(GameItemList) }, ...errorResponses(400, 401) },
});
const loadout = createRoute({
  method: 'get', path: '/api/v1/shop/csgo/loadout', tags, security: bearer, middleware: [requireUser] as const,
  summary: 'Mi cuchillo, mis guantes y mis skins de CS:GO', description: 'Lo que tienes puesto en los servidores de CS:GO.',
  responses: { 200: { description: 'Lo puesto', ...json(Loadout) }, ...errorResponses(401) },
});
const loadoutPut = createRoute({
  method: 'put', path: '/api/v1/shop/csgo/loadout', tags, security: bearer, middleware: [requireUser] as const,
  summary: 'Poner o sacar un cuchillo, unos guantes o una skin',
  description:
    '`slot` es `knife`, `gloves` o la clase del arma (la skin de un cuchillo va en la clase de ese cuchillo). `item` null vuelve al de ' +
    'siempre. Sin el artículo, sin VIP para una skin o en el lugar equivocado: error con el motivo. Vale desde la próxima vez que ' +
    'aparezcas en el servidor.',
  request: { body: { content: { 'application/json': { schema: LoadoutPut } }, required: true } },
  responses: { 200: { description: 'Lo puesto', ...json(Loadout) }, ...errorResponses(400, 401, 403) },
});
const mods = createRoute({
  method: 'get', path: '/api/v1/shop/csgo/mods', tags, security: bearer, middleware: [requireUser] as const,
  summary: 'Nombre, StatTrak y stickers de mis cuchillos y skins de CS:GO',
  description: 'De cada cuchillo o skin tuya que tiene algo, esté puesta o no. Lo puesto también lo trae `GET /api/v1/shop/csgo/loadout`.',
  responses: { 200: { description: 'Lo de cada artículo', ...json(ItemModsList) }, ...errorResponses(401) },
});
const modsPut = createRoute({
  method: 'put', path: '/api/v1/shop/csgo/items/{id}/mods', tags, security: bearer, middleware: [requireUser] as const,
  summary: 'Nombre y StatTrak de un cuchillo o una skin tuya',
  description:
    'Gratis, en lo que tienes y puedes usar hoy (las skins, siendo VIP). El StatTrak cuenta tus kills con esa arma en los ' +
    'servidores de CS:GO; apagado, el contador se guarda. Se ve desde la próxima ronda.',
  request: { params: ItemParams, body: { content: { 'application/json': { schema: ItemModsPut } }, required: true } },
  responses: { 200: { description: 'Lo puesto', ...json(Loadout) }, ...errorResponses(400, 401, 403) },
});
const stickersPut = createRoute({
  method: 'put', path: '/api/v1/shop/csgo/items/{id}/stickers', tags, security: bearer, middleware: [requireUser] as const,
  summary: 'Los stickers de una skin de arma tuya',
  description:
    'Hasta 4, en los lugares 0 a 3 (null: vacío), en una skin de arma tuya, puesta o no (no en cuchillos), con stickers que ' +
    'compraste. Un sticker comprado va en todas las skins que quieras, también repetido; las demás skins no cambian. Se ve ' +
    'desde la próxima ronda.',
  request: { params: ItemParams, body: { content: { 'application/json': { schema: ItemStickersPut } }, required: true } },
  responses: { 200: { description: 'Lo puesto', ...json(Loadout) }, ...errorResponses(400, 401, 403) },
});

// El inventario en el perfil y los presets (replanteo 188, bitácora docs/bitacora/2026-12-14-csgo-inventario-en-perfil).
const inventory = createRoute({
  method: 'get', path: '/api/v1/players/{id}/csgo/inventory', tags: ['Jugadores'], middleware: [optionalUser] as const,
  summary: 'El inventario de CS:GO de un jugador',
  description:
    'Lo que tiene puesto (lo que se le ve hoy en el juego) y una página de lo que compró, del tipo `kind`. Público, también sin ' +
    'sesión, salvo que el dueño lo haya ocultado (`hidden`). Una ficha sin cuenta no tiene inventario (`account` false).',
  request: { params: PlayerIdParams, query: PlayerInventoryQuery },
  responses: { 200: { description: 'El inventario', ...json(PlayerInventory) }, ...errorResponses(400, 404) },
});
const visibility = createRoute({
  method: 'put', path: '/api/v1/shop/csgo/inventory/visibility', tags, security: bearer, middleware: [requireUser] as const,
  summary: 'Mostrar u ocultar tu inventario de CS:GO en el perfil',
  description: 'Oculto, nadie más lo ve en tu perfil ni lo puede copiar como preset. Por defecto se ve.',
  request: { body: { content: { 'application/json': { schema: InventoryVisibility } }, required: true } },
  responses: { 200: { description: 'Cómo quedó', ...json(InventoryVisibility) }, ...errorResponses(400, 401) },
});
const presets = createRoute({
  method: 'get', path: '/api/v1/shop/csgo/presets', tags, security: bearer, middleware: [requireUser] as const,
  summary: 'Tus presets de CS:GO',
  description: `Hasta ${PRESET_MAX}. Cada lugar trae su artículo con lo que te cuesta y si ya lo tienes. Sin VIP, solo se pueden borrar.`,
  request: { query: PresetListQuery },
  responses: { 200: { description: 'Tus presets', ...json(PresetList) }, ...errorResponses(400, 401) },
});
const presetCreate = createRoute({
  method: 'post', path: '/api/v1/shop/csgo/presets', tags, security: bearer, middleware: [requireUser] as const,
  summary: 'Guardar un preset',
  description:
    `Siendo VIP, hasta ${PRESET_MAX}. Copia lo puesto de \`player\` (si su inventario se ve) o, sin él, lo tuyo: cuchillo, skins, ` +
    'desgaste, semilla, stickers y nombre. El StatTrak no se copia. Copiar no te da los artículos: se compran aparte.',
  request: { body: { content: { 'application/json': { schema: PresetCreate } }, required: true } },
  responses: { 201: { description: 'El preset', ...json(Preset) }, ...errorResponses(400, 401, 403, 404) },
});
const presetRename = createRoute({
  method: 'patch', path: '/api/v1/shop/csgo/presets/{id}', tags, security: bearer, middleware: [requireUser] as const,
  summary: 'Renombrar un preset', description: 'Siendo VIP.',
  request: { params: PresetParams, body: { content: { 'application/json': { schema: PresetRename } }, required: true } },
  responses: { 200: { description: 'El preset', ...json(Preset) }, ...errorResponses(400, 401, 403, 404) },
});
const presetDelete = createRoute({
  method: 'delete', path: '/api/v1/shop/csgo/presets/{id}', tags, security: bearer, middleware: [requireUser] as const,
  summary: 'Borrar un preset', description: 'También sin VIP.',
  request: { params: PresetParams },
  responses: { 204: { description: 'Borrado' }, ...errorResponses(401, 404) },
});
const presetApply = createRoute({
  method: 'post', path: '/api/v1/shop/csgo/presets/{id}/apply', tags, security: bearer, middleware: [requireUser] as const,
  summary: 'Usar un preset',
  description:
    'Siendo VIP. En cada lugar que trae el preset pone lo que tienes y puedes usar (con su desgaste y semilla, sus stickers y su ' +
    'nombre); las demás armas no cambian. Devuelve lo que falta, con su precio, para comprarlo. Se ve desde la próxima ronda.',
  request: { params: PresetParams },
  responses: { 200: { description: 'Lo puesto y lo que falta', ...json(PresetApplied) }, ...errorResponses(401, 403, 404) },
});

const toLoadout = (r: unknown) => ({ items: (r ?? []) as z.infer<typeof LoadoutEntry>[] });

export const shopCsgo = createRouter()
  .openapi(catalog, async (c) => {
    const p = c.req.valid('query');
    const u = currentUser(c);
    if (p.owned !== undefined && !u) throw new AppError(401, 'UNAUTHORIZED', 'Inicia sesión para ver lo que tienes.');
    if (!p.kind && p.sort.startsWith('price')) // Los cuchillos tienen su precio en otra columna.
      throw new AppError(400, 'VALIDATION_ERROR', 'Para ordenar por precio, elige un tipo.');
    if (p.kind === 'skin' && !p.deals && !p.weapon && p.owned === undefined && !p.q?.trim())
      throw new AppError(400, 'VALIDATION_ERROR', 'Elige un arma, busca un nombre o mira lo que tienes.');
    if (!p.kind && !p.deals) throw new AppError(400, 'VALIDATION_ERROR', 'Elige qué ver: cuchillos, guantes, skins, stickers u ofertas.');
    const me = u ? await mine(c, u.id) : null;

    // Por palabras sueltas, en cualquier orden y sin los signos (QA 2026-12-11): "Crown (Foil)", "crown foil", "AK redline".
    const words = [...new Set((p.q ?? '').toLowerCase().split(/[\s%_*,()\\"|★]+/).filter(Boolean))];
    // Filtra, ordena y pagina la base (QA 2026-12-10): ni los 6945 stickers ni una búsqueda de skins viajan enteros.
    const filtered = (fields: string, count?: 'exact') => {
      let q = c.var.sb.from('shop_catalog').select(fields, count ? { count } : undefined).eq('game', GAME);
      if (p.kind) q = q.eq('kind', DB_KIND[p.kind]);
      if (p.deals) q = q.not('deal_pct', 'is', null);
      // El arma solo vale para las skins: los cuchillos son su propia lista (con weapon_ak47 salía vacía).
      if (p.weapon && p.kind === 'skin') q = q.eq('weapon', p.weapon);
      if (p.type && p.kind === 'glove') q = q.eq('def_index', p.type);
      for (const w of words) q = q.ilike('name', `%${w}%`);
      if (me && p.owned !== undefined) {
        const ids = [...me.owned];
        q = p.owned ? q.in('id', ids.length ? ids : ['-']) : ids.length ? q.not('id', 'in', `(${ids.join(',')})`) : q;
      }
      return q;
    };
    // Cuántos de cada rareza, sin el filtro de rareza (los botones siguen visibles aunque uno esté puesto). Sin "lo mío" no
    // depende de la cuenta: se guarda en memoria y cambiar de página no vuelve a leer todo.
    // En los stickers, además, por torneo o cápsula (replanteo 198): se lee todo lo buscado una vez y se filtra acá.
    const isSticker = p.kind === 'sticker';
    const countAll = async () => {
      const out = new Map<string, number>(); // "rareza|colección"
      for (const r of await allRows<{ rarity: string | null; collection?: string | null }>(() => filtered(isSticker ? 'rarity, collection' : 'rarity').order('id'))) {
        const key = `${r.rarity ?? ''}|${r.collection ?? ''}`;
        out.set(key, (out.get(key) ?? 0) + 1);
      }
      return out;
    };
    const counts =
      // Las ofertas son pocas y cambian a una hora fija: tampoco se guardan.
      p.deals || (me && p.owned !== undefined)
        ? await countAll()
        : await remember(`rarities|${p.kind}|${p.kind === 'skin' ? (p.weapon ?? '') : p.kind === 'glove' ? (p.type ?? '') : ''}|${words.join(' ')}`, countAll);
    const inCollection = (col: string) =>
      !isSticker ||
      ((p.signed === undefined || p.signed === isSigned(col)) &&
        (!p.collection || (p.collection === 'torneos' ? col.startsWith('torneo') : p.collection === 'capsulas' ? col.startsWith('capsula') : bare(col) === p.collection)));
    const rarities: Record<string, number> = {};
    const byCollection = new Map<string, { items: number; signed: number }>();
    for (const [key, n] of counts) {
      const [rarity, col] = key.split('|') as [string, string];
      if (rarity && inCollection(col)) rarities[rarity] = (rarities[rarity] ?? 0) + n;
      const sum = byCollection.get(bare(col)) ?? { items: 0, signed: 0 };
      byCollection.set(bare(col), { items: sum.items + n, signed: sum.signed + (isSigned(col) ? n : 0) });
    }
    const collections = !isSticker ? [] : STICKER_COLLECTIONS.flatMap((s) => {
      const n = byCollection.get(s.code);
      return n ? [{ ...s, ...n }] : [];
    });
    let q = filtered(FIELDS, 'exact');
    if (isSticker && p.collection)
      q = p.collection === 'torneos' ? q.like('collection', 'torneo%')
        : p.collection === 'capsulas' ? q.like('collection', 'capsula%')
        : q.in('collection', [p.collection, `${p.collection}f`]);
    if (isSticker && p.signed !== undefined)
      q = p.signed ? q.like('collection', 'torneo%f') : q.not('collection', 'like', 'torneo%f');
    if (p.rarity) q = q.in('rarity', p.rarity.split(','));
    const price = p.kind === 'knife' ? 'price' : 'vip_price';
    q =
      p.sort === 'name' ? q.order('name')
      : p.sort === 'discount' ? q.order('deal_pct', { ascending: false, nullsFirst: false }).order('name')
      : p.sort === 'price_asc' ? q.order(price, { ascending: true }).order('name')
      : p.sort === 'price_desc' ? q.order(price, { ascending: false }).order('name')
      : q.order('rarity_rank', { ascending: false, nullsFirst: false }).order('name');
    const from = (p.page - 1) * p.per;
    const res = await q.range(from, from + p.per - 1);
    // Una página que pasa del final (PostgREST responde 416, PGRST103): vacía, con el total real, como los demás listados.
    const past = res.error?.code === 'PGRST103';
    const rows = past ? [] : (mustHave(res) as unknown as Row[]);
    const total = past ? ((await q.range(0, 0)).count ?? 0) : (res.count ?? rows.length);

    // En qué skins tuyas está cada sticker (uno comprado va en todas las que quieras).
    const placed = new Map<string, string[]>();
    if (u && rows.some((r) => r.kind === 'weapon_sticker')) {
      const st = mustHave(await c.var.sb.from('game_item_stickers').select('sticker_id, item_id').eq('user_id', u.id)) as
        { sticker_id: string; item_id: string }[];
      for (const s of st) {
        const on = placed.get(s.sticker_id) ?? [];
        if (!on.includes(s.item_id)) on.push(s.item_id);
        placed.set(s.sticker_id, on);
      }
    }

    // Las armas con skins (para el selector): una consulta liviana, solo con kind=skin.
    let weapons: { weapon: string; name: string; skins: number }[] = [];
    if (p.kind === 'skin')
      weapons = await remember('weapons', async () => {
        const all = await allRows<Row>(() =>
          c.var.sb.from('shop_catalog').select('weapon, name').eq('game', GAME).eq('kind', 'skin').order('id'),
        );
        const by = new Map<string, { weapon: string; name: string; skins: number }>();
        for (const r of all) {
          const w = by.get(r.weapon!) ?? { weapon: r.weapon!, name: weaponName(r.name ?? r.weapon!), skins: 0 };
          w.skins++;
          by.set(r.weapon!, w);
        }
        return [...by.values()].sort((a, b) => a.name.localeCompare(b.name));
      });

    // Los tipos de guantes (para el filtro), solo con kind=glove.
    let types: { def_index: number; name: string; items: number }[] = [];
    if (p.kind === 'glove')
      types = await remember('types', async () => {
        const by = new Map<number, { def_index: number; name: string; items: number }>();
        for (const r of await allRows<Row>(() =>
          c.var.sb.from('shop_catalog').select('def_index, name').eq('game', GAME).eq('kind', 'glove').order('id'),
        )) {
          const t = by.get(r.def_index!) ?? { def_index: r.def_index!, name: weaponName(r.name ?? ''), items: 0 };
          t.items++;
          by.set(r.def_index!, t);
        }
        return [...by.values()].sort((a, b) => a.name.localeCompare(b.name));
      });

    const items = rows.map((r) => {
      const owned = !!me?.owned.has(r.id!);
      return {
        id: r.id!, kind: kindOf(r.kind), name: r.name ?? '', weapon: r.weapon ?? '', def_index: r.def_index,
        paint_kit: r.paint_kit, rarity: r.rarity, vip_only: !!r.vip_only, price: r.price, vip_points_price: r.vip_points_price,
        vip_price: r.vip_price, sticker_kit: r.sticker_kit,
        deal: r.deal_pct == null ? null : {
          pct: r.deal_pct, ends_at: r.deal_ends!, price: r.base_price, vip_points_price: r.base_vip_points_price, vip_price: r.base_vip_price,
        },
        placed_on: placed.get(r.id!) ?? [], owned,
        usable: owned && (!r.vip_only || !!me?.vip || !!me?.vipFree.has(r.id!)),
      };
    });
    return c.json({ items, weapons, types, collections, vip: !!me?.vip, total, page: p.page, per: p.per, rarities }, 200);
  })
  .openapi(loadout, async (c) => c.json(toLoadout(mustHave(await c.var.sb.rpc('my_loadout', { p_game: GAME }))), 200))
  .openapi(loadoutPut, async (c) => {
    const b = c.req.valid('json');
    const r = mustHave(
      await c.var.sb.rpc('set_my_loadout', {
        p_game: GAME, p_slot: b.slot, ...(b.item ? { p_item: b.item } : {}),
        ...(b.wear !== undefined ? { p_wear: b.wear } : {}), ...(b.seed !== undefined ? { p_seed: b.seed } : {}),
      }),
    );
    return c.json(toLoadout(r), 200);
  })
  .openapi(mods, async (c) =>
    c.json({ items: (mustHave(await c.var.sb.rpc('my_item_mods', { p_game: GAME })) ?? []) as z.infer<typeof ItemModsList>['items'] }, 200),
  )
  .openapi(modsPut, async (c) => {
    const { id } = c.req.valid('param');
    const b = c.req.valid('json');
    const r = mustHave(await c.var.sb.rpc('set_my_item_mods', { p_item: id, p_name: b.name ?? '', p_stattrak: b.stattrak }));
    return c.json(toLoadout(r), 200);
  })
  .openapi(stickersPut, async (c) => {
    const { id } = c.req.valid('param');
    const b = c.req.valid('json');
    const r = mustHave(await c.var.sb.rpc('set_my_item_stickers', { p_item: id, p_stickers: b.stickers.map((s) => s ?? '') }));
    return c.json(toLoadout(r), 200);
  })
  .openapi(inventory, async (c) => {
    const { id } = c.req.valid('param');
    const q = c.req.valid('query');
    const r = mustHave(
      await c.var.sb.rpc('player_csgo_inventory', { p_player: id, p_kind: q.kind, p_page: q.page, p_per: q.per }),
    ) as unknown as Omit<z.infer<typeof PlayerInventory>, 'page' | 'per'>;
    return c.json({ ...r, page: q.page, per: q.per }, 200);
  })
  .openapi(visibility, async (c) => {
    const pub = mustHave(await c.var.sb.rpc('set_my_csgo_inventory_public', { p_public: c.req.valid('json').public }));
    return c.json({ public: !!pub }, 200);
  })
  .openapi(presets, async (c) => {
    const q = c.req.valid('query');
    const r = mustHave(await c.var.sb.rpc('csgo_presets', { p_sort: q.sort, p_page: q.page, p_per: q.per })) as unknown as
      { items: z.infer<typeof Preset>[]; total: number; vip: boolean };
    return c.json({ ...r, page: q.page, per: q.per, max: PRESET_MAX }, 200);
  })
  .openapi(presetCreate, async (c) => {
    const b = c.req.valid('json');
    const r = mustHave(await c.var.sb.rpc('csgo_preset_save', { p_player: b.player ?? null, p_name: b.name }));
    return c.json(r as unknown as z.infer<typeof Preset>, 201);
  })
  .openapi(presetRename, async (c) => {
    const { id } = c.req.valid('param');
    const r = mustHave(await c.var.sb.rpc('csgo_preset_rename', { p_id: id, p_name: c.req.valid('json').name }));
    return c.json(r as unknown as z.infer<typeof Preset>, 200);
  })
  .openapi(presetDelete, async (c) => {
    const { id } = c.req.valid('param');
    const { error } = await c.var.sb.rpc('csgo_preset_delete', { p_id: id });
    if (error) throw fromPostgrest(error);
    return c.body(null, 204);
  })
  .openapi(presetApply, async (c) => {
    const { id } = c.req.valid('param');
    const r = mustHave(await c.var.sb.rpc('csgo_preset_apply', { p_id: id })) as unknown as
      { applied: number; missing: z.infer<typeof PresetApplied>['missing']; loadout: unknown };
    return c.json({ applied: r.applied, missing: r.missing, loadout: toLoadout(r.loadout) }, 200);
  });
