import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"

import { api, unwrap, type Schemas } from "@/api/client"

import { shopKeys } from "./api"

// Cuchillos y skins de CS:GO (replanteo 179, bitácora 2026-12-03-csgo-cuchillos-y-skins). Se compran con la
// compra de siempre (useBuy, que refresca todo lo de "shop"); acá el catálogo y lo puesto.

export type GameItem = Schemas["GameItem"]
export type LoadoutEntry = Schemas["LoadoutEntry"]
export type GameKind = GameItem["kind"]
/** Un torneo o una cápsula de stickers, con cuántos tiene (replanteo 198). */
export type GameItemCollection = Schemas["GameItemList"]["collections"][number]
export type LoadoutSticker = LoadoutEntry["stickers"][number]
export type ItemMods = Schemas["ItemMods"]
export type InventoryItem = Schemas["CsgoInventoryItem"]
export type PlayerInventory = Schemas["PlayerCsgoInventory"]
export type Preset = Schemas["CsgoPreset"]
export type PresetItem = Schemas["CsgoPresetItem"]

export const csgoKeys = {
  all: [...shopKeys.all, "csgo"] as const,
  catalog: (user: string | null, f: CatalogFilter) =>
    [...shopKeys.all, "csgo", "catalog", user, f] as const,
  loadout: [...shopKeys.all, "csgo", "loadout"] as const,
  mods: [...shopKeys.all, "csgo", "mods"] as const,
  presets: [...shopKeys.all, "csgo", "presets"] as const,
  /** El inventario de una ficha en su perfil (replanteo 188). */
  inventory: (player: string) => ["player-csgo-inventory", player] as const,
}

/** Lo que se pide del catálogo de CS:GO. La API filtra, ordena y pagina (QA 2026-12-10), de a páginas (Daniel, 2026-12-13):
 *  nunca se juntan cientos de imágenes en la pantalla. */
export type CatalogFilter = {
  /** Sin tipo, solo con `deals`: las ofertas de todos. */
  kind?: GameKind
  /** Solo lo que está en oferta hoy (replanteo 193). */
  deals?: boolean
  /** Solo para las skins: el arma elegida. */
  weapon?: string
  /** Solo para los guantes: el tipo elegido (su def_index). */
  type?: number
  /** Solo para los stickers (replanteo 198): un torneo o una cápsula, "torneos" o "capsulas". */
  collection?: string
  /** Con un torneo: solo los autógrafos (true) o solo los de equipos (false). */
  signed?: boolean
  q?: string
  owned?: boolean
  rarities?: string[]
  sort?: "rarity" | "price_asc" | "price_desc" | "name" | "discount"
  page?: number
  per?: number
}

export const csgoCatalogOptions = (user: string | null, f: CatalogFilter) =>
  queryOptions({
    queryKey: csgoKeys.catalog(user, f),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/shop/csgo", {
          params: {
            query: {
              ...(f.kind ? { kind: f.kind } : {}),
              ...(f.deals ? { deals: "true" as const } : {}),
              ...(f.kind === "skin" && f.weapon && !f.q
                ? { weapon: f.weapon }
                : {}),
              ...(f.kind === "glove" && f.type ? { type: f.type } : {}),
              ...(f.kind === "sticker" && f.collection
                ? { collection: f.collection }
                : {}),
              ...(f.kind === "sticker" && f.signed !== undefined
                ? { signed: f.signed ? ("true" as const) : ("false" as const) }
                : {}),
              ...(f.q ? { q: f.q } : {}),
              ...(f.owned ? { owned: "true" as const } : {}),
              ...(f.rarities?.length ? { rarity: f.rarities.join(",") } : {}),
              ...(f.sort ? { sort: f.sort } : {}),
              ...(f.page && f.page > 1 ? { page: f.page } : {}),
              ...(f.per ? { per: f.per } : {}),
            },
          },
          signal,
        })
      ),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  })

// Lo puesto se vuelve a leer cada 15 s con la página a la vista y al volver a ella: así se ve lo que cambias en el juego
// (!knife y !ws) y las kills del StatTrak sin recargar (replanteo 182).
export const loadoutOptions = queryOptions({
  queryKey: csgoKeys.loadout,
  queryFn: ({ signal }) =>
    unwrap(api.GET("/api/v1/shop/csgo/loadout", { signal })),
  refetchInterval: 15_000,
  refetchOnWindowFocus: true,
})

/** Nombre, StatTrak y stickers de cada cuchillo o skin tuya, puesta o no (Daniel, 2026-12-13): para "Ajustar" una que no
 *  tienes puesta. Solo trae las que tienen algo. */
export const itemModsOptions = queryOptions({
  queryKey: csgoKeys.mods,
  queryFn: ({ signal }) =>
    unwrap(api.GET("/api/v1/shop/csgo/mods", { signal })),
  staleTime: 15_000,
})

export function useSetLoadout() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Schemas["LoadoutPut"]) =>
      unwrap(api.PUT("/api/v1/shop/csgo/loadout", { body })),
    onSuccess: (loadout) => qc.setQueryData(csgoKeys.loadout, loadout),
  })
}

/** Nombre y StatTrak de un cuchillo o una skin tuya (replanteo 182). */
export function useSetMods() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      item,
      ...body
    }: { item: string } & Schemas["ItemModsPut"]) =>
      unwrap(
        api.PUT("/api/v1/shop/csgo/items/{id}/mods", {
          params: { path: { id: item } },
          body,
        })
      ),
    onSuccess: (loadout) => {
      qc.setQueryData(csgoKeys.loadout, loadout)
      void qc.invalidateQueries({ queryKey: csgoKeys.mods })
    },
  })
}

/** Los stickers de una skin de arma tuya, puesta o no: lugares 0 a 3 (replanteo 182). Un sticker comprado va en todas
 *  las skins que quieras (Daniel, 2026-12-13). */
export function useSetStickers() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      item,
      stickers,
    }: {
      item: string
      stickers: (string | null)[]
    }) =>
      unwrap(
        api.PUT("/api/v1/shop/csgo/items/{id}/stickers", {
          params: { path: { id: item } },
          body: { stickers },
        })
      ),
    onSuccess: (loadout) => {
      qc.setQueryData(csgoKeys.loadout, loadout)
      void qc.invalidateQueries({ queryKey: csgoKeys.mods })
      // Cambia en qué skins está cada sticker, que el catálogo muestra.
      void qc.invalidateQueries({ queryKey: [...csgoKeys.all, "catalog"] })
    },
  })
}

/** Rareza de un sticker, con los nombres del juego (el color es el de la rareza). */
export const STICKER_RARITY: Record<string, string> = {
  common: "Básico",
  rare: "Alta calidad",
  mythical: "Notable",
  legendary: "Exótico",
  ancient: "Extraordinario",
}

/** Un arma con lugar para stickers: las skins de armas, no los cuchillos. */
export const takesStickers = (e: { kind: string; weapon: string | null }) =>
  e.kind === "skin" && !isKnifeClass(e.weapon ?? "")

/** Rareza del juego → nombre y color de CS:GO. */
export const RARITY: Record<string, { label: string; color: string }> = {
  common: { label: "Consumo", color: "#b0c3d9" },
  uncommon: { label: "Industrial", color: "#5e98d9" },
  rare: { label: "Militar", color: "#4b69ff" },
  mythical: { label: "Restringida", color: "#8847ff" },
  legendary: { label: "Clasificada", color: "#d32ce6" },
  ancient: { label: "Encubierta", color: "#eb4b4b" },
  immortal: { label: "Contrabando", color: "#e4ae39" },
  unusual: { label: "★ Especial", color: "#e4ae39" },
}

/** El desgaste que admite cada cosa: los guantes, de 0.06 a 0.80, como en el juego (replanteo 192). */
export const wearRange = (kind: string): [number, number] =>
  kind === "glove" ? [0.06, 0.8] : [0, 1]

/** Nombre del desgaste como en CS:GO. */
export function wearName(w: number) {
  if (w < 0.07) return "Recién fabricado"
  if (w < 0.15) return "Casi nuevo"
  if (w < 0.38) return "Algo desgastado"
  if (w < 0.45) return "Bastante desgastado"
  return "Deplorable"
}

/** De la más común a la más rara (para ordenar y para los filtros). */
export const RARITY_ORDER = [
  "common",
  "uncommon",
  "rare",
  "mythical",
  "legendary",
  "ancient",
  "immortal",
  "unusual",
] as const

export const rarityRank = (r: string | null | undefined) =>
  r ? RARITY_ORDER.indexOf(r as (typeof RARITY_ORDER)[number]) : -1

/** Color de la rareza; un cuchillo sin skin va como ★. */
export const rarityColor = (r: string | null | undefined, knife = false) =>
  (r ? RARITY[r]?.color : undefined) ??
  (knife ? RARITY.unusual.color : "#8a8f98")

/**
 * Imágenes de los archivos del juego (csgo_port/skins/imagenes.mjs): una por artículo y una por arma sin
 * skin. En producción, en el R2; en desarrollo, en public/csgo/.
 */
// Las imágenes están en el R2 de Daniel (bucket cmleague-descargas, carpeta csgo/), no en el VPS (Daniel, 2026-12-14).
// En desarrollo y en las pruebas, las de public/csgo/. VITE_CSGO_IMG_URL cambia la dirección.
const CSGO_IMG: string =
  import.meta.env.VITE_CSGO_IMG_URL ??
  (import.meta.env.DEV ? "/csgo" : "https://descargas.cmleague.lat/csgo")
export const itemImage = (id: string) => `${CSGO_IMG}/${id}.webp`
export const weaponImage = (weapon: string) => `${CSGO_IMG}/${weapon}.webp`

/** "AK-47 | Asiimov" → ["AK-47", "Asiimov"]; un cuchillo sin skin → [nombre, null]. */
export function splitName(name: string): [string, string | null] {
  const i = name.indexOf(" | ")
  return i < 0 ? [name, null] : [name.slice(0, i), name.slice(i + 3)]
}

export const isKnifeClass = (w: string) =>
  w.startsWith("weapon_knife") || w === "weapon_bayonet"

/** Las armas por tipo, como en el menú de compra de CS:GO. */
export const WEAPON_GROUPS: { id: string; label: string; weapons: string[] }[] =
  [
    {
      id: "rifles",
      label: "Rifles",
      weapons: [
        "weapon_ak47",
        "weapon_m4a1",
        "weapon_m4a1_silencer",
        "weapon_galilar",
        "weapon_famas",
        "weapon_sg556",
        "weapon_aug",
      ],
    },
    {
      id: "snipers",
      label: "Francotiradores",
      weapons: ["weapon_awp", "weapon_ssg08", "weapon_scar20", "weapon_g3sg1"],
    },
    {
      id: "pistols",
      label: "Pistolas",
      weapons: [
        "weapon_glock",
        "weapon_usp_silencer",
        "weapon_hkp2000",
        "weapon_p250",
        "weapon_deagle",
        "weapon_revolver",
        "weapon_fiveseven",
        "weapon_tec9",
        "weapon_cz75a",
        "weapon_elite",
      ],
    },
    {
      id: "smgs",
      label: "Subfusiles",
      weapons: [
        "weapon_mac10",
        "weapon_mp9",
        "weapon_mp7",
        "weapon_mp5sd",
        "weapon_ump45",
        "weapon_p90",
        "weapon_bizon",
      ],
    },
    {
      id: "heavy",
      label: "Pesadas",
      weapons: [
        "weapon_nova",
        "weapon_xm1014",
        "weapon_mag7",
        "weapon_sawedoff",
        "weapon_m249",
        "weapon_negev",
      ],
    },
  ]

/** El grupo de un arma: el de la tabla, "knives" para los cuchillos y "other" para lo que no está. */
export const groupOf = (w: string) =>
  isKnifeClass(w)
    ? "knives"
    : (WEAPON_GROUPS.find((g) => g.weapons.includes(w))?.id ?? "other")

// El inventario de CS:GO en el perfil y los presets (replanteo 188, bitácora 2026-12-14-csgo-inventario-en-perfil).

/** Lo puesto y una página de lo que tiene una ficha, de un tipo. Público salvo que el dueño lo oculte. */
export const playerInventoryOptions = (
  player: string,
  kind: GameKind = "skin",
  page = 1,
  per = 30
) =>
  queryOptions({
    queryKey: [...csgoKeys.inventory(player), kind, page, per] as const,
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/players/{id}/csgo/inventory", {
          params: { path: { id: player }, query: { kind, page, per } },
          signal,
        })
      ),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })

export function useSetInventoryVisibility() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Schemas["CsgoInventoryVisibility"]) =>
      unwrap(api.PUT("/api/v1/shop/csgo/inventory/visibility", { body })),
    onSuccess: () =>
      void qc.invalidateQueries({ queryKey: ["player-csgo-inventory"] }),
  })
}

/** Tus presets (hasta 10): con lo que te cuesta cada cosa y si ya la tienes. */
export const presetsOptions = (sort: "recent" | "name" = "recent") =>
  queryOptions({
    queryKey: [...csgoKeys.presets, sort] as const,
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/shop/csgo/presets", {
          params: { query: { sort, per: 10 } },
          signal,
        })
      ),
    staleTime: 15_000,
  })

export function useSavePreset() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Schemas["CsgoPresetCreate"]) =>
      unwrap(api.POST("/api/v1/shop/csgo/presets", { body })),
    onSuccess: () => void qc.invalidateQueries({ queryKey: csgoKeys.presets }),
  })
}

export function useRenamePreset() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      unwrap(
        api.PATCH("/api/v1/shop/csgo/presets/{id}", {
          params: { path: { id } },
          body: { name },
        })
      ),
    onSuccess: () => void qc.invalidateQueries({ queryKey: csgoKeys.presets }),
  })
}

export function useDeletePreset() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.DELETE("/api/v1/shop/csgo/presets/{id}", {
          params: { path: { id } },
        })
      ),
    onSuccess: () => void qc.invalidateQueries({ queryKey: csgoKeys.presets }),
  })
}

/** Usar un preset: pone lo que tienes y devuelve lo que falta. Lo puesto y lo de cada skin cambian. */
export function useApplyPreset() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.POST("/api/v1/shop/csgo/presets/{id}/apply", {
          params: { path: { id } },
        })
      ),
    onSuccess: (r) => {
      qc.setQueryData(csgoKeys.loadout, r.loadout)
      void qc.invalidateQueries({ queryKey: csgoKeys.mods })
      void qc.invalidateQueries({ queryKey: ["player-csgo-inventory"] })
    },
  })
}
