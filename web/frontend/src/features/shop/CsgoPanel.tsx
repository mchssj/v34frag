import { useQuery, useQueryClient } from "@tanstack/react-query"
import { cn } from "cn"
import {
  ArrowDownWideNarrowIcon,
  CheckIcon,
  CoinsIcon,
  EyeIcon,
  HandIcon,
  LockIcon,
  SearchIcon,
  SparklesIcon,
  StickerIcon,
  SwordIcon,
  XIcon,
} from "lucide-react"
import {
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react"
import { toast } from "sonner"

import { errorMessage } from "@/api/errors"
import { useMe } from "@/auth/queries"
import { InfoTip } from "@/components/brand/InfoTip"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"

import { priceChanged, useBuy } from "./api"
import {
  RARITY,
  RARITY_ORDER,
  STICKER_RARITY,
  WEAPON_GROUPS,
  csgoCatalogOptions,
  groupOf,
  isKnifeClass,
  itemModsOptions,
  loadoutOptions,
  rarityColor,
  splitName,
  takesStickers,
  useSetLoadout,
  useSetMods,
  useSetStickers,
  wearName,
  wearRange,
  weaponImage,
  type GameItem,
  type GameItemCollection,
  type GameKind,
  type ItemMods,
  type LoadoutEntry,
} from "./csgo"
import {
  GameImage,
  LoadoutShowcase,
  Pager,
  num,
  rowOf,
  stage,
  type PreviewRow,
} from "./CsgoParts"
import { CsgoDeals } from "./CsgoDeals"
import { CsgoPresets } from "./CsgoPresets"
import type { Points } from "./types"

// Pestaña "CS:GO" de la tienda y del inventario (replanteo 179): cuchillos con puntos (el VIP paga menos) y
// guantes (replanteo 192), skins y stickers solo VIP, también con puntos (Daniel, 2026-12-06), uno por uno. Lo puesto se ve en los servidores de CS:GO desde la próxima vez que
// aparezcas; en el juego se cambia con !knife, !gloves y !ws.
//
// Las imágenes salen de los archivos del juego (csgo_port/skins/imagenes.mjs; en producción, en el R2: ver itemImage): una por skin y por
// cuchillo, y una por arma para el selector.

// De a cuánto se muestra; la API devuelve hasta 600 (después, afinar la búsqueda o la rareza).
// De a cuántos por página: con 60 tarjetas (unos 400 KB de imágenes) la página no se pone pesada (Daniel, 2026-12-13).
const PER = 60
// Tus stickers en "Ajustar", de a cuántos.
const PER_PICK = 36
// Tus skins para elegir dónde va un sticker: solo nombres, sin imágenes.
const MAX_TARGETS = 600

/** Lo que cambió en "Ajustar" (solo lo que cambió). */
type EditorChanges = {
  wear?: number
  seed?: number
  mods?: { name: string | null; stattrak: boolean }
  stickers?: (string | null)[]
}

const seg =
  "inline-flex h-[30px] shrink-0 items-center gap-1.5 rounded-[calc(var(--radius)-4px)] px-3 text-[13px] font-semibold text-muted-foreground transition-colors hover:text-foreground"
const segOn = "bg-background text-foreground shadow-[0_1px_2px_rgb(0_0_0/.1)]"
const GOLD = "#e8b53a"

type Sort = "rarity" | "price_asc" | "price_desc" | "name"
const SORTS: Record<Sort, string> = {
  rarity: "Más raras primero",
  price_desc: "Más caras primero",
  price_asc: "Más baratas primero",
  name: "Por nombre",
}

/** Lo que cuesta hoy, en puntos. Las skins y los stickers (solo VIP) cobran su vip_price en puntos (replanteo 179). En
 *  oferta (replanteo 193), antes costaba lo que le tocaba a esta cuenta: un VIP, su precio VIP. */
function cost(
  i: GameItem,
  vip: boolean
): { amount: number; before: number | null } {
  if (i.deal) {
    const { price, vip_points_price, vip_price } = i.deal
    const full = { ...i, price, vip_points_price, vip_price, deal: null }
    return {
      amount: cost({ ...i, deal: null }, vip).amount,
      before: cost(full, vip).amount,
    }
  }
  if (i.kind !== "knife") return { amount: i.vip_price ?? 0, before: null }
  const base = i.price ?? 0
  const cut =
    vip && i.vip_points_price != null && i.vip_points_price < base
      ? i.vip_points_price
      : null
  return {
    amount: cut ?? base,
    before: cut != null ? base : null,
  }
}

const slotOf = (i: { kind: string; weapon: string | null }) =>
  i.kind === "knife"
    ? "knife"
    : i.kind === "glove"
      ? "gloves"
      : (i.weapon ?? "")

/** Lo que va en una pestaña: su nombre y su ícono. */
const TABS: { kind: GameKind; label: string; Icon: typeof SwordIcon }[] = [
  { kind: "knife", label: "Cuchillos", Icon: SwordIcon },
  { kind: "glove", label: "Guantes", Icon: HandIcon },
  { kind: "skin", label: "Skins", Icon: SparklesIcon },
  { kind: "sticker", label: "Stickers", Icon: StickerIcon },
]

/** Una skin o un cuchillo tuyo que no tienes puesto, como lo puesto, para "Ajustar" (Daniel, 2026-12-13): el desgaste y
 *  la semilla son de lo puesto en cada arma, así que acá van los de siempre y el editor no los muestra. */
const entryOf = (i: GameItem, m: ItemMods | undefined): LoadoutEntry => ({
  slot: slotOf(i),
  item_id: i.id,
  kind: i.kind === "sticker" ? "skin" : i.kind,
  name: i.name,
  weapon: i.weapon || null,
  def_index: i.def_index,
  paint_kit: i.paint_kit,
  rarity: i.rarity,
  wear: wearRange(i.kind)[0] || 0.0001,
  seed: 0,
  usable: i.usable,
  name_tag: m?.name_tag ?? null,
  stattrak: m?.stattrak ?? false,
  kills: m?.kills ?? 0,
  stickers: m?.stickers ?? [],
})

export function CsgoPanel({
  inventory,
  points,
  onVip,
  trying,
  onTry,
}: {
  inventory: boolean
  points: Points | undefined
  onVip: () => void
  /** Lo que se está probando en la vista previa de la página (CsgoPreview). */
  trying?: string | null
  onTry?: (i: GameItem | null) => void
}) {
  const me = useMe().data
  const [kind, setKind] = useState<GameKind>("knife")
  const [weapon, setWeapon] = useState("weapon_ak47")
  const [type, setType] = useState<number | null>(null)
  const [group, setGroup] = useState("rifles")
  // El torneo o la cápsula de los stickers (replanteo 198). Autógrafos o equipos, solo con un torneo.
  const [collection, setCollection] = useState("")
  const [signed, setSigned] = useState<boolean | undefined>(undefined)
  const pickCollection = (c: string) => {
    setCollection(c)
    setSigned(undefined)
  }
  const [q, setQ] = useState("")
  const [rarities, setRarities] = useState<Set<string>>(new Set())
  const [sort, setSort] = useState<Sort>("rarity")
  const [mine, setMine] = useState(false)
  const [open, setOpen] = useState<GameItem | null>(null)
  const [editing, setEditing] = useState<{
    entry: LoadoutEntry
    /** false: una skin tuya que no tienes puesta (sin desgaste ni "Volver al de siempre"). */
    worn: boolean
    addSticker?: string
  } | null>(null)
  const term = q.trim()
  // La API filtra, ordena y pagina (QA 2026-12-10). Con otro filtro se vuelve a la primera página.
  const rarityList = [...rarities].sort()
  const filterKey = [
    kind,
    weapon,
    type ?? "",
    collection,
    signed ?? "",
    term,
    mine,
    rarityList.join(","),
    sort,
  ].join("|")
  const [page, setPage] = useState(1)
  const [pageKey, setPageKey] = useState(filterKey)
  if (pageKey !== filterKey) {
    setPageKey(filterKey)
    setPage(1)
  }
  const gridTop = useRef<HTMLDivElement>(null)
  const goPage = (p: number) => {
    setPage(p)
    gridTop.current?.scrollIntoView?.({ behavior: "smooth", block: "start" })
  }
  // En el inventario se ve todo lo que tienes, sin elegir arma.
  const filter = useMemo(
    () => ({
      kind,
      weapon: inventory ? "" : weapon,
      type: inventory ? undefined : (type ?? undefined),
      collection,
      signed,
      q: term,
      owned: inventory || mine,
      rarities: rarityList,
      sort,
      per: PER,
    }),
    // rarityList cambia en cada render: filterKey ya lo lleva.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filterKey, inventory]
  )
  const meId = me?.id ?? null
  const catalog = useQuery(csgoCatalogOptions(meId, { ...filter, page }))
  // La lista de la página siguiente se pide antes (solo el texto: las imágenes, al abrirla), así "Siguiente" es inmediato.
  const qc = useQueryClient()
  const pages = Math.ceil((catalog.data?.total ?? 0) / PER)
  // Con otro filtro, hasta que responde se ve lo anterior: su cantidad de páginas no sirve para el nuevo.
  const stale = catalog.isPlaceholderData
  useEffect(() => {
    if (!stale && page < pages)
      void qc.prefetchQuery(
        csgoCatalogOptions(meId, { ...filter, page: page + 1 })
      )
  }, [qc, meId, filter, page, pages, stale])
  const loadout = useQuery({ ...loadoutOptions, enabled: !!me })
  const modsQ = useQuery({ ...itemModsOptions, enabled: !!me })
  // Tus skins de armas, para elegir en cuál va un sticker: solo con la ficha de un sticker tuyo abierta.
  const mySkinsQ = useQuery({
    ...csgoCatalogOptions(me?.id ?? null, {
      kind: "skin",
      owned: true,
      sort: "name",
      per: MAX_TARGETS,
    }),
    enabled: !!me && open?.kind === "sticker" && open.owned,
  })
  // Una skin de cuchillo solo se ve con ese cuchillo: al abrirla se mira si lo tienes (Daniel, 2026-12-18).
  const knifeSkin = open?.kind === "skin" && isKnifeClass(open.weapon)
  const myKnivesQ = useQuery({
    ...csgoCatalogOptions(me?.id ?? null, {
      kind: "knife",
      owned: true,
      per: MAX_TARGETS,
    }),
    enabled: !!me && knifeSkin,
  })
  const buy = useBuy()
  const setLoadout = useSetLoadout()
  const setMods = useSetMods()
  const setStickers = useSetStickers()

  const vip = catalog.data?.vip ?? points?.vip ?? false
  const weapons = useMemo(() => catalog.data?.weapons ?? [], [catalog.data])
  const types = catalog.data?.types ?? []
  const allGloves = types.reduce((n, t) => n + t.items, 0)
  const worn = loadout.data?.items ?? []
  const wornIds = new Set(worn.map((w) => w.item_id))
  const wornKnife = worn.find((w) => w.slot === "knife")?.weapon
  const openKnife = myKnivesQ.data?.items.find((k) => k.weapon === open?.weapon)
  // Solo con las dos respuestas: si no, diría que no lo tienes mientras carga.
  const knifeNotice: KnifeNotice | null =
    !me || !knifeSkin || !myKnivesQ.data || !loadout.data
      ? null
      : !openKnife
        ? { state: "missing" }
        : wornKnife !== open.weapon
          ? { state: "unworn", knife: openKnife }
          : null
  const all = useMemo(() => catalog.data?.items ?? [], [catalog.data])

  // Cuántos hay de cada rareza en lo buscado (sin el filtro de rareza) y la lista, ya filtrada y ordenada por la API.
  const rarityCounts = new Map(Object.entries(catalog.data?.rarities ?? {}))
  const items = all
  const total = catalog.data?.total ?? items.length

  const balance = points ? points.points.balance : 0

  const put = (
    slot: string,
    item: string | null,
    extra?: { wear?: number; seed?: number },
    after?: () => void
  ) =>
    setLoadout.mutate(
      { slot, item, ...extra },
      {
        onSuccess: () => {
          after?.()
          toast.success(
            !item
              ? slot === "gloves"
                ? "Volviste a los de siempre."
                : "Volviste al de siempre."
              : isKnifeClass(slot) && slot !== wornKnife
                ? "Guardada: se ve cuando te pongas ese cuchillo."
                : "Listo: en el servidor se ve desde la próxima ronda."
          )
        },
        onError: (e) => toast.error(errorMessage(e)),
      }
    )

  // Dónde puede ir un sticker: cualquier skin de arma tuya que puedas usar (no los cuchillos), puesta o no; las puestas
  // primero (Daniel, 2026-12-13).
  const modsOf = (id: string) => modsQ.data?.items.find((m) => m.item_id === id)
  const wornTargets = worn.filter((w) => takesStickers(w) && w.usable)
  const stickerTargets: { entry: LoadoutEntry; worn: boolean }[] = [
    ...wornTargets.map((entry) => ({ entry, worn: true })),
    ...(mySkinsQ.data?.items ?? [])
      .filter((i) => i.usable && takesStickers(i) && !wornIds.has(i.id))
      .map((i) => ({ entry: entryOf(i, modsOf(i.id)), worn: false })),
  ]
  const skinName = (id: string) =>
    worn.find((w) => w.item_id === id)?.name ??
    mySkinsQ.data?.items.find((i) => i.id === id)?.name ??
    null
  const placeSticker = (
    sticker: string,
    target: { entry: LoadoutEntry; worn: boolean } | undefined = wornTargets[0]
      ? { entry: wornTargets[0], worn: true }
      : undefined
  ) => {
    setOpen(null)
    if (target) setEditing({ ...target, addSticker: sticker })
    else
      toast.info(
        "Ya es tuyo: ábrelo en tu Inventario para ponerlo en una de tus skins de armas."
      )
  }
  // "Ajustar" lo que tienes, puesto o no.
  const adjust = (i: GameItem) => {
    setOpen(null)
    const on = worn.find((w) => w.item_id === i.id)
    setEditing(
      on
        ? { entry: on, worn: true }
        : { entry: entryOf(i, modsOf(i.id)), worn: false }
    )
  }

  const doBuy = (it: GameItem) =>
    buy.mutate(
      { id: it.id, price: cost(it, vip).amount },
      {
        onSuccess: () => {
          if (it.kind === "sticker") {
            toast.success(`Compraste ${it.name}.`)
            placeSticker(it.id)
            return
          }
          toast.success(`Compraste ${it.name}.`)
          put(slotOf(it), it.id, undefined, () => setOpen(null))
        },
        onError: (e) => {
          toast.error(errorMessage(e))
          // La ficha abierta tiene el precio de antes: se cierra y las listas se vuelven a pedir.
          if (priceChanged(e)) setOpen(null)
        },
      }
    )

  // "Ajustar": desgaste y semilla, nombre y StatTrak y los stickers, cada cosa solo si cambió.
  const saveAll = async (e: LoadoutEntry, c: EditorChanges) => {
    try {
      if (c.wear !== undefined || c.seed !== undefined)
        await setLoadout.mutateAsync({
          slot: e.slot,
          item: e.item_id,
          wear: c.wear,
          seed: c.seed,
        })
      if (c.mods) await setMods.mutateAsync({ item: e.item_id, ...c.mods })
      if (c.stickers)
        await setStickers.mutateAsync({ item: e.item_id, stickers: c.stickers })
      setEditing(null)
      toast.success("Listo: en el servidor se ve desde la próxima ronda.")
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const pickWeapon = (w: string) => {
    setWeapon(w)
    setGroup(groupOf(w))
    setQ("")
    setRarities(new Set())
  }
  const toggleRarity = (r: string) =>
    setRarities((s) => {
      const n = new Set(s)
      if (n.has(r)) n.delete(r)
      else n.add(r)
      return n
    })

  // Armas del grupo elegido, en el orden del juego (las de "other" y los cuchillos, por nombre).
  const groupWeapons = useMemo(() => {
    const g = WEAPON_GROUPS.find((x) => x.id === group)
    const inGroup = weapons.filter((w) => groupOf(w.weapon) === group)
    return g
      ? [...inGroup].sort(
          (a, b) => g.weapons.indexOf(a.weapon) - g.weapons.indexOf(b.weapon)
        )
      : [...inGroup].sort((a, b) => a.name.localeCompare(b.name))
  }, [weapons, group])
  const groups = useMemo(() => {
    const count = (id: string) =>
      weapons
        .filter((w) => groupOf(w.weapon) === id)
        .reduce((n, w) => n + w.skins, 0)
    return [
      ...WEAPON_GROUPS.map((g) => ({
        id: g.id,
        label: g.label,
        n: count(g.id),
      })),
      { id: "knives", label: "Cuchillos ★", n: count("knives") },
      { id: "other", label: "Otras", n: count("other") },
    ].filter((g) => g.n > 0)
  }, [weapons])

  const shownWeapon = weapons.find((w) => w.weapon === weapon)
  // Vacía si la API todavía no las manda (la web se despliega aparte).
  const collections = catalog.data?.collections ?? []
  const collectionName =
    collection === "torneos"
      ? "Stickers de torneos"
      : collection === "capsulas"
        ? "Stickers de cápsulas"
        : collections.find((c) => c.code === collection)?.name

  return (
    <div className="flex flex-col gap-4 p-3 sm:p-4">
      {/* Cabecera: qué es, cuánto tienes y cuchillos o skins */}
      <header className="relative overflow-hidden rounded-xl border bg-[radial-gradient(120%_140%_at_0%_0%,rgb(235_75_75/.16),transparent_55%),radial-gradient(110%_140%_at_100%_100%,rgb(136_71_255/.18),transparent_55%)] p-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="min-w-[min(100%,260px)] flex-1">
            <p className="font-mono text-[11px] font-semibold tracking-[2px] text-primary uppercase">
              Arsenal CS:GO
            </p>
            <h3 className="text-lg font-bold tracking-tight">
              {inventory
                ? "Tus cuchillos, guantes y skins"
                : "Cuchillos, guantes y skins"}
            </h3>
            <p className="text-xs text-muted-foreground">
              Lo que cambias acá se ve en los servidores de CS:GO desde la
              próxima ronda, sin reconectarte. En el juego:{" "}
              <span className="font-mono">!knife</span>,{" "}
              <span className="font-mono">!gloves</span> y{" "}
              <span className="font-mono">!ws</span>.
            </p>
          </div>
          {points && (
            <dl className="flex gap-2">
              <div className="rounded-lg border bg-background/60 px-3 py-1.5">
                <dt className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <CoinsIcon aria-hidden className="size-3" /> Puntos
                </dt>
                <dd className="font-mono text-sm font-semibold text-primary tabular-nums">
                  {num(points.points.balance)}
                </dd>
              </div>
            </dl>
          )}
          <nav
            aria-label="Cuchillos, guantes, skins o stickers"
            className="flex gap-0.5 rounded-lg bg-muted p-[3px] max-sm:w-full"
          >
            {TABS.map(({ kind: k, label, Icon }) => (
              <button
                key={k}
                type="button"
                aria-pressed={kind === k}
                // En el celular se reparten el ancho, sin ícono: entran todos (QA 2026-12-11).
                className={cn(
                  seg,
                  "max-sm:flex-1 max-sm:justify-center max-sm:px-1 max-sm:[&>svg]:hidden",
                  kind === k && segOn
                )}
                onClick={() => {
                  setKind(k)
                  setRarities(new Set())
                  setQ("")
                }}
              >
                <Icon aria-hidden className="size-3.5" />
                {label}
                {k !== "knife" && (
                  <span
                    className="text-[11px] max-sm:hidden"
                    style={{ color: GOLD }}
                  >
                    VIP
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Las ofertas (replanteo 193) */}
      {!inventory && (
        <CsgoDeals
          user={meId}
          card={(i) => (
            <Card
              key={i.id}
              item={i}
              vip={vip}
              on={wornIds.has(i.id) || i.placed_on.length > 0}
              onOpen={() => setOpen(i)}
            />
          )}
        />
      )}

      {/* Los presets (replanteo 188): en el inventario, que es donde está lo tuyo. */}
      {inventory && <CsgoPresets points={points} onVip={onVip} />}

      {/* Lo puesto */}
      {me && worn.length > 0 && (
        <section
          aria-label="Tu equipo en CS:GO"
          className="flex flex-col gap-2"
        >
          <h3 className="text-sm font-semibold">Tu equipo en CS:GO</h3>
          <ul className="flex snap-x gap-2 overflow-x-auto pb-1">
            {[...worn]
              .sort((a, b) => wornRank(a) - wornRank(b))
              .map((w) => {
                const color = rarityColor(w.rarity, w.kind === "knife")
                const [base, skin] = splitName(w.name)
                return (
                  <li key={w.slot} className="w-[200px] shrink-0 snap-start">
                    <button
                      type="button"
                      onClick={() => setEditing({ entry: w, worn: true })}
                      aria-label={`Ajustar ${w.name}`}
                      className="group relative flex w-full flex-col overflow-hidden rounded-lg border bg-card text-left transition hover:-translate-y-0.5"
                      style={{ boxShadow: `inset 0 -2px 0 ${color}` }}
                    >
                      <div className="relative h-[110px]" style={stage(color)}>
                        <GameImage
                          id={w.item_id}
                          weapon={w.weapon}
                          alt=""
                          eager
                          className="absolute inset-0 m-auto h-full w-full p-2 transition-transform duration-300 group-hover:scale-105"
                        />
                        {!w.usable && (
                          <span className="absolute top-1.5 left-1.5 rounded bg-background/80 px-1.5 py-0.5 text-[10px] font-semibold">
                            Sin VIP: no se ve
                          </span>
                        )}
                      </div>
                      <div className="px-2.5 py-2">
                        <p className="truncate text-[11px] text-muted-foreground">
                          {w.kind === "knife" ? "Cuchillo" : base}
                        </p>
                        <p className="truncate text-sm font-semibold">
                          {skin ?? base}
                        </p>
                        {w.kind !== "knife" && (
                          <p className="font-mono text-[10px] text-muted-foreground tabular-nums">
                            {wearName(w.wear)} · {w.wear.toFixed(3)} · semilla{" "}
                            {w.seed}
                          </p>
                        )}
                      </div>
                    </button>
                  </li>
                )
              })}
          </ul>
        </section>
      )}

      {/* Selector de armas (skins) */}
      {kind === "skin" && !inventory && (
        <section aria-label="Armas" className="flex flex-col gap-2">
          <nav
            aria-label="Tipo de arma"
            className="flex flex-wrap gap-0.5 rounded-lg bg-muted p-[3px]"
          >
            {groups.map((g) => (
              <button
                key={g.id}
                type="button"
                aria-pressed={group === g.id}
                className={cn(seg, group === g.id && segOn)}
                onClick={() => {
                  setGroup(g.id)
                  const first = weapons
                    .filter((w) => groupOf(w.weapon) === g.id)
                    .sort((a, b) => {
                      const order = WEAPON_GROUPS.find((x) => x.id === g.id)
                      return order
                        ? order.weapons.indexOf(a.weapon) -
                            order.weapons.indexOf(b.weapon)
                        : a.name.localeCompare(b.name)
                    })[0]
                  if (first) pickWeapon(first.weapon)
                }}
              >
                {g.label}
                <span className="font-mono text-[10px] font-medium text-muted-foreground tabular-nums">
                  {g.n}
                </span>
              </button>
            ))}
          </nav>
          <ul
            className={cn(
              "grid grid-cols-[repeat(auto-fill,minmax(118px,1fr))] gap-1.5 transition-opacity",
              term && "pointer-events-none opacity-40"
            )}
            aria-label="Elige un arma"
          >
            {groupWeapons.map((w) => {
              const on = w.weapon === weapon
              return (
                <li key={w.weapon}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => pickWeapon(w.weapon)}
                    className={cn(
                      "group flex w-full flex-col items-center gap-0.5 rounded-lg border bg-card px-2 pt-1.5 pb-2 transition hover:border-foreground/30",
                      on && "border-primary bg-primary/10"
                    )}
                  >
                    <img
                      src={weaponImage(w.weapon)}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-[44px] w-full object-contain brightness-[1.7] contrast-[1.1] transition group-hover:brightness-[2]"
                    />
                    <span className="w-full truncate text-center text-xs font-semibold">
                      {w.name}
                    </span>
                    <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                      {w.skins} skins
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {/* Tipo de guantes */}
      {kind === "glove" && !inventory && types.length > 0 && (
        <nav
          aria-label="Tipo de guantes"
          className="flex flex-wrap gap-0.5 self-start rounded-lg bg-muted p-[3px]"
        >
          {[{ def_index: null, name: "Todos", items: allGloves }, ...types].map(
            (t) => (
              <button
                key={t.def_index ?? "all"}
                type="button"
                aria-pressed={type === t.def_index}
                className={cn(seg, type === t.def_index && segOn)}
                onClick={() => setType(t.def_index)}
              >
                {t.name}
                <span className="font-mono text-[10px] font-medium text-muted-foreground tabular-nums">
                  {t.items}
                </span>
              </button>
            )
          )}
        </nav>
      )}

      {/* Torneo o cápsula de los stickers (replanteo 198) */}
      {kind === "sticker" && (
        <StickerCollections
          all={collections}
          value={collection}
          onValue={pickCollection}
          signed={signed}
          onSigned={setSigned}
        />
      )}

      {/* Búsqueda, filtros y orden */}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="h-8 pl-8"
              placeholder={
                kind === "knife"
                  ? "Buscar cuchillo..."
                  : kind === "glove"
                    ? "Buscar guantes (Vice, Pandora's Box, Fade...)"
                    : kind === "sticker"
                      ? "Buscar sticker, equipo o jugador (Crown, Holo, Katowice 2014, s1mple...)"
                      : "Buscar skin en todas las armas (Asiimov, Fade, Dragon Lore...)"
              }
              value={q}
              // El tope de la API: con más, da error.
              maxLength={40}
              onChange={(e) => {
                setQ(e.target.value)
              }}
              aria-label="Buscar"
            />
          </div>
          <Select value={sort} onValueChange={(v) => setSort(v as Sort)}>
            <SelectTrigger className="h-8 w-[215px]" aria-label="Orden">
              <ArrowDownWideNarrowIcon aria-hidden className="size-3.5" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(SORTS) as Sort[]).map((s) => (
                <SelectItem key={s} value={s}>
                  {SORTS[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {me && !inventory && (
            <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <Switch checked={mine} onCheckedChange={setMine} />
              Solo lo que tengo
            </label>
          )}
        </div>
        {/* Con un filtro puesto, los botones (y "Todas") siguen a la vista aunque la búsqueda nueva no lo tenga. */}
        {(rarityCounts.size > 1 || rarities.size > 0) && (
          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label="Rareza"
          >
            {RARITY_ORDER.filter((r) => rarityCounts.has(r) || rarities.has(r))
              .reverse()
              .map((r) => {
                const on = rarities.has(r)
                const meta = RARITY[r]!
                return (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleRarity(r)}
                    className={cn(
                      "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition",
                      on ? "text-foreground" : "text-muted-foreground"
                    )}
                    style={
                      on
                        ? {
                            borderColor: meta.color,
                            background: `${meta.color}22`,
                          }
                        : undefined
                    }
                  >
                    <span
                      aria-hidden
                      className="size-2 rounded-full"
                      style={{ background: meta.color }}
                    />
                    {(kind === "sticker" && STICKER_RARITY[r]) || meta.label}
                    <span className="font-mono text-[10px] tabular-nums opacity-70">
                      {rarityCounts.get(r) ?? 0}
                    </span>
                  </button>
                )
              })}
            {rarities.size > 0 && (
              <Button
                size="xs"
                variant="ghost"
                onClick={() => setRarities(new Set())}
              >
                <XIcon aria-hidden /> Todas
              </Button>
            )}
          </div>
        )}
        <p className="flex flex-wrap items-baseline gap-x-2 text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">
            {term
              ? kind === "sticker"
                ? `"${term}" en los stickers`
                : kind === "glove"
                  ? `"${term}" en los guantes`
                  : `"${term}" en todas las armas`
              : kind === "skin" && !inventory
                ? (shownWeapon?.name ?? "")
                : kind === "knife"
                  ? "Cuchillos"
                  : kind === "glove"
                    ? inventory
                      ? "Tus guantes"
                      : (types.find((t) => t.def_index === type)?.name ??
                        "Guantes")
                    : kind === "sticker"
                      ? (collectionName ??
                        (inventory ? "Tus stickers" : "Stickers"))
                      : "Tus skins"}
          </span>
          <span>{num(total)} artículos</span>
          <span className="ml-auto">
            {kind === "knife"
              ? "Con puntos; siendo VIP salen más baratos."
              : kind === "sticker"
                ? "Solo VIP, con puntos; hasta 4 en cada skin de arma."
                : "Solo VIP, con puntos; se ven mientras dure tu VIP."}
          </span>
        </p>
      </div>

      {/* Catálogo */}
      <div ref={gridTop} className="-mt-2 scroll-mt-20" aria-hidden />
      {catalog.isError ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          {errorMessage(catalog.error)}
        </p>
      ) : catalog.isPending ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-2.5">
          {Array.from({ length: 10 }, (_, i) => (
            <li
              key={i}
              className="h-[228px] animate-pulse rounded-xl border bg-card"
            />
          ))}
        </ul>
      ) : items.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          {inventory && !term && rarities.size === 0
            ? "Todavía no tienes nada de esto."
            : "Nada coincide con el filtro."}
        </p>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-2.5">
          {items.map((i) => (
            <Card
              key={i.id}
              item={i}
              vip={vip}
              on={wornIds.has(i.id) || i.placed_on.length > 0}
              onOpen={() => setOpen(i)}
            />
          ))}
        </ul>
      )}
      {total > PER && (
        <Pager
          className="self-center"
          page={page}
          pages={pages}
          busy={catalog.isFetching}
          onPage={goPage}
        />
      )}

      <Detail
        key={open?.id ?? ""}
        item={open}
        vip={vip}
        me={!!me}
        inventory={inventory}
        on={!!open && wornIds.has(open.id)}
        balance={balance}
        hasPoints={!!points}
        busy={buy.isPending || setLoadout.isPending}
        onClose={() => setOpen(null)}
        onBuy={doBuy}
        trying={!!open && trying === open.id}
        placedOn={(open?.placed_on ?? []).map(
          (id) => skinName(id) ?? "una de tus skins"
        )}
        stickerTargets={stickerTargets}
        targetsLoading={mySkinsQ.isPending && !!open?.owned}
        onPlace={(it, target) => placeSticker(it.id, target)}
        onAdjust={adjust}
        onTry={
          onTry &&
          ((it) => {
            onTry(trying === it.id ? null : it)
            setOpen(null)
            window.scrollTo({ top: 0, behavior: "smooth" })
          })
        }
        onPut={(it) => put(slotOf(it), it.id, undefined, () => setOpen(null))}
        onVip={onVip}
        knifeNotice={knifeNotice}
        onKnife={(name) => {
          setOpen(null)
          setKind("knife")
          setQ(name)
          setRarities(new Set())
          setMine(false)
        }}
        onWearKnife={(k) => put("knife", k.id)}
        onSkins={(w) => {
          setOpen(null)
          setKind("skin")
          pickWeapon(w)
        }}
      />
      <WornEditor
        entry={editing?.entry ?? null}
        worn={editing?.worn ?? true}
        addSticker={editing?.addSticker}
        busy={
          setLoadout.isPending || setMods.isPending || setStickers.isPending
        }
        onClose={() => setEditing(null)}
        onSave={saveAll}
        onRemove={(e) => put(e.slot, null, undefined, () => setEditing(null))}
      />
    </div>
  )
}

/** Lo puesto, en orden: el cuchillo, los guantes y las armas. */
const wornRank = (w: LoadoutEntry) =>
  w.slot === "knife" ? 0 : w.slot === "gloves" ? 1 : 2

type KnifeNotice = { state: "missing" } | { state: "unworn"; knife: GameItem }

function Card({
  item: i,
  vip,
  on,
  onOpen,
}: {
  item: GameItem
  vip: boolean
  on: boolean
  onOpen: () => void
}) {
  const c = cost(i, vip)
  const sticker = i.kind === "sticker"
  const knife = !sticker && (i.kind === "knife" || isKnifeClass(i.weapon))
  const color = rarityColor(i.rarity, knife)
  const r = i.rarity ? RARITY[i.rarity] : undefined
  const label = (sticker && i.rarity && STICKER_RARITY[i.rarity]) || r?.label
  const [base, skin] = splitName(i.name)
  return (
    <li className="min-w-0">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Ver ${i.name}`}
        className="group relative flex h-full w-full flex-col overflow-hidden rounded-xl border bg-card text-left transition duration-200 hover:-translate-y-1 focus-visible:-translate-y-1"
        style={
          {
            "--glow": `${color}66`,
          } as CSSProperties
        }
      >
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-xl opacity-0 shadow-[0_14px_40px_-14px_var(--glow),inset_0_0_0_1px_var(--glow)] transition-opacity duration-200 group-hover:opacity-100"
        />
        <div className="relative h-[140px]" style={stage(color)}>
          <GameImage
            id={i.id}
            weapon={sticker ? null : i.weapon}
            alt=""
            className={cn(
              "absolute inset-0 m-auto h-full w-full drop-shadow-[0_8px_10px_rgb(0_0_0/.45)] transition-transform duration-300 group-hover:scale-[1.07] group-hover:-rotate-2",
              sticker ? "p-5" : "p-3"
            )}
          />
          <span className="absolute top-2 left-2 flex gap-1">
            {(label || knife) && (
              <span
                className="rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wide uppercase"
                style={{ background: `${color}2e`, color }}
              >
                {label ?? "★ Cuchillo"}
              </span>
            )}
            {i.vip_only && (
              <span
                className="rounded px-1.5 py-0.5 text-[10px] font-bold"
                style={{ background: `${GOLD}24`, color: GOLD }}
              >
                VIP
              </span>
            )}
          </span>
          {(on || i.owned) && (
            <span
              className={cn(
                "absolute top-2 right-2 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold",
                on
                  ? "bg-primary text-primary-foreground"
                  : "bg-background/85 text-foreground"
              )}
            >
              {on && <CheckIcon aria-hidden className="size-3" />}
              {on ? "Puesto" : "Lo tienes"}
            </span>
          )}
          {i.deal && !i.owned && (
            <span className="absolute bottom-2 left-2">
              <DealBadge pct={i.deal.pct} />
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-1 border-t border-white/5 px-3 pt-2 pb-2.5">
          <p className="truncate text-[11px] text-muted-foreground">
            {sticker
              ? (skin ?? "Sticker")
              : (knife && i.kind === "skin") || i.kind === "glove"
                ? `★ ${base}`
                : skin
                  ? base
                  : "Cuchillo"}
          </p>
          <p
            className="truncate text-sm leading-tight font-semibold"
            title={i.name}
          >
            {sticker ? base : (skin ?? base)}
          </p>
          <div className="mt-auto flex items-center justify-between gap-2 pt-1">
            {i.owned ? (
              <span className="text-xs text-muted-foreground">
                {i.usable
                  ? on
                    ? sticker
                      ? "En un arma"
                      : "En uso"
                    : "Listo para poner"
                  : "Se ve siendo VIP"}
              </span>
            ) : (
              <span className="font-mono text-[13px] font-semibold tabular-nums">
                {c.before != null && (
                  <s className="mr-1 text-[11px] font-normal text-muted-foreground">
                    {num(c.before)}
                  </s>
                )}
                {num(c.amount)}{" "}
                <span className="text-[10px] font-medium opacity-80">pts</span>
              </span>
            )}
            <span
              aria-hidden
              className="h-1 w-8 rounded-full"
              style={{ background: color }}
            />
          </div>
        </div>
      </button>
    </li>
  )
}

/** "Colección" y, con un torneo, equipos o autógrafos (replanteo 198). */
function StickerCollections({
  all,
  value,
  onValue,
  signed,
  onSigned,
}: {
  all: GameItemCollection[]
  value: string
  onValue: (code: string) => void
  signed: boolean | undefined
  onSigned: (signed: boolean | undefined) => void
}) {
  const sum = (l: GameItemCollection[]) => l.reduce((n, c) => n + c.items, 0)
  const tournaments = all.filter((c) => c.group === "tournament")
  const capsules = all.filter((c) => c.group === "capsule")
  const others = all.filter((c) => c.group === "other")
  // La elegida sigue en la lista aunque la búsqueda nueva no tenga nada de ella.
  const known = ["", "torneos", "capsulas", ...all.map((c) => c.code)].includes(
    value
  )
  const chosen =
    value === "torneos"
      ? tournaments
      : tournaments.filter((c) => c.code === value)
  const signedCount = chosen.reduce((n, c) => n + c.signed, 0)
  const row = (code: string, name: string, n: number) => (
    <SelectItem key={code} value={code}>
      {name}
      <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
        {num(n)}
      </span>
    </SelectItem>
  )
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={value || "all"}
        onValueChange={(v) => onValue(v === "all" ? "" : v)}
      >
        <SelectTrigger className="h-8 w-[290px]" aria-label="Colección">
          <StickerIcon aria-hidden className="size-3.5" />
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {row("all", "Todas las colecciones", sum(all))}
          {!known && row(value, "Sin resultados en esta colección", 0)}
          {tournaments.length > 0 && (
            <SelectGroup>
              <SelectLabel>Majors y torneos</SelectLabel>
              {row("torneos", "Todos los torneos", sum(tournaments))}
              {tournaments.map((c) => row(c.code, c.name, c.items))}
            </SelectGroup>
          )}
          {capsules.length > 0 && (
            <SelectGroup>
              <SelectLabel>Cápsulas</SelectLabel>
              {row("capsulas", "Todas las cápsulas", sum(capsules))}
              {capsules.map((c) => row(c.code, c.name, c.items))}
            </SelectGroup>
          )}
          {others.length > 0 && (
            <SelectGroup>
              <SelectLabel>Otros</SelectLabel>
              {others.map((c) => row(c.code, c.name, c.items))}
            </SelectGroup>
          )}
        </SelectContent>
      </Select>
      {(signedCount > 0 || signed !== undefined) && (
        <div
          role="group"
          aria-label="Tipo de sticker"
          className="flex flex-wrap gap-0.5 rounded-lg bg-muted p-[3px]"
        >
          {(
            [
              [undefined, "Todos", sum(chosen)],
              [false, "Equipos", sum(chosen) - signedCount],
              [true, "Autógrafos", signedCount],
            ] as const
          ).map(([v, label, n]) => (
            <button
              key={label}
              type="button"
              aria-pressed={signed === v}
              className={cn(seg, signed === v && segOn)}
              onClick={() => onSigned(v)}
            >
              {label}
              <span className="font-mono text-[10px] font-medium text-muted-foreground tabular-nums">
                {num(n)}
              </span>
            </button>
          ))}
        </div>
      )}
      {value && (
        <Button size="xs" variant="ghost" onClick={() => onValue("")}>
          <XIcon aria-hidden /> Quitar
        </Button>
      )}
    </div>
  )
}

function DealBadge({ pct }: { pct: number }) {
  return (
    <span className="rounded bg-primary px-1.5 py-0.5 font-mono text-[11px] font-bold text-primary-foreground tabular-nums">
      −{pct}%
    </span>
  )
}

function Detail({
  item: i,
  vip,
  me,
  inventory,
  on,
  balance,
  hasPoints,
  busy,
  onClose,
  onBuy,
  onPut,
  onVip,
  onSkins,
  trying,
  knifeNotice,
  onKnife,
  onWearKnife,
  onTry,
  placedOn,
  stickerTargets,
  targetsLoading,
  onPlace,
  onAdjust,
}: {
  item: GameItem | null
  vip: boolean
  me: boolean
  inventory: boolean
  on: boolean
  balance: number
  hasPoints: boolean
  busy: boolean
  onClose: () => void
  onBuy: (i: GameItem) => void
  onPut: (i: GameItem) => void
  onVip: () => void
  onSkins: (weapon: string) => void
  /** Una skin de un cuchillo que no tienes o no llevas puesto. */
  knifeNotice: KnifeNotice | null
  onKnife: (name: string) => void
  onWearKnife: (k: GameItem) => void
  trying: boolean
  onTry?: (i: GameItem) => void
  /** Un sticker tuyo: los nombres de las skins donde está. */
  placedOn: string[]
  stickerTargets: { entry: LoadoutEntry; worn: boolean }[]
  targetsLoading: boolean
  onPlace: (i: GameItem, target: { entry: LoadoutEntry; worn: boolean }) => void
  onAdjust: (i: GameItem) => void
}) {
  const [target, setTarget] = useState("")
  if (!i) return null
  const c = cost(i, vip)
  const glove = i.kind === "glove"
  const sticker = i.kind === "sticker"
  const knife = !sticker && (i.kind === "knife" || isKnifeClass(i.weapon))
  const color = rarityColor(i.rarity, knife)
  const r = i.rarity ? RARITY[i.rarity] : undefined
  const label = (sticker && i.rarity && STICKER_RARITY[i.rarity]) || r?.label
  const [base, skin] = splitName(i.name)
  const short = hasPoints && balance < c.amount
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-[560px]">
        <div
          className="relative flex h-[280px] items-center justify-center"
          style={stage(color)}
        >
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-px"
            style={{
              background: `linear-gradient(90deg, transparent, ${color}, transparent)`,
            }}
          />
          <GameImage
            id={i.id}
            weapon={sticker ? null : i.weapon}
            alt={i.name}
            eager
            className={cn(
              "h-full w-full drop-shadow-[0_18px_22px_rgb(0_0_0/.55)]",
              sticker ? "p-10" : "p-6"
            )}
          />
        </div>
        <div className="flex flex-col gap-3 p-5">
          <div>
            <p className="flex flex-wrap items-center gap-1.5 text-xs">
              <span
                className="rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wide uppercase"
                style={{ background: `${color}2e`, color }}
              >
                {label ?? "★ Cuchillo"}
              </span>
              {i.vip_only && (
                <span
                  className="rounded px-1.5 py-0.5 text-[10px] font-bold"
                  style={{ background: `${GOLD}24`, color: GOLD }}
                >
                  VIP
                </span>
              )}
              <span className="text-muted-foreground">
                {sticker
                  ? (skin ?? "Sticker")
                  : knife || glove
                    ? `★ ${base}`
                    : base}
              </span>
            </p>
            <DialogTitle className="mt-1 text-xl font-bold tracking-tight">
              {sticker ? base : (skin ?? base)}
            </DialogTitle>
            <DialogDescription className="mt-1 text-xs">
              {sticker
                ? placedOn.length
                  ? `Lo tienes en ${placedOn.join(", ")}. Se compra una vez y lo pones en todas tus skins de armas que quieras; para quitarlo, «Ajustar» esa skin.`
                  : "Se compra una vez y lo pones en todas tus skins de armas que quieras (no en los cuchillos), hasta 4 por skin. Cada skin guarda los suyos, aunque no la tengas puesta."
                : i.kind === "knife"
                  ? "Reemplaza el cuchillo de siempre en los servidores de CS:GO. Le puedes poner una de sus skins."
                  : glove
                    ? "Reemplazan los guantes de siempre en los servidores de CS:GO, en los dos equipos. Con ellos puestos, eliges el desgaste y el dibujo (semilla) en «Ajustar»."
                    : `Va en tu ${base}${knife ? "" : " en los servidores de CS:GO"}. Eliges el desgaste y el dibujo (semilla) en "Tu equipo"; el nombre, el StatTrak y los stickers, en «Ajustar».`}
            </DialogDescription>
          </div>

          {!i.owned && (
            <dl className="grid grid-cols-2 gap-2 rounded-lg border bg-muted/40 p-3 text-xs">
              <div>
                <dt className="flex items-center gap-1.5 text-muted-foreground">
                  Precio {i.deal && <DealBadge pct={i.deal.pct} />}
                </dt>
                <dd className="font-mono text-base font-semibold tabular-nums">
                  {c.before != null && (
                    <s className="mr-1 text-xs font-normal text-muted-foreground">
                      {num(c.before)}
                    </s>
                  )}
                  {num(c.amount)} puntos
                </dd>
                {i.deal && (
                  <dd className="text-muted-foreground">
                    Oferta hasta el{" "}
                    {new Date(i.deal.ends_at).toLocaleString("es", {
                      day: "numeric",
                      month: "long",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </dd>
                )}
              </div>
              {/* Sin VIP, una skin o un sticker no se puede comprar: "Te quedan" haría pensar que sí. */}
              {hasPoints && !(i.vip_only && !vip) && (
                <div>
                  <dt className="text-muted-foreground">Te quedan</dt>
                  <dd
                    className={cn(
                      "font-mono text-base font-semibold tabular-nums",
                      short && "text-destructive"
                    )}
                  >
                    {short
                      ? `Te faltan ${num(c.amount - balance)}`
                      : num(balance - c.amount)}
                  </dd>
                </div>
              )}
            </dl>
          )}

          {knifeNotice && (
            <div
              role="status"
              className="flex flex-wrap items-center gap-2 rounded-lg border p-3 text-xs"
              style={{ borderColor: `${GOLD}66`, background: `${GOLD}14` }}
            >
              <p className="min-w-0 flex-1 basis-60">
                {knifeNotice.state === "missing" ? (
                  <>
                    <strong>No tienes el cuchillo {base}.</strong> Esta skin
                    solo se ve con ese cuchillo, que se compra aparte.
                  </>
                ) : (
                  <>
                    <strong>No llevas puesto el cuchillo {base}.</strong> Esta
                    skin solo se ve con ese cuchillo.
                  </>
                )}
              </p>
              {knifeNotice.state === "unworn" ? (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => onWearKnife(knifeNotice.knife)}
                >
                  Ponerme el cuchillo
                </Button>
              ) : (
                !inventory && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onKnife(base)}
                  >
                    Ver el cuchillo
                  </Button>
                )
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2">
            {i.kind === "knife" && !inventory && (
              <Button
                variant="ghost"
                className="mr-auto"
                onClick={() => onSkins(i.weapon)}
              >
                <SparklesIcon aria-hidden /> Ver sus skins
              </Button>
            )}
            {sticker && i.owned && i.usable && (
              <div className="mr-auto flex flex-wrap items-center gap-1.5">
                {stickerTargets.length === 0 ? (
                  <span className="text-xs text-muted-foreground">
                    {targetsLoading
                      ? "Buscando tus skins..."
                      : "Compra una skin de arma para ponerle stickers."}
                  </span>
                ) : (
                  <>
                    <Select value={target} onValueChange={setTarget}>
                      <SelectTrigger
                        className="h-8 w-[230px]"
                        aria-label="En qué skin ponerlo"
                      >
                        <SelectValue placeholder="Elige una de tus skins" />
                      </SelectTrigger>
                      <SelectContent>
                        {stickerTargets.map((t) => (
                          <SelectItem
                            key={t.entry.item_id}
                            value={t.entry.item_id}
                          >
                            {t.entry.name}
                            {t.worn ? " (puesta)" : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      size="sm"
                      disabled={!target}
                      onClick={() => {
                        const t = stickerTargets.find(
                          (x) => x.entry.item_id === target
                        )
                        if (t) onPlace(i, t)
                      }}
                    >
                      Ponerlo
                    </Button>
                  </>
                )}
              </div>
            )}
            {/* De unos guantes solo se ajustan el desgaste y la semilla, con ellos puestos. */}
            {!sticker && i.owned && i.usable && (!glove || on) && (
              <Button variant="outline" onClick={() => onAdjust(i)}>
                <SparklesIcon aria-hidden /> Ajustar
              </Button>
            )}
            {onTry && !sticker && (
              <Button
                variant="outline"
                className={i.kind === "knife" && !inventory ? "" : "mr-auto"}
                onClick={() => onTry(i)}
              >
                <EyeIcon aria-hidden />
                {trying ? "Dejar de probar" : "Probar en la vista previa"}
              </Button>
            )}
            {i.owned && sticker ? null : i.owned ? (
              on ? (
                <Button variant="secondary" disabled>
                  <CheckIcon aria-hidden />{" "}
                  {glove ? "Los tienes puestos" : "Lo tienes puesto"}
                </Button>
              ) : !i.usable ? (
                <Button variant="outline" onClick={onVip}>
                  <LockIcon aria-hidden /> Hazte VIP para{" "}
                  {glove ? "usarlos" : "usarla"}
                </Button>
              ) : (
                <Button disabled={busy} onClick={() => onPut(i)}>
                  {glove ? "Ponérmelos" : "Ponérmelo"}
                </Button>
              )
            ) : inventory ? null : i.vip_only && !vip ? (
              <Button variant="outline" onClick={onVip}>
                <LockIcon aria-hidden /> Hazte VIP
              </Button>
            ) : (
              <Button
                disabled={!me || short || busy}
                title={
                  !me ? "Inicia sesión" : short ? "No te alcanza" : undefined
                }
                onClick={() => onBuy(i)}
              >
                Comprar por {num(c.amount)} puntos
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

/** Anterior / Página N de M / Siguiente (la API pagina; Daniel, 2026-12-13). */
/** Marcas del desgaste, como en el juego. */
const WEAR_STOPS = [0, 0.07, 0.15, 0.38, 0.45, 1]

function WornEditor({
  entry,
  worn,
  addSticker,
  busy,
  onClose,
  onSave,
  onRemove,
}: {
  entry: LoadoutEntry | null
  /** false: una skin tuya que no tienes puesta. */
  worn: boolean
  /** Un sticker para poner (recién comprado o elegido en su ficha): va en el primer lugar libre. */
  addSticker?: string
  busy: boolean
  onClose: () => void
  onSave: (e: LoadoutEntry, c: EditorChanges) => void
  onRemove: (e: LoadoutEntry) => void
}) {
  return (
    <Dialog open={!!entry} onOpenChange={(o) => !o && onClose()}>
      {entry && (
        <WornEditorBody
          key={entry.slot + entry.item_id + (addSticker ?? "")}
          entry={entry}
          worn={worn}
          addSticker={addSticker}
          busy={busy}
          onSave={onSave}
          onRemove={onRemove}
        />
      )}
    </Dialog>
  )
}

// Lo que no puede llevar un nombre (igual que la base): comillas, barras, < >, % y ;.
const BAD_NAME = /["\\<>%;]/

function WornEditorBody({
  entry,
  worn,
  addSticker,
  busy,
  onSave,
  onRemove,
}: {
  entry: LoadoutEntry
  worn: boolean
  addSticker?: string
  busy: boolean
  onSave: (e: LoadoutEntry, c: EditorChanges) => void
  onRemove: (e: LoadoutEntry) => void
}) {
  const me = useMe().data
  // El desgaste y la semilla son de lo puesto en cada arma: con una skin que no tienes puesta no se eligen.
  const glove = entry.kind === "glove"
  const isSkin = entry.kind !== "knife" && worn
  const [wearMin, wearMax] = wearRange(entry.kind)
  const canStick = takesStickers(entry)
  const [wear, setWear] = useState(entry.wear)
  const [seed, setSeed] = useState(String(entry.seed))
  const [name, setName] = useState(entry.name_tag ?? "")
  const [stattrak, setStattrak] = useState(entry.stattrak)
  const initial = [0, 1, 2, 3].map(
    (p) => entry.stickers.find((s) => s.pos === p)?.id ?? null
  )
  const [slots, setSlots] = useState<(string | null)[]>(() => {
    const s = [...initial]
    if (addSticker && !s.includes(addSticker)) {
      const free = s.indexOf(null)
      s[free === -1 ? 3 : free] = addSticker
    }
    return s
  })
  const stops = WEAR_STOPS.map((x) => Math.min(wearMax, Math.max(wearMin, x)))
  const [picking, setPicking] = useState<number | null>(null)
  const [find, setFind] = useState("")
  // Tus stickers se buscan y se paginan en la API (Daniel, 2026-12-13): con cientos, no se bajan todas las imágenes.
  const findTerm = useDeferredValue(find.trim())
  const [pickPage, setPickPage] = useState(1)
  const [pickKey, setPickKey] = useState(findTerm)
  if (pickKey !== findTerm) {
    setPickKey(findTerm)
    setPickPage(1)
  }
  const mineQ = useQuery({
    ...csgoCatalogOptions(me?.id ?? null, {
      kind: "sticker",
      owned: true,
      q: findTerm,
      sort: "name",
      page: pickPage,
      per: PER_PICK,
    }),
    enabled: canStick && !!me && picking !== null,
  })
  const owned = mineQ.data?.items ?? []
  const pickPages = Math.ceil((mineQ.data?.total ?? 0) / PER_PICK)
  // Los nombres de lo elegido en otra página siguen a mano.
  const [picked, setPicked] = useState(() => new Map<string, string>())
  const names = new Map<string, string>([
    ...entry.stickers.map((s) => [s.id, s.name] as const),
    ...picked,
    ...owned.map((s) => [s.id, s.name] as const),
  ])

  const s = Number(seed)
  const seedOk = seed !== "" && Number.isInteger(s) && s >= 0 && s <= 1000
  const tag = name.trim()
  const nameOk = tag.length <= 20 && !BAD_NAME.test(tag)
  const wearChanged = isSkin && (wear !== entry.wear || s !== entry.seed)
  const modsChanged =
    tag !== (entry.name_tag ?? "") || stattrak !== entry.stattrak
  const stickersChanged = canStick && slots.join("|") !== initial.join("|")
  const changed = wearChanged || modsChanged || stickersChanged
  const color = rarityColor(entry.rarity, entry.kind === "knife")
  const [base, skin] = splitName(entry.name)

  const put = (id: string | null) => {
    const o = owned.find((x) => x.id === id)
    if (o) setPicked((m) => new Map(m).set(o.id, o.name))
    if (picking === null) return
    // Un sticker comprado se puede repetir en la misma skin y en otras (Daniel, 2026-12-13).
    setSlots((cur) => cur.map((x, k) => (k === picking ? id : x)))
    setPicking(null)
    setFind("")
  }

  return (
    <DialogContent
      className="max-h-[92vh] gap-0 overflow-hidden overflow-y-auto p-0 sm:max-w-[560px]"
      // En los guantes lo primero enfocable es una "i", y al enfocarla se abre sola su explicación.
      onOpenAutoFocus={(e) => {
        if (!glove) return
        e.preventDefault()
        ;(e.currentTarget as HTMLElement | null)?.focus()
      }}
    >
      <div
        className="relative flex h-[220px] items-center justify-center"
        style={stage(color)}
      >
        <GameImage
          id={entry.item_id}
          weapon={entry.weapon}
          alt={entry.name}
          eager
          className="h-full w-full p-6 drop-shadow-[0_18px_22px_rgb(0_0_0/.55)]"
        />
        {/* Vista previa aproximada: cuanto más desgaste, más apagada (el juego lo dibuja de verdad). */}
        {isSkin && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              backdropFilter: `saturate(${1 - wear * 0.55}) brightness(${1 - wear * 0.25})`,
            }}
          />
        )}
        <div className="absolute top-2.5 left-2.5 flex flex-col items-start gap-1">
          {stattrak && (
            <span className="rounded bg-[#cf6a32] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
              StatTrak™ {num(entry.kills)}
            </span>
          )}
          {tag && nameOk && (
            <span className="rounded bg-background/80 px-1.5 py-0.5 text-xs font-semibold">
              “{tag}”
            </span>
          )}
        </div>
        {canStick && slots.some(Boolean) && (
          <ul
            aria-label="Stickers en la skin"
            className="absolute right-2.5 bottom-2.5 flex gap-1"
          >
            {slots.map(
              (id, p) =>
                id && (
                  <li
                    key={p}
                    className="size-11 rounded-md bg-background/55 p-0.5 backdrop-blur-sm"
                  >
                    <GameImage
                      id={id}
                      weapon={null}
                      alt={names.get(id) ?? ""}
                      eager
                      className="h-full w-full"
                    />
                  </li>
                )
            )}
          </ul>
        )}
      </div>
      <div className="flex flex-col gap-4 p-5">
        <div>
          <p className="text-xs text-muted-foreground">
            {entry.kind === "knife" ? "Cuchillo" : base}
          </p>
          <DialogTitle className="text-xl font-bold tracking-tight">
            {skin ?? base}
          </DialogTitle>
          <DialogDescription className="mt-1 text-xs">
            {!entry.usable
              ? glove
                ? "Están puestos pero hoy no se ven: hace falta ser VIP."
                : "Está puesto pero hoy no se ve: hace falta ser VIP."
              : worn
                ? "Lo que cambies se ve en el servidor desde la próxima ronda, sin reconectarte."
                : "No la tienes puesta: lo que cambies queda guardado en esta skin y se ve cuando te la pongas. El desgaste y la semilla se eligen con la skin puesta."}
          </DialogDescription>
        </div>

        {/* Nombre y StatTrak (replanteo 182) */}
        {!glove && (
          <div className="grid gap-3 rounded-lg border bg-muted/30 p-3 sm:grid-cols-[1fr_auto]">
            <label className="flex flex-col gap-1 text-xs font-medium">
              <span className="flex items-baseline justify-between">
                <span className="flex items-center gap-1.5">
                  Nombre
                  <InfoTip>Nombre personalizado que se muestra en esta skin dentro del servidor. Hasta 20 caracteres; no admite comillas, barras, signos menor o mayor, porcentaje ni punto y coma.</InfoTip>
                </span>
                <span
                  className={cn(
                    "font-mono text-[10px] tabular-nums",
                    tag.length > 20
                      ? "text-destructive"
                      : "text-muted-foreground"
                  )}
                >
                  {tag.length}/20
                </span>
              </span>
              <Input
                className="h-8"
                placeholder="Sin nombre"
                maxLength={20}
                value={name}
                disabled={!entry.usable}
                aria-invalid={!nameOk}
                onChange={(e) => setName(e.target.value)}
              />
              {!nameOk && (
                <span className="text-[11px] font-normal text-destructive">
                  Hasta 20 caracteres, sin comillas, barras, &lt; &gt;, % ni ;.
                </span>
              )}
            </label>
            <label className="flex items-center gap-2.5 self-end text-xs font-medium sm:pb-1.5">
              <Switch
                checked={stattrak}
                disabled={!entry.usable}
                onCheckedChange={setStattrak}
                aria-label="StatTrak"
              />
              <span>
                <span className="flex items-center gap-1.5">
                  StatTrak™
                  <InfoTip>Activa o desactiva el contador de bajas de esta arma. Si lo apagas, el contador se conserva.</InfoTip>
                </span>
                <span className="block font-mono text-[10px] font-normal text-muted-foreground tabular-nums">
                  {num(entry.kills)} kills
                </span>
              </span>
            </label>
            <p className="text-[11px] text-muted-foreground sm:col-span-2">
              El StatTrak cuenta tus kills con esta arma en los servidores de
              CS:GO. Si lo apagas, el contador se guarda.
            </p>
          </div>
        )}

        {isSkin && (
          <>
            <div className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between text-xs">
                <span className="flex items-center gap-1 font-medium">
                  Desgaste
                  <InfoTip>
                    Cuánto se ve gastada la pintura: más a la izquierda, más
                    nueva.
                    {glove &&
                      " En los guantes va de 0.06 a 0.80, como en el juego."}
                  </InfoTip>
                </span>
                <span className="font-mono tabular-nums">
                  <span className="font-semibold">{wearName(wear)}</span> ·{" "}
                  {wear.toFixed(3)}
                </span>
              </div>
              <Slider
                aria-label="Desgaste"
                min={wearMin}
                max={wearMax}
                step={0.001}
                value={[wear]}
                onValueChange={(v) => setWear(v[0] ?? wearMin)}
              />
              <div className="flex text-[10px] text-muted-foreground">
                {stops.slice(0, -1).map((a, k) => (
                  <button
                    key={a}
                    type="button"
                    className="truncate text-left hover:text-foreground"
                    style={{
                      width: `${((stops[k + 1]! - a) / (wearMax - wearMin)) * 100}%`,
                    }}
                    onClick={() => setWear(a === 0 ? 0.0001 : a)}
                    title={wearName(a)}
                  >
                    {/* En los guantes, "recién fabricado" es solo 0.06: sin lugar para el texto. */}
                    {(stops[k + 1]! - a) / (wearMax - wearMin) > 0.03 &&
                      ["RF", "CN", "AD", "BD", "Deplorable"][k]}
                  </button>
                ))}
              </div>
            </div>
            <label className="flex items-center justify-between gap-3 text-xs font-medium">
              <span className="flex items-center gap-1">
                Semilla (el dibujo, de 0 a 1000)
                <InfoTip>
                  Mueve el dibujo: con otro número, la misma pintura queda
                  ubicada distinto. En algunas casi no se nota.
                </InfoTip>
              </span>
              <Input
                className="h-8 w-24 font-mono"
                type="number"
                min={0}
                max={1000}
                step={1}
                value={seed}
                onChange={(e) => setSeed(e.target.value)}
              />
            </label>
          </>
        )}

        {/* Stickers (replanteo 182): 4 lugares, de izquierda a derecha como en el juego */}
        {canStick && (
          <section aria-label="Stickers" className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between text-xs">
              <span className="flex items-center gap-1.5 font-medium">
                Stickers
                <InfoTip>Puedes colocar hasta cuatro stickers en esta skin. El orden de los espacios se corresponde con su posición de izquierda a derecha en el juego.</InfoTip>
              </span>
              <span className="text-muted-foreground">
                Hasta 4 · un sticker comprado va en todas tus skins
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {slots.map((id, p) => (
                <div key={p} className="relative">
                  <button
                    type="button"
                    aria-label={
                      id
                        ? `Lugar ${p + 1}: ${names.get(id) ?? id}. Cambiar`
                        : `Lugar ${p + 1}: vacío. Poner un sticker`
                    }
                    aria-pressed={picking === p}
                    disabled={!entry.usable}
                    onClick={() => setPicking(picking === p ? null : p)}
                    className={cn(
                      "flex aspect-[4/3] w-full items-center justify-center rounded-lg border border-dashed bg-card transition hover:border-foreground/40",
                      id && "border-solid",
                      picking === p && "border-primary bg-primary/10"
                    )}
                  >
                    {id ? (
                      <GameImage
                        id={id}
                        weapon={null}
                        alt=""
                        eager
                        className="h-full w-full p-1"
                      />
                    ) : (
                      <StickerIcon
                        aria-hidden
                        className="size-5 text-muted-foreground"
                      />
                    )}
                  </button>
                  {id && (
                    <button
                      type="button"
                      aria-label={`Sacar el sticker del lugar ${p + 1}`}
                      onClick={() =>
                        setSlots((cur) =>
                          cur.map((x, k) => (k === p ? null : x))
                        )
                      }
                      className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full border bg-background text-muted-foreground hover:text-foreground"
                    >
                      <XIcon className="size-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {picking !== null && (
              <div className="flex flex-col gap-2 rounded-lg border bg-muted/30 p-2.5">
                {owned.length === 0 && !findTerm ? (
                  <p className="p-2 text-center text-xs text-muted-foreground">
                    {mineQ.isPending
                      ? "Cargando tus stickers..."
                      : "Todavía no tienes stickers: cómpralos en la pestaña Stickers (siendo VIP, con puntos)."}
                  </p>
                ) : (
                  <>
                    <Input
                      className="h-8"
                      placeholder="Buscar en tus stickers..."
                      aria-label="Buscar en tus stickers"
                      value={find}
                      onChange={(e) => setFind(e.target.value)}
                    />
                    <ul
                      aria-label="Tus stickers"
                      className="grid max-h-[220px] grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-1.5 overflow-y-auto"
                    >
                      {owned.length === 0 && (
                        <li className="col-span-full p-2 text-center text-xs text-muted-foreground">
                          {mineQ.isFetching
                            ? "Buscando..."
                            : "Ninguno de tus stickers coincide."}
                        </li>
                      )}
                      {owned.map((o) => {
                        const here = slots.includes(o.id)
                        const others = o.placed_on.filter(
                          (x) => x !== entry.item_id
                        ).length
                        return (
                          <li key={o.id}>
                            <button
                              type="button"
                              onClick={() => put(o.id)}
                              title={o.name}
                              className={cn(
                                "flex w-full flex-col items-center gap-0.5 rounded-md border bg-card p-1 text-[10px] transition hover:border-foreground/40",
                                here && "border-primary"
                              )}
                              style={{
                                boxShadow: `inset 0 -2px 0 ${rarityColor(o.rarity)}`,
                              }}
                            >
                              <GameImage
                                id={o.id}
                                weapon={null}
                                alt=""
                                className="h-12 w-full"
                              />
                              <span className="w-full truncate text-center font-medium">
                                {splitName(o.name)[0]}
                              </span>
                              <span className="text-muted-foreground">
                                {here
                                  ? "En esta skin"
                                  : others
                                    ? `En ${others} skin${others === 1 ? "" : "s"} más`
                                    : "Sin usar"}
                              </span>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                    {pickPages > 1 && (
                      <Pager
                        className="self-center"
                        page={pickPage}
                        pages={pickPages}
                        busy={mineQ.isFetching}
                        onPage={setPickPage}
                      />
                    )}
                  </>
                )}
              </div>
            )}
          </section>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          {worn && (
            <Button
              variant="ghost"
              className="mr-auto"
              disabled={busy}
              onClick={() => onRemove(entry)}
            >
              <XIcon aria-hidden />{" "}
              {glove ? "Volver a los de siempre" : "Volver al de siempre"}
            </Button>
          )}
          <Button
            disabled={!seedOk || !nameOk || !changed || busy || !entry.usable}
            onClick={() =>
              onSave(entry, {
                ...(wearChanged ? { wear, seed: s } : {}),
                ...(modsChanged
                  ? { mods: { name: tag || null, stattrak } }
                  : {}),
                ...(stickersChanged ? { stickers: slots } : {}),
              })
            }
          >
            Guardar
          </Button>
        </div>
      </div>
    </DialogContent>
  )
}

/**
 * La vista previa de la página en la pestaña CS:GO: lo que pruebas (o tu cuchillo) en grande y tu equipo, con lo
 * que pruebas en su lugar. Un cuchillo se ve con la skin que tienes puesta para él.
 */
export function CsgoPreview({
  trying,
  onClear,
}: {
  trying: GameItem | null
  onClear: () => void
}) {
  const me = useMe().data
  const loadout = useQuery({ ...loadoutOptions, enabled: !!me })
  const rows: PreviewRow[] = (loadout.data?.items ?? []).map(rowOf)
  if (trying) {
    const row: PreviewRow = {
      slot: slotOf(trying),
      id: trying.id,
      name: trying.name,
      weapon: trying.weapon,
      rarity: trying.rarity,
      knife: trying.kind === "knife" || isKnifeClass(trying.weapon),
      trying: true,
      wear: null,
      name_tag: null,
      stattrak: false,
      kills: 0,
      stickers: [],
    }
    const at = rows.findIndex((r) => r.slot === row.slot)
    if (at >= 0) rows[at] = row
    else rows.push(row)
  }
  return (
    <LoadoutShowcase
      rows={rows}
      onClear={onClear}
      empty={
        me
          ? "Todavía no tienes nada puesto en CS:GO. Abre un cuchillo o una skin y toca «Probar en la vista previa»."
          : "Inicia sesión para ver tu equipo de CS:GO."
      }
      title="Tu equipo en CS:GO"
      listLabel="Tu equipo en la vista previa"
    />
  )
}
