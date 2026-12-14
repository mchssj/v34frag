import { useQuery } from "@tanstack/react-query"
import { useGameEnabled } from "@/features/shell/api/games"
import { useGame } from "@/features/shell/lib/game"
import { Link } from "@tanstack/react-router"
import { cn } from "cn"
import {
  BadgePercentIcon,
  CheckIcon,
  CoinsIcon,
  CrosshairIcon,
  FilmIcon,
  FrameIcon,
  HistoryIcon,
  ImageIcon,
  LockIcon,
  PaletteIcon,
  SearchIcon,
  SparklesIcon,
  StickerIcon,
  StoreIcon,
  TicketIcon,
  TypeIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react"
import { useCallback, useMemo, useState, type ReactNode } from "react"
import { toast } from "sonner"

import { errorMessage } from "@/api/errors"
import { useMe } from "@/auth/queries"
import { Eyebrow } from "@/components/brand/SectionHeading"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { playerOptions } from "@/features/player/api/queries"
import { myProfileOptions } from "@/features/profile/api/queries"
import { VipDialog } from "@/features/vip/VipDialog"

import {
  catalogOptions,
  configOptions,
  customOptions,
  equippedOptions,
  historyOptions,
  pointsOptions,
  useBuy,
  useEquip,
} from "./api"
import { untilText } from "./codeFormat"
import { CsgoPanel, CsgoPreview } from "./CsgoPanel"
import type { GameItem } from "./csgo"
import { CustomPanel } from "./CustomPanel"
import { FramedAvatar, MiniCard, NameFx, Stickers, VipBadge } from "./cosmetics"
import { ItemPreviewDialog } from "./ItemPreview"
import { RedeemDialog } from "./RedeemDialog"
import {
  COLLECTIONS,
  KINDS,
  customDrawable,
  fileUrl,
  type Drawable,
  type Equipped,
  type ItemKind,
  type Points,
  type ShopItem,
} from "./types"

// Tienda (replanteo 113, bitácora 2026-11-11-tienda-de-puntos). Diseño del prototipo de Kyan
// (kyan/ejemplo-matchmaking, /demo/tienda): mismo lenguaje que Ranking, tarjetas bg-card y el dorado solo
// para lo VIP. Las reglas las aplica la base: acá solo se muestran y se avisa del error.

/** Artículos por tanda en la grilla de la tienda y del inventario. */
const SHOP_PAGE = 24

const card = "rounded-xl border bg-card shadow-[0_1px_2px_rgb(0_0_0/.04)]"
const gold = "text-[#e8b53a]"
const seg =
  "inline-flex h-[30px] shrink-0 items-center gap-1.5 rounded-[calc(var(--radius)-4px)] px-3 text-[13px] font-semibold text-muted-foreground transition-colors hover:text-foreground"
const segOn = "bg-background text-foreground shadow-[0_1px_2px_rgb(0_0_0/.1)]"

const KIND_ICON: Record<ItemKind, LucideIcon> = {
  frame: FrameIcon,
  avatar: FilmIcon,
  sticker: StickerIcon,
  theme: PaletteIcon,
  name: TypeIcon,
  background: ImageIcon,
}

const num = (n: number) => n.toLocaleString("es")
const fmt = (n: number) => `${num(n)} puntos`
const fmtVip = (n: number) => `${num(n)} monedas VIP`
const EMPTY: Equipped = {
  frame: null,
  avatar: null,
  background: null,
  theme: null,
  name: null,
  stickers: [],
}

/** Lo que cuesta comprarlo hoy: lo de todos en puntos; lo VIP, en monedas VIP. */
function priceOf(c: ShopItem, points: Points | undefined) {
  const vip = c.vip_only
  return {
    price: vip ? c.vip_price : c.price,
    balance: (vip ? points?.vip_coins.balance : points?.points.balance) ?? 0,
    fmt: vip ? fmtVip : fmt,
    unit: vip ? "VIP" : "pts",
  }
}

/** Lo equipado con un artículo puesto o sacado (los stickers, hasta 3: el más viejo se cae). */
export function withItem(
  e: Equipped,
  i: Pick<ShopItem, "id" | "kind">,
  on: boolean
): Equipped {
  if (i.kind === "sticker") {
    const rest = e.stickers.filter((s) => s !== i.id)
    return { ...e, stickers: on ? [...rest, i.id].slice(-3) : rest }
  }
  return { ...e, [i.kind]: on ? i.id : null }
}

/** Lleva la etiqueta Nuevo: entró hace menos de 3 días (replanteo 132) y no lo tienes. */
const isNew = (c: ShopItem) => c.is_new && !c.owned

type Show = "all" | "buy" | "mine" | "new" | "vip" | "free"
type Sort = "sort" | "cheap" | "exp" | "name"

/**
 * `redeemOpen` y `onRedeemOpen`: la ventana de canjear un código, que la ruta abre con `?canjear=true`.
 * `mode="inventory"`: la página Inventario (bitácora 2026-11-20-inventario), solo lo tuyo y sin lo de comprar.
 */
export function ShopPage({
  redeemOpen,
  onRedeemOpen,
  mode = "shop",
}: {
  redeemOpen?: boolean
  onRedeemOpen?: (open: boolean) => void
  mode?: "shop" | "inventory"
} = {}) {
  const inventory = mode === "inventory"
  const me = useMe().data
  const profile = useQuery(myProfileOptions).data
  const nick = profile?.player?.nick ?? null
  const player = useQuery({
    ...playerOptions(nick ?? ""),
    enabled: !!nick,
  }).data
  const catalog = useQuery(catalogOptions(me?.id ?? null))
  const config = useQuery(configOptions).data
  const points = useQuery(pointsOptions).data
  const equipped = useQuery(equippedOptions).data ?? EMPTY
  const custom = useQuery({ ...customOptions, enabled: !!me }).data
  const buy = useBuy()
  const equip = useEquip()

  const [kind, setKind] = useState<ItemKind>("frame")
  // Cuchillos y skins de CS:GO (replanteo 179): su propia pestaña, con su catálogo.
  // La pestaña CS:GO arranca abierta si ese es el juego elegido arriba, y lo sigue si cambia.
  const top = useGame()
  // (replanteo 189) Con CS:GO deshabilitado, su pestaña sale apagada (también para un admin: la base no vende ni deja poner).
  const csgoOn = useGameEnabled("csgo")
  const [csgoPick, setCsgo] = useState(top === "csgo")
  const csgo = csgoPick && csgoOn
  const [seenTop, setSeenTop] = useState(top)
  if (seenTop !== top) {
    setSeenTop(top)
    setCsgo(top === "csgo")
  }
  const [csgoTry, setCsgoTry] = useState<GameItem | null>(null)
  const [col, setCol] = useState("")
  const [q, setQ] = useState("")
  const [show, setShow] = useState<Show>("all")
  const [sort, setSort] = useState<Sort>("sort")
  // Se muestran de a SHOP_PAGE: en el celular la lista entera medía decenas de miles de píxeles (QA 2026-12-04).
  // Al cambiar el tipo, la colección, la búsqueda, el filtro o el orden, vuelve a la primera tanda.
  const filterKey = [kind, col, q, show, sort].join("|")
  const [batch, setBatch] = useState({ key: filterKey, n: SHOP_PAGE })
  const shown = batch.key === filterKey ? batch.n : SHOP_PAGE
  const [trying, setTrying] = useState<string | null>(null)
  const [buying, setBuying] = useState<ShopItem | null>(null)
  const [previewing, setPreviewing] = useState<ShopItem | null>(null)
  const [histOpen, setHistOpen] = useState(false)
  const [vipOpen, setVipOpen] = useState(false)
  const [redeemLocal, setRedeemLocal] = useState(false)
  const redeemShown = redeemOpen ?? redeemLocal
  const setRedeem = onRedeemOpen ?? setRedeemLocal

  const all = useMemo(() => catalog.data?.items ?? [], [catalog.data])
  // En el inventario, todo (tipos, colecciones y la lista) cuenta solo lo tuyo.
  const items = useMemo(
    () => (inventory ? all.filter((c) => c.owned) : all),
    [all, inventory]
  )
  const byId = useMemo(
    () =>
      Object.fromEntries(all.map((i) => [i.id, i])) as Record<string, ShopItem>,
    [all]
  )
  const vip = points?.vip ?? false
  const alias = nick ?? me?.tag ?? ""
  const photo =
    profile?.player?.photo_url ?? profile?.details.avatar_url ?? null
  const level = player?.level ?? null
  const perMix = Math.max(
    1,
    Math.round(
      (config?.per_mix ?? 10) * (vip ? (config?.vip_multiplier ?? 1) : 1)
    )
  )

  // Vista previa: lo equipado, con lo que se está probando encima.
  const prev = useMemo(() => {
    const t = trying ? byId[trying] : null
    return t ? withItem(equipped, t, true) : equipped
  }, [equipped, byId, trying])
  // Lo propio se equipa como `custom:<id>`: una de las subidas guardadas (bitácora 2026-11-14-inventario-de-lo-propio).
  const pick: PickFn = (id, k) =>
    id?.startsWith("custom:")
      ? customDrawable(
          (k === "background" ? custom?.background : custom?.avatar)?.find(
            (m) => `custom:${m.id}` === id
          )
        )
      : id
        ? (byId[id] ?? null)
        : null

  const isOn = useCallback(
    (c: ShopItem) =>
      c.kind === "sticker"
        ? equipped.stickers.includes(c.id)
        : equipped[c.kind] === c.id,
    [equipped]
  )
  const list = useMemo(() => {
    const qq = q.trim().toLowerCase()
    const l = items.filter((c) => {
      if (c.kind !== kind || (col && c.collection !== col)) return false
      if (
        qq &&
        !`${c.name} ${c.description ?? ""} ${COLLECTIONS[c.collection] ?? ""}`
          .toLowerCase()
          .includes(qq)
      )
        return false
      if (show === "buy") {
        const p = priceOf(c, points)
        return (
          !c.vip_reward &&
          (!c.vip_only || vip) &&
          !c.owned &&
          p.price != null &&
          p.balance >= p.price
        )
      }
      if (show === "mine") return c.owned
      if (show === "new") return isNew(c)
      if (show === "vip") return c.vip_only
      if (show === "free") return !c.vip_only
      return true
    })
    const cost = (c: ShopItem) => priceOf(c, points).price
    if (sort === "cheap") l.sort((a, b) => (cost(a) ?? 1e9) - (cost(b) ?? 1e9))
    if (sort === "exp") l.sort((a, b) => (cost(b) ?? 0) - (cost(a) ?? 0))
    if (sort === "name") l.sort((a, b) => a.name.localeCompare(b.name, "es"))
    // En el inventario, lo que tienes puesto va primero.
    if (inventory) l.sort((a, b) => Number(isOn(b)) - Number(isOn(a)))
    return l
  }, [items, kind, col, q, show, sort, points, vip, inventory, isOn])

  const weekly = inventory ? [] : items.filter((c) => c.weekly)
  const vipCount = all.filter((i) => i.vip_only && !i.vip_reward).length
  const coins = points?.vip_coins

  function onEquip(i: ShopItem, on: boolean) {
    const next = withItem(equipped, i, on)
    const body =
      i.kind === "sticker"
        ? { stickers: next.stickers }
        : { [i.kind]: next[i.kind] }
    equip.mutate(body, {
      onSuccess: () => {
        toast.success(
          on ? `Te pusiste «${i.name}».` : `Te sacaste «${i.name}».`
        )
        setTrying(null)
      },
      onError: (e) => toast.error(errorMessage(e)),
    })
  }
  function confirmBuy() {
    const b = buying
    if (!b) return
    buy.mutate(b.id, {
      onSuccess: () => {
        toast.success(`¡Compraste ${b.name}!`, {
          action: { label: "Ponérmelo", onClick: () => onEquip(b, true) },
        })
        setTrying(null)
        setBuying(null)
      },
      onError: (e) => {
        toast.error(errorMessage(e))
        setBuying(null)
      },
    })
  }
  const tryOn = (id: string) => {
    setTrying((t) => (t === id ? null : id))
    window.scrollTo({ top: 0, behavior: "smooth" })
  }
  const cardProps = (c: ShopItem) => ({
    c,
    alias,
    photo,
    level,
    equipped,
    points,
    vip,
    perMix,
    vipPerMix: Math.max(1, config?.vip_per_mix ?? 10),
    discount: config?.weekly_discount ?? 0,
    trying: trying === c.id,
    busy: equip.isPending,
    onTry: () => tryOn(c.id),
    onPreview: () => setPreviewing(c),
    onBuy: () => setBuying(c),
    onEquip: (on: boolean) => onEquip(c, on),
    pick,
  })

  if (catalog.isPending)
    return (
      <p className="text-sm text-muted-foreground">
        {inventory ? "Cargando tu inventario..." : "Cargando la tienda..."}
      </p>
    )
  if (catalog.isError)
    return (
      <p className="text-sm text-destructive">{errorMessage(catalog.error)}</p>
    )

  const theme = pick(prev.theme)
  const tryingItem = pick(trying)
  const tryingName = csgo ? csgoTry?.name : tryingItem?.name
  const weeklyEnds = catalog.data.weekly_ends
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-[-0.4px]">
            {inventory ? "Inventario" : "Tienda"}
          </h1>
          <p className="max-w-[62ch] text-sm text-pretty text-muted-foreground">
            {inventory
              ? "Todo lo que tienes, por tipo. Póntelo, sácatelo o pruébalo en la vista previa. Lo que tienes puesto va primero."
              : "Cada mix que juegas te da puntos. Gástalos en marcos, avatares, stickers, temas, efectos para tu nombre y fondos, o sube tu propio fondo (y, siendo VIP, tu avatar animado). Pruébate lo que quieras antes de comprarlo."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setRedeem(true)}>
            <TicketIcon /> Canjear código
          </Button>
          {inventory ? (
            <Button size="sm" variant="outline" asChild>
              <Link to="/shop">
                <StoreIcon /> Ir a la tienda
              </Link>
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setHistOpen(true)}
            >
              <HistoryIcon /> Historial
            </Button>
          )}
        </div>
      </div>

      {points && !points.has_player && (
        <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          Todavía no tienes tu ficha de jugador vinculada: los puntos salen de
          tus mixes. Usa <code>!claim</code> en el servidor desde{" "}
          <Link to="/profile/link" className="underline">
            Mi perfil › Vincular
          </Link>
          .
        </p>
      )}

      <section
        className={cn(
          "grid gap-4",
          !inventory && "lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]"
        )}
      >
        <div className={cn(card, "flex flex-col gap-4 p-5", theme?.css_class)}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Eyebrow>Vista previa</Eyebrow>
            {tryingName ? (
              <span className="inline-flex h-7 max-w-full items-center gap-1.5 rounded-md bg-primary/12 pr-1 pl-2.5 text-xs font-semibold text-primary">
                <span className="truncate">Probando: {tryingName}</span>
                <button
                  type="button"
                  aria-label="Dejar de probar"
                  className="grid size-5 shrink-0 place-items-center rounded hover:bg-primary/15"
                  onClick={() => (csgo ? setCsgoTry(null) : setTrying(null))}
                >
                  <XIcon className="size-3.5" />
                </button>
              </span>
            ) : (
              <span className="text-xs text-muted-foreground">
                {csgo
                  ? "Lo que tienes puesto en CS:GO"
                  : "Lo que tienes puesto"}
              </span>
            )}
          </div>
          {csgo ? (
            <CsgoPreview trying={csgoTry} onClear={() => setCsgoTry(null)} />
          ) : (
            <div className="flex flex-1 flex-wrap items-center gap-x-6 gap-y-4">
              <div className="flex min-w-0 items-center gap-4">
                <FramedAvatar
                  alias={alias}
                  src={photo}
                  frame={pick(prev.frame)}
                  avatar={pick(prev.avatar, "avatar")}
                  size={120}
                />
                <div className="flex min-w-0 flex-col gap-2">
                  <div className="flex items-center gap-2 text-xl font-semibold tracking-[-0.3px] text-primary">
                    <NameFx
                      className="truncate"
                      text={alias}
                      effect={pick(prev.name)}
                    />
                    {vip && <VipBadge />}
                  </div>
                  <Stickers
                    size={40}
                    items={prev.stickers
                      .map((s) => byId[s])
                      .filter((s): s is ShopItem => !!s)}
                  />
                </div>
              </div>
              <MiniCard
                className="ml-auto"
                alias={alias}
                photo={photo}
                level={level}
                frame={pick(prev.frame)}
                avatarItem={pick(prev.avatar, "avatar")}
                name={pick(prev.name)}
                background={pick(prev.background, "background")}
                sub="Así te ven en el lobby"
              />
            </div>
          )}
        </div>

        {!inventory && (
          <div className={cn(card, "flex flex-col divide-y")}>
            <Wallet
              label="Puntos"
              icon={<CoinsIcon className="size-3.5" />}
              value={num(points?.points.balance ?? 0)}
              valueClass="text-primary"
              detail={
                points && (
                  <>
                    {fmt(points.points.earned)} en {points.points.mixes} mixes
                    {points.points.granted
                      ? ` · regalos ${fmt(points.points.granted)}`
                      : ""}
                    {points.points.spent
                      ? ` · gastaste ${fmt(points.points.spent)}`
                      : ""}
                  </>
                )
              }
            />
            <Wallet
              label="Monedas VIP"
              icon={<VipBadge className="h-4" />}
              value={num(coins?.balance ?? 0)}
              valueClass={gold}
              dim={!vip}
              tag={
                !vip && (
                  <span className="inline-flex items-center gap-1 rounded-[4px] bg-muted px-1.5 py-0.5 text-[10px] font-bold tracking-[.03em] text-muted-foreground uppercase">
                    <LockIcon className="size-3" /> Congeladas
                  </span>
                )
              }
              detail={
                vip && coins ? (
                  <>
                    {num(coins.earned)} en {coins.mixes} mixes siendo VIP
                    {coins.granted ? ` · regalos ${num(coins.granted)}` : ""}
                    {coins.spent ? ` · gastaste ${num(coins.spent)}` : ""}
                  </>
                ) : (
                  "Se ganan en los mixes que juegas siendo VIP, y vuelven a funcionar cuando lo seas otra vez."
                )
              }
            />
            <dl className="grid grid-cols-2 gap-3 p-5 text-xs">
              <div>
                <dt className="text-muted-foreground">Por mix</dt>
                <dd className="font-mono font-semibold tabular-nums">
                  +{perMix} pts
                  {vip && (
                    <span className={gold}>
                      {" "}
                      · +{config?.vip_per_mix ?? 0} VIP
                    </span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Si ganas</dt>
                <dd className="font-mono font-semibold tabular-nums">
                  +{config?.per_win ?? 0} pts
                  {vip && (
                    <span className={gold}>
                      {" "}
                      · +{config?.vip_per_win ?? 0} VIP
                    </span>
                  )}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </section>

      {!inventory && (
        <div
          className={cn(
            "flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border px-4 py-3 text-sm",
            "border-[color-mix(in_oklch,#e8b53a_35%,var(--border))] bg-[linear-gradient(90deg,color-mix(in_oklch,#e8b53a_10%,var(--card)),var(--card)_70%)]"
          )}
        >
          <VipBadge className="h-7" />
          <b className={gold}>{vip ? "Eres VIP" : "Hazte VIP"}</b>
          <span className="flex-1 text-muted-foreground">
            {vip
              ? `Tienes el Marco Oro VIP y ganas monedas VIP en cada mix para comprar los ${vipCount} artículos VIP.`
              : `El Marco Oro VIP al instante y monedas VIP en cada mix para comprar ${vipCount} artículos animados: Series míticas, Arsenal, fondos y más.`}
          </span>
          {!vip && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setVipOpen(true)}
            >
              Cómo ser VIP
            </Button>
          )}
        </div>
      )}

      {weekly.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <SparklesIcon aria-hidden className="size-4 text-primary" />{" "}
              Ofertas de la semana
            </h2>
            <span className="font-mono text-xs text-muted-foreground">
              −{config?.weekly_discount ?? 0}% · hasta el{" "}
              {/* Cambian el lunes a las 00:00 de Argentina: se muestra en esa hora, no en la del navegador. */}
              {new Date(weeklyEnds).toLocaleDateString("es", {
                weekday: "long",
                day: "numeric",
                month: "long",
                timeZone: "America/Argentina/Buenos_Aires",
              })}
            </span>
          </div>
          <Grid>
            {weekly.map((c) => (
              <ItemCard key={c.id} {...cardProps(c)} />
            ))}
          </Grid>
        </section>
      )}

      <section className={cn(card, "overflow-hidden")}>
        <div className="flex flex-col gap-3 border-b p-3">
          <nav
            aria-label="Tipo de artículo"
            className="flex max-w-full gap-0.5 self-start overflow-x-auto rounded-lg bg-muted p-[3px]"
          >
            {(Object.keys(KINDS) as ItemKind[]).map((k) => {
              const Icon = KIND_ICON[k]
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={!csgo && kind === k}
                  className={cn(seg, !csgo && kind === k && segOn)}
                  onClick={() => {
                    setKind(k)
                    setCol("")
                    setCsgo(false)
                  }}
                >
                  <Icon aria-hidden className="size-3.5" />
                  {KINDS[k]}
                  <span className="font-mono text-[11px] font-medium text-muted-foreground tabular-nums">
                    {items.filter((c) => c.kind === k).length}
                  </span>
                </button>
              )
            })}
            <button
              type="button"
              aria-pressed={csgo}
              className={cn(seg, csgo && segOn, !csgoOn && "opacity-50")}
              onClick={() => setCsgo(true)}
              disabled={!csgoOn}
              title={csgoOn ? undefined : "CS:GO está deshabilitado por ahora"}
            >
              <CrosshairIcon aria-hidden className="size-3.5" />
              CS:GO
              {!csgoOn && (
                <span className="text-[11px] font-medium text-muted-foreground">
                  Deshabilitado
                </span>
              )}
            </button>
          </nav>
          {!csgo && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[200px] flex-1">
                  <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    className="h-8 pl-8"
                    placeholder="Buscar artículo..."
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    aria-label="Buscar artículo"
                  />
                </div>
                {!inventory && (
                  <Select
                    value={show}
                    onValueChange={(v) => setShow(v as Show)}
                  >
                    <SelectTrigger className="w-[160px]" aria-label="Mostrar">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todo</SelectItem>
                      <SelectItem value="buy">Puedo comprar</SelectItem>
                      <SelectItem value="mine">Lo mío</SelectItem>
                      <SelectItem value="new">Nuevo</SelectItem>
                      <SelectItem value="vip">Solo VIP</SelectItem>
                      <SelectItem value="free">Para todos</SelectItem>
                    </SelectContent>
                  </Select>
                )}
                <Select value={sort} onValueChange={(v) => setSort(v as Sort)}>
                  <SelectTrigger className="w-[150px]" aria-label="Ordenar">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sort">Destacados</SelectItem>
                    <SelectItem value="cheap">Más baratos</SelectItem>
                    <SelectItem value="exp">Más caros</SelectItem>
                    <SelectItem value="name">Nombre</SelectItem>
                  </SelectContent>
                </Select>
                <span className="ml-auto text-xs text-muted-foreground">
                  {list.length} artículos
                </span>
              </div>
              <div className="flex flex-wrap gap-1">
                {["", ...Object.keys(COLLECTIONS)].map((k) => {
                  const n = items.filter(
                    (c) => c.kind === kind && (!k || c.collection === k)
                  ).length
                  if (k && !n) return null
                  return (
                    <Button
                      key={k || "all"}
                      size="xs"
                      variant={col === k ? "secondary" : "ghost"}
                      aria-pressed={col === k}
                      onClick={() => setCol(k)}
                    >
                      {k ? COLLECTIONS[k] : "Todas"}
                      <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                        {n}
                      </span>
                    </Button>
                  )
                })}
              </div>
            </>
          )}
        </div>
        {csgo ? (
          <CsgoPanel
            inventory={inventory}
            points={points}
            onVip={() => setVipOpen(true)}
            trying={csgoTry?.id ?? null}
            onTry={setCsgoTry}
          />
        ) : (
          <div className="flex flex-col gap-3 p-3 sm:p-4">
            {me && (kind === "avatar" || kind === "background") && (
              <CustomPanel
                kind={kind}
                vip={vip}
                points={points}
                onVip={() => setVipOpen(true)}
              />
            )}
            {list.length === 0 ? (
              <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                {inventory ? (
                  q || col ? (
                    "Nada coincide con el filtro."
                  ) : (
                    <>
                      Todavía no tienes nada de este tipo. Mira la{" "}
                      <Link to="/shop" className="underline">
                        Tienda
                      </Link>
                      .
                    </>
                  )
                ) : show === "buy" ? (
                  "Con tu saldo todavía no te alcanza para nada de acá: ¡juega unos mixes!"
                ) : show === "new" && !q && !col ? (
                  "No hay nada nuevo de este tipo por ahora."
                ) : (
                  "Nada coincide con el filtro."
                )}
              </p>
            ) : (
              <>
                <Grid>
                  {list.slice(0, shown).map((c) => (
                    <ItemCard key={c.id} {...cardProps(c)} />
                  ))}
                </Grid>
                {list.length > shown && (
                  <Button
                    variant="outline"
                    className="self-center"
                    onClick={() =>
                      setBatch({ key: filterKey, n: shown + SHOP_PAGE })
                    }
                  >
                    Ver más ({list.length - shown})
                  </Button>
                )}
              </>
            )}
          </div>
        )}
      </section>

      <ItemPreviewDialog
        item={previewing}
        onClose={() => setPreviewing(null)}
        alias={alias}
        photo={photo}
        level={level}
        vip={vip}
        base={equipped}
        pick={pick}
        price={
          previewing && (
            <PreviewPrice c={previewing} points={points} vip={vip} />
          )
        }
        actions={
          previewing && (
            <PreviewActions
              c={previewing}
              equipped={equipped}
              points={points}
              vip={vip}
              busy={equip.isPending}
              onTry={() => {
                tryOn(previewing.id)
                setPreviewing(null)
              }}
              onBuy={() => {
                setBuying(previewing)
                setPreviewing(null)
              }}
              onEquip={(on) => {
                onEquip(previewing, on)
                setPreviewing(null)
              }}
            />
          )
        }
      />

      <Dialog open={!!buying} onOpenChange={(o) => !o && setBuying(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Comprar «{buying?.name}»?</DialogTitle>
            <DialogDescription>
              {buying &&
                (() => {
                  const p = priceOf(buying, points)
                  if (p.price == null) return null
                  return (
                    <>
                      Cuesta {p.fmt(p.price)}
                      {buying.weekly && !buying.vip_only
                        ? " (oferta de la semana)"
                        : ""}
                      . Te quedan {p.fmt(p.balance - p.price)}.
                    </>
                  )
                })()}
            </DialogDescription>
          </DialogHeader>
          {buying && (
            <div className="overflow-hidden rounded-lg border">
              <Vis
                i={buying}
                alias={alias}
                photo={photo}
                level={level}
                equipped={equipped}
                pick={pick}
              />
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setBuying(null)}>
              Cancelar
            </Button>
            <Button onClick={confirmBuy} disabled={buy.isPending}>
              Comprar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <HistoryDialog open={histOpen} onOpenChange={setHistOpen} />
      <RedeemDialog open={redeemShown} onOpenChange={setRedeem} />
      <VipDialog open={vipOpen} onOpenChange={setVipOpen} />
    </div>
  )
}

function HistoryDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const [currency, setCurrency] = useState<"points" | "vip">("points")
  const [page, setPage] = useState(1)
  const h = useQuery({ ...historyOptions(currency, page), enabled: open })
  const pages = Math.max(1, Math.ceil((h.data?.total ?? 0) / 20))
  const LABEL = {
    mix: "Mix · ",
    mm: "Matchmaking · ",
    grant: "Admin · ",
    purchase: "Compra · ",
    custom: "Subiste · ",
    code: "Código · ",
  } as const
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Historial</DialogTitle>
          <DialogDescription>
            Mixes, regalos, códigos y compras, lo más nuevo primero.
          </DialogDescription>
        </DialogHeader>
        <div className="flex gap-0.5 self-start rounded-lg bg-muted p-[3px]">
          {(["points", "vip"] as const).map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={currency === c}
              className={cn(seg, currency === c && segOn)}
              onClick={() => {
                setCurrency(c)
                setPage(1)
              }}
            >
              {c === "points" ? "Puntos" : "Monedas VIP"}
            </button>
          ))}
        </div>
        {h.isError ? (
          <p className="text-sm text-destructive">{errorMessage(h.error)}</p>
        ) : !h.data?.items.length ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {h.isPending ? "Cargando..." : "Todavía no hay movimientos."}
          </p>
        ) : (
          <ul className="max-h-[50vh] divide-y overflow-y-auto text-sm">
            {h.data.items.map((m, k) => (
              <li key={k} className="flex items-center gap-3 py-2">
                <span className="w-16 shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                  {m.at
                    ? new Date(m.at).toLocaleDateString("es", {
                        day: "2-digit",
                        month: "short",
                      })
                    : ""}
                </span>
                <span className="min-w-0 flex-1 truncate">
                  <span className="text-muted-foreground">{LABEL[m.kind]}</span>
                  {m.label}
                </span>
                <b
                  className={cn(
                    "font-mono tabular-nums",
                    currency === "vip"
                      ? gold
                      : m.amount >= 0
                        ? "text-win"
                        : "text-destructive"
                  )}
                >
                  {m.amount > 0 ? "+" : ""}
                  {m.amount} {currency === "vip" ? "VIP" : "pts"}
                </b>
              </li>
            ))}
          </ul>
        )}
        {pages > 1 && (
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              Más nuevos
            </Button>
            Página {page} de {pages}
            <Button
              size="sm"
              variant="outline"
              disabled={page >= pages}
              onClick={() => setPage(page + 1)}
            >
              Más viejos
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

function Wallet({
  label,
  icon,
  value,
  valueClass,
  detail,
  tag,
  dim,
}: {
  label: string
  icon: ReactNode
  value: string
  valueClass: string
  detail: ReactNode
  tag?: ReactNode
  dim?: boolean
}) {
  return (
    <div className="flex flex-col gap-1 p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          {icon}
          {label}
        </span>
        {tag}
      </div>
      <span
        className={cn(
          "font-mono text-[32px] leading-none font-bold tracking-[-1px] tabular-nums",
          valueClass,
          dim && "opacity-50"
        )}
      >
        {value}
      </span>
      <span className="text-xs text-pretty text-muted-foreground">
        {detail}
      </span>
    </div>
  )
}

function Grid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3">
      {children}
    </div>
  )
}

type PickFn = (id: string | null, kind?: ItemKind) => Drawable | null

function Vis({
  i,
  alias,
  photo,
  level,
  equipped,
  pick,
}: {
  i: ShopItem
  alias: string
  photo: string | null
  level: number | null
  equipped: Equipped
  pick: PickFn
}) {
  return (
    <div className="grid h-[150px] place-items-center bg-muted/40 bg-[radial-gradient(120%_90%_at_50%_0%,color-mix(in_oklch,var(--foreground)_7%,transparent),transparent_70%)]">
      {i.kind === "frame" && (
        <FramedAvatar
          alias={alias}
          src={photo}
          frame={i}
          avatar={pick(equipped.avatar, "avatar")}
          size={120}
        />
      )}
      {i.kind === "avatar" && (
        <FramedAvatar
          alias={alias}
          src={photo}
          frame={pick(equipped.frame)}
          avatar={i}
          size={120}
        />
      )}
      {i.kind === "sticker" && (
        <img src={fileUrl(i) ?? ""} alt="" loading="lazy" className="size-24" />
      )}
      {i.kind === "theme" && (
        <div className={cn("w-4/5 rounded-lg border bg-card p-3", i.css_class)}>
          <b className="text-sm text-primary">Perfil</b>
          <small className="block text-xs text-muted-foreground">
            Así se ve el color
          </small>
          <i className="mt-2 block h-1.5 rounded bg-primary" />
        </div>
      )}
      {i.kind === "name" && (
        <NameFx
          text={alias}
          effect={i}
          className="text-2xl font-bold text-primary"
        />
      )}
      {i.kind === "background" && (
        <MiniCard
          size="sm"
          alias={alias}
          photo={photo}
          level={level}
          frame={pick(equipped.frame)}
          avatarItem={pick(equipped.avatar, "avatar")}
          name={pick(equipped.name)}
          background={i}
        />
      )}
    </div>
  )
}

function Chip({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        "inline-flex h-[18px] items-center gap-1 rounded-[4px] px-1.5 text-[10px] font-bold tracking-[.03em] uppercase",
        className
      )}
    >
      {children}
    </span>
  )
}

export function ItemCard({
  c,
  alias,
  photo,
  level,
  equipped,
  points,
  vip,
  perMix,
  vipPerMix,
  discount,
  trying,
  busy,
  onTry,
  onPreview,
  onBuy,
  onEquip,
  pick,
}: {
  c: ShopItem
  alias: string
  photo: string | null
  level: number | null
  equipped: Equipped
  points: Points | undefined
  vip: boolean
  perMix: number
  vipPerMix: number
  discount: number
  trying: boolean
  busy: boolean
  onTry: () => void
  onPreview: () => void
  onBuy: () => void
  onEquip: (on: boolean) => void
  pick: PickFn
}) {
  const eq =
    c.kind === "sticker"
      ? equipped.stickers.includes(c.id)
      : equipped[c.kind] === c.id
  const p = priceOf(c, points)
  const short = p.price != null && p.balance < p.price
  const vipLocked = c.vip_only && !vip
  const onSale = !c.vip_only && c.weekly && c.base_price !== c.price
  return (
    <article
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border bg-card shadow-[0_1px_2px_rgb(0_0_0/.04)] transition-colors",
        "hover:border-[color-mix(in_oklch,var(--primary)_45%,var(--border))]",
        c.vip_only && "border-[color-mix(in_oklch,#e8b53a_30%,var(--border))]",
        (eq || trying) && "border-primary ring-1 ring-primary"
      )}
    >
      <button
        type="button"
        onClick={onPreview}
        aria-label={`Vista previa de ${c.name}`}
        className="relative block w-full text-left"
      >
        <Vis
          i={c}
          alias={alias}
          photo={photo}
          level={level}
          equipped={equipped}
          pick={pick}
        />
        <span className="absolute top-2 left-2 flex gap-1">
          {isNew(c) && (
            <Chip className="bg-win text-background">
              <SparklesIcon className="size-3" />
              Nuevo
            </Chip>
          )}
          {onSale && (
            <Chip className="bg-primary text-primary-foreground">
              <BadgePercentIcon className="size-3" />−{discount}%
            </Chip>
          )}
          {eq && (
            <Chip className="bg-background/90 text-foreground">
              <CheckIcon className="size-3" />
              Puesto
            </Chip>
          )}
        </span>
        {c.vip_only && <VipBadge className="absolute top-2 right-2 h-6" />}
      </button>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="truncate text-sm font-semibold">{c.name}</h3>
          {c.animated && (
            <span className="shrink-0 font-mono text-[10px] text-muted-foreground uppercase">
              Animado
            </span>
          )}
        </div>
        <p className="line-clamp-2 min-h-8 text-xs text-muted-foreground">
          {c.description}
        </p>
        <span className="text-[11px] text-muted-foreground/80">
          {COLLECTIONS[c.collection] ?? c.collection}
          {/* Lo tuvo por un código y venció (replanteo 126): ya no es suyo y se puede comprar. */}
          {!c.owned && c.expires_at && ` · ${untilText(c.expires_at)}`}
        </span>
        <div className="mt-auto flex flex-col gap-2 border-t pt-2.5">
          <div className="min-h-9">
            {c.vip_reward ? (
              <span className={cn("text-xs font-semibold", gold)}>
                {c.usable ? "Incluido con tu VIP" : "Viene con el VIP"}
              </span>
            ) : c.owned ? (
              <span className="flex flex-col text-xs font-semibold text-win">
                <span className="inline-flex items-center gap-1">
                  <CheckIcon className="size-3.5" /> En tu inventario
                </span>
                {/* usable lo decide la API: lo VIP de un código puede usarse sin VIP (replanteo 126). */}
                {c.vip_only && !c.usable && (
                  <span className="font-normal text-muted-foreground">
                    Congelado: se usa siendo VIP
                  </span>
                )}
                {c.expires_at && (
                  <span className="font-normal text-muted-foreground">
                    {untilText(c.expires_at)}
                  </span>
                )}
              </span>
            ) : p.price == null ? (
              <span className="text-xs text-muted-foreground">
                No está a la venta
              </span>
            ) : (
              <span className="flex flex-col">
                <span className="flex items-baseline gap-1.5">
                  {onSale && c.base_price != null && (
                    <s className="font-mono text-xs text-muted-foreground tabular-nums">
                      {num(c.base_price)}
                    </s>
                  )}
                  <b
                    className={cn(
                      "font-mono text-base tabular-nums",
                      c.vip_only ? gold : "text-primary"
                    )}
                  >
                    {num(p.price)}
                  </b>
                  <span className="text-[11px] text-muted-foreground">
                    {p.unit}
                  </span>
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {vipLocked
                    ? "Se compra siendo VIP"
                    : short
                      ? `Te faltan ${num(p.price - p.balance)} · ≈ ${Math.ceil(
                          (p.price - p.balance) /
                            (c.vip_only ? vipPerMix : perMix)
                        )} mixes`
                      : ""}
                </span>
              </span>
            )}
          </div>
          <div className="flex gap-1.5">
            {c.usable ? (
              <Button
                size="sm"
                className="flex-1"
                variant={eq ? "outline" : "default"}
                disabled={busy}
                onClick={() => onEquip(!eq)}
              >
                {eq ? "Sacar" : "Equipar"}
              </Button>
            ) : (
              !c.owned &&
              !c.vip_reward &&
              p.price != null && (
                <Button
                  size="sm"
                  className="flex-1"
                  disabled={short || vipLocked}
                  onClick={onBuy}
                >
                  {vipLocked && <LockIcon />}
                  Comprar
                </Button>
              )
            )}
            <Button
              size="sm"
              variant={trying ? "secondary" : "ghost"}
              onClick={onTry}
            >
              {trying ? "Probando" : "Probar"}
            </Button>
          </div>
        </div>
      </div>
    </article>
  )
}

/** El precio en la ventana de vista previa. */
function PreviewPrice({
  c,
  points,
  vip,
}: {
  c: ShopItem
  points: Points | undefined
  vip: boolean
}) {
  const p = priceOf(c, points)
  if (c.vip_reward)
    return (
      <span className={cn("text-sm font-semibold", gold)}>
        Viene con el VIP
      </span>
    )
  if (c.owned)
    return (
      <span className="text-sm font-semibold text-win">
        En tu inventario
        {c.vip_only && !c.usable ? " (congelado: se usa siendo VIP)" : ""}
        {c.expires_at ? ` · ${untilText(c.expires_at)}` : ""}
      </span>
    )
  if (p.price == null)
    return (
      <span className="text-sm text-muted-foreground">No está a la venta</span>
    )
  return (
    <span className="flex items-baseline gap-1.5">
      <b
        className={cn(
          "font-mono text-lg tabular-nums",
          c.vip_only ? gold : "text-primary"
        )}
      >
        {num(p.price)}
      </b>
      <span className="text-xs text-muted-foreground">
        {c.vip_only ? "monedas VIP" : "puntos"}
      </span>
      {c.vip_only && !vip ? (
        <span className="text-xs text-muted-foreground">
          · se compra siendo VIP
        </span>
      ) : p.balance < p.price ? (
        <span className="text-xs text-muted-foreground">
          · te faltan {num(p.price - p.balance)}
        </span>
      ) : null}
    </span>
  )
}

/** Los botones de la ventana: probar en la vista previa de arriba, y comprar o ponérselo. */
function PreviewActions({
  c,
  equipped,
  points,
  vip,
  busy,
  onTry,
  onBuy,
  onEquip,
}: {
  c: ShopItem
  equipped: Equipped
  points: Points | undefined
  vip: boolean
  busy: boolean
  onTry: () => void
  onBuy: () => void
  onEquip: (on: boolean) => void
}) {
  const eq =
    c.kind === "sticker"
      ? equipped.stickers.includes(c.id)
      : equipped[c.kind] === c.id
  const p = priceOf(c, points)
  const vipLocked = c.vip_only && !vip
  return (
    <>
      <Button variant="outline" onClick={onTry}>
        Probar en mi vista previa
      </Button>
      {c.usable ? (
        <Button
          variant={eq ? "outline" : "default"}
          disabled={busy}
          onClick={() => onEquip(!eq)}
        >
          {eq ? "Sacar" : "Equipar"}
        </Button>
      ) : (
        !c.owned &&
        !c.vip_reward &&
        p.price != null && (
          <Button disabled={p.balance < p.price || vipLocked} onClick={onBuy}>
            {vipLocked && <LockIcon />}
            Comprar
          </Button>
        )
      )}
    </>
  )
}
