import { z } from '@hono/zod-openapi';
import { boolParam } from '../lib/list';

// Cuchillos y skins de CS:GO (replanteo 179, bitácora docs/bitacora/2026-12-03-csgo-cuchillos-y-skins). Se compran por la
// ruta de siempre (POST /api/v1/shop/items/{id}/buy) y se equipan acá; el servidor los lee con csstv_loadout.

const GameKind = z.enum(['knife', 'glove', 'skin', 'sticker']).openapi({
  description:
    '`knife` (cuchillo, con puntos), `glove` (guantes, solo VIP, con puntos; replanteo 192), `skin` (solo VIP, con puntos) o `sticker` ' +
    '(de arma, solo VIP, con puntos; replanteo 182)',
});
const EquipKind = z.enum(['knife', 'glove', 'skin']);
const ItemId = z.string().regex(/^[a-z0-9-]{2,60}$/, 'Artículo inválido');
const WeaponClass = z.string().regex(/^weapon_[a-z0-9_]{2,40}$/, 'Arma inválida');

/** Una oferta (replanteo 193): el descuento, hasta cuándo y los precios sin ella. */
const Deal = z
  .object({
    pct: z.number().int(),
    ends_at: z.string(),
    price: z.number().int().nullable(),
    vip_points_price: z.number().int().nullable(),
    vip_price: z.number().int().nullable(),
  })
  .openapi('GameItemDeal');

export const GameItem = z
  .object({
    id: z.string(),
    kind: GameKind,
    name: z.string(),
    weapon: z.string().openapi({ description: 'Clase del arma (`weapon_ak47`, `weapon_knife_karambit`…); vacío en un sticker y en los guantes' }),
    def_index: z.number().int().nullable().openapi({ description: 'Índice del cuchillo o del tipo de guantes; null en una skin' }),
    paint_kit: z.number().int().nullable().openapi({ description: 'La skin (paint kit); null en un cuchillo' }),
    rarity: z.string().nullable(),
    vip_only: z.boolean(),
    price: z.number().int().nullable().openapi({ description: 'Puntos (cuchillos), con la oferta si está en una' }),
    vip_points_price: z.number().int().nullable().openapi({ description: 'Puntos siendo VIP (cuchillos)' }),
    vip_price: z.number().int().nullable().openapi({ description: 'Precio en puntos de las skins, los guantes y los stickers (solo VIP; replanteo 179)' }),
    sticker_kit: z.number().int().nullable().openapi({ description: 'El sticker del juego; null si no es un sticker' }),
    deal: Deal.nullable().openapi({ description: 'La oferta de hoy (replanteo 193); null si no está en oferta. Los precios de arriba ya la tienen' }),
    placed_on: z.array(z.string()).openapi({
      description: 'Un sticker tuyo: las skins donde lo pusiste (ids). Un sticker comprado va en todas las que quieras',
    }),
    owned: z.boolean(),
    usable: z.boolean().openapi({ description: 'La tiene y la puede usar hoy (una skin, mientras dura el VIP)' }),
  })
  .openapi('GameItem');

export const GameItemQuery = z.object({
  kind: GameKind.optional().openapi({ description: 'Obligatorio, salvo con `deals`: sin él, las ofertas de todos los tipos' }),
  deals: boolParam('Solo lo que está en oferta hoy'),
  weapon: WeaponClass.optional().openapi({ description: 'Solo las skins de esa arma (o de ese cuchillo). Solo con `kind=skin`' }),
  type: z.coerce.number().int().min(1).max(65535).optional().openapi({ description: 'Solo ese tipo de guantes (su `def_index`). Solo con `kind=glove`' }),
  collection: z.string().regex(/^(torneos|torneo\d{1,3}|capsulas|capsula\d{1,5}|sueltos)$/).optional().openapi({
    description: 'Solo los stickers de ese torneo o cápsula (los códigos de `collections`), de todos los `torneos` o de todas las `capsulas`. Solo con `kind=sticker`',
  }),
  signed: boolParam('Solo los autógrafos de jugadores (`true`) o los demás (`false`). Solo con `kind=sticker`'),
  owned: boolParam('Solo lo que tienes. Necesita sesión'),
  q: z.string().max(40).optional().openapi({ description: 'Busca en el nombre: todas las palabras, en cualquier orden' }),
  rarity: z
    .string()
    .regex(/^[a-z]+(,[a-z]+){0,7}$/)
    .optional()
    .openapi({ description: 'Solo esas rarezas, separadas por coma (`ancient,immortal`)' }),
  sort: z.enum(['rarity', 'price_asc', 'price_desc', 'name', 'discount']).default('rarity').openapi({
    description: '`rarity` (las más raras primero), `price_asc`, `price_desc`, `name` o `discount` (el descuento más grande primero)',
  }),
  // Paginado como los demás listados (Daniel, 2026-12-13): la web muestra de a 60 y no junta cientos de imágenes.
  page: z.coerce.number().int().min(1).max(1000).default(1).openapi({ description: 'Página, desde 1' }),
  per: z.coerce.number().int().min(1).max(600).default(60).openapi({
    description: 'Cuántos por página (hasta 600; la tienda usa 60 y el selector de skins para un sticker, más, sin imágenes)',
  }),
});
export const GameItemList = z
  .object({
    items: z.array(GameItem),
    weapons: z.array(z.object({ weapon: z.string(), name: z.string(), skins: z.number().int() })).openapi({
      description: 'Las armas con skins, para elegir (solo con `kind=skin`)',
    }),
    types: z.array(z.object({ def_index: z.number().int(), name: z.string(), items: z.number().int() })).openapi({
      description: 'Los tipos de guantes, para elegir (solo con `kind=glove`)',
    }),
    collections: z
      .array(z.object({
        code: z.string(), group: z.enum(['tournament', 'capsule', 'other']), name: z.string(),
        items: z.number().int(), signed: z.number().int().openapi({ description: 'Cuántos de esos son autógrafos' }),
      }))
      .openapi({ description: 'Los torneos y las cápsulas con algo en lo buscado, sin contar los filtros de colección, autógrafos y rareza (solo con `kind=sticker`)' }),
    vip: z.boolean().openapi({ description: 'Si la cuenta es VIP hoy' }),
    total: z.number().int().openapi({ description: 'Cuántos coinciden en total (items trae la página `page`, de a `per`)' }),
    page: z.number().int(),
    per: z.number().int(),
    rarities: z.record(z.string(), z.number().int()).openapi({
      description: 'Cuántos hay de cada rareza en lo buscado, sin contar el filtro de rareza (para sus botones)',
    }),
  })
  .openapi('GameItemList');

const StickerOn = z.object({ pos: z.number().int(), id: z.string(), name: z.string(), sticker_kit: z.number().int(), rarity: z.string().nullable() });

export const LoadoutEntry = z
  .object({
    slot: z.string().openapi({ description: '`knife`, `gloves` o la clase del arma' }),
    item_id: z.string(),
    kind: EquipKind,
    name: z.string(),
    weapon: z.string().nullable(),
    def_index: z.number().int().nullable(),
    paint_kit: z.number().int().nullable(),
    rarity: z.string().nullable(),
    wear: z.number(),
    seed: z.number().int(),
    usable: z.boolean().openapi({ description: 'false: está puesto pero hoy no se ve (por ejemplo, terminó el VIP)' }),
    // (replanteo 182)
    name_tag: z.string().nullable().openapi({ description: 'El nombre que le pusiste' }),
    stattrak: z.boolean().openapi({ description: 'StatTrak encendido' }),
    kills: z.number().int().openapi({ description: 'Kills con el StatTrak (se guardan aunque lo apagues)' }),
    stickers: z.array(StickerOn),
  })
  .openapi('LoadoutEntry');
export const Loadout = z.object({ items: z.array(LoadoutEntry) }).openapi('Loadout');

// Nombre, StatTrak y stickers de cada cuchillo o skin tuya, esté puesta o no (Daniel, 2026-12-13): para "Ajustar" una
// skin que no tienes puesta. Solo las que tienen algo.
export const ItemMods = z
  .object({
    item_id: z.string(),
    name_tag: z.string().nullable(),
    stattrak: z.boolean(),
    kills: z.number().int(),
    stickers: z.array(StickerOn),
  })
  .openapi('ItemMods');
export const ItemModsList = z.object({ items: z.array(ItemMods) }).openapi('ItemModsList');

export const LoadoutPut = z
  .object({
    slot: z.union([z.literal('knife'), z.literal('gloves'), WeaponClass]),
    item: ItemId.nullable().openapi({ description: 'null: el de siempre (saca lo puesto)' }),
    wear: z.number().min(0).max(1).optional().openapi({ description: 'Desgaste, de 0 (nueva) a 1; en los guantes, de 0.06 a 0.80' }),
    seed: z.number().int().min(0).max(1000).optional().openapi({ description: 'Semilla del dibujo' }),
  })
  .openapi('LoadoutPut');

// Nombre y StatTrak de un cuchillo o una skin tuya (replanteo 182).
export const ItemModsPut = z
  .object({
    name: z.string().max(40).nullable().openapi({ description: 'Hasta 20 caracteres, sin comillas, barras, < >, % ni ;. null o vacío: sin nombre' }),
    stattrak: z.boolean().openapi({ description: 'Cuenta tus kills con esa arma. Apagado, el contador se guarda' }),
  })
  .openapi('ItemModsPut');
// Los stickers de una skin de arma tuya, puesta o no: lugares 0 a 3 (null deja el lugar vacío). Un sticker comprado va en todas
// las skins que quieras, y también repetido en la misma.
export const ItemStickersPut = z
  .object({ stickers: z.array(ItemId.nullable()).max(4) })
  .openapi('ItemStickersPut');
export const ItemParams = z.object({ id: ItemId.openapi({ param: { name: 'id', in: 'path' } }) });

// El inventario de CS:GO en el perfil y los presets (replanteo 188, bitácora docs/bitacora/2026-12-14-csgo-inventario-en-perfil).
// El perfil muestra lo puesto que se ve en el juego y todo lo comprado; el dueño lo puede ocultar. Los presets son de VIP.
export const PlayerIdParams = z.object({ id: z.guid().openapi({ param: { name: 'id', in: 'path' }, description: 'La ficha del jugador' }) });
export const PlayerInventoryQuery = z.object({
  kind: GameKind.default('skin'),
  page: z.coerce.number().int().min(1).max(1000).default(1).openapi({ description: 'Página, desde 1' }),
  per: z.coerce.number().int().min(1).max(100).default(30).openapi({ description: 'Cuántos por página (hasta 100)' }),
});
export const InventoryItem = z
  .object({
    id: z.string(),
    kind: GameKind,
    name: z.string(),
    weapon: z.string().openapi({ description: 'Clase del arma; vacío en un sticker' }),
    def_index: z.number().int().nullable(),
    paint_kit: z.number().int().nullable(),
    rarity: z.string().nullable(),
    sticker_kit: z.number().int().nullable(),
    usable: z.boolean().openapi({ description: 'Se ve hoy en el juego (una skin, mientras dura el VIP)' }),
    equipped: z.boolean().openapi({ description: 'Lo tiene puesto' }),
    name_tag: z.string().nullable(),
    stattrak: z.boolean(),
    kills: z.number().int(),
    stickers: z.array(StickerOn),
  })
  .openapi('CsgoInventoryItem');
export const PlayerInventory = z
  .object({
    account: z.boolean().openapi({ description: 'false: la ficha no tiene cuenta (no tiene inventario)' }),
    hidden: z.boolean().openapi({ description: 'El dueño lo ocultó: no viene nada más' }),
    mine: z.boolean().openapi({ description: 'Es tu ficha' }),
    public: z.boolean().openapi({ description: 'Está a la vista de todos' }),
    loadout: z.array(LoadoutEntry).openapi({ description: 'Lo puesto que se le ve hoy en el juego' }),
    items: z.array(InventoryItem).openapi({ description: 'Una página de lo que tiene del tipo pedido, de lo más raro a lo menos' }),
    total: z.number().int(),
    page: z.number().int(),
    per: z.number().int(),
    counts: z.record(z.string(), z.number().int()).openapi({ description: 'Cuántos tiene de cada tipo (knife, glove, skin, sticker)' }),
  })
  .openapi('PlayerCsgoInventory');
export const InventoryVisibility = z
  .object({ public: z.boolean().openapi({ description: 'true: se ve en tu perfil; false: oculto (nadie lo ve ni lo copia)' }) })
  .openapi('CsgoInventoryVisibility');

export const PRESET_MAX = 10;
export const PresetItem = z
  .object({
    id: z.string(),
    kind: GameKind,
    name: z.string(),
    weapon: z.string(),
    def_index: z.number().int().nullable(),
    paint_kit: z.number().int().nullable(),
    rarity: z.string().nullable(),
    sticker_kit: z.number().int().nullable(),
    vip_only: z.boolean(),
    owned: z.boolean().openapi({ description: 'Lo tienes' }),
    usable: z.boolean().openapi({ description: 'Lo puedes usar hoy' }),
    cost: z.number().int().nullable().openapi({ description: 'Lo que te cuesta en puntos; null si ya no está a la venta' }),
    cost_before: z.number().int().nullable().openapi({ description: 'Lo que costaba sin la oferta; null si no está en oferta' }),
  })
  .openapi('CsgoPresetItem');
export const Preset = z
  .object({
    id: z.string(),
    name: z.string(),
    created_at: z.string(),
    updated_at: z.string(),
    source: z.object({ id: z.string(), nick: z.string() }).nullable().openapi({ description: 'El jugador de donde se copió; null: el tuyo' }),
    items: z.array(
      z.object({
        slot: z.string(),
        wear: z.number(),
        seed: z.number().int(),
        name_tag: z.string().nullable(),
        item: PresetItem,
        stickers: z.array(z.object({ pos: z.number().int(), item: PresetItem })),
      }),
    ),
  })
  .openapi('CsgoPreset');
export const PresetListQuery = z.object({
  sort: z.enum(['recent', 'name']).default('recent').openapi({ description: '`recent` (los últimos primero) o `name`' }),
  page: z.coerce.number().int().min(1).max(100).default(1),
  per: z.coerce.number().int().min(1).max(50).default(10),
});
export const PresetList = z
  .object({
    items: z.array(Preset),
    total: z.number().int(),
    page: z.number().int(),
    per: z.number().int(),
    max: z.number().int().openapi({ description: 'Cuántos se pueden guardar' }),
    vip: z.boolean().openapi({ description: 'Si la cuenta es VIP hoy (sin VIP solo se pueden borrar)' }),
  })
  .openapi('CsgoPresetList');
const PresetName = z.string().trim().min(1, 'Ponle un nombre.').max(40, 'El nombre va hasta 40 caracteres.');
export const PresetCreate = z
  .object({
    name: PresetName,
    player: z.guid().nullable().optional().openapi({ description: 'La ficha de quien copias lo puesto; sin ella, lo tuyo' }),
  })
  .openapi('CsgoPresetCreate');
export const PresetRename = z.object({ name: PresetName }).openapi('CsgoPresetRename');
export const PresetParams = z.object({ id: z.uuid().openapi({ param: { name: 'id', in: 'path' } }) });
export const PresetApplied = z
  .object({
    applied: z.number().int().openapi({ description: 'Cuántos lugares se pusieron' }),
    missing: z.array(PresetItem).openapi({ description: 'Lo que no tienes (o no puedes usar), con su precio' }),
    loadout: Loadout,
  })
  .openapi('CsgoPresetApplied');
