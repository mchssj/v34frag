import { cn } from "cn"
import { useState, type CSSProperties, type ReactNode } from "react"

import { Button } from "@/components/ui/button"

import {
  RARITY,
  isKnifeClass,
  itemImage,
  rarityColor,
  splitName,
  weaponImage,
  type LoadoutEntry,
} from "./csgo"

// Lo que comparten la tienda de CS:GO y el inventario del perfil (replanteo 188): la imagen de un artículo, el paginador
// y la vista de un equipo.

export const num = (n: number) => n.toLocaleString("es")

/** El fondo de una imagen: el color de la rareza desde abajo, como en el inventario del juego. */
export const stage = (color: string): CSSProperties => ({
  background: `radial-gradient(120% 95% at 50% 115%, ${color}55 0%, ${color}14 45%, transparent 75%), linear-gradient(180deg, rgb(255 255 255 / .02), rgb(255 255 255 / 0))`,
})

/** Imagen del juego; si falta, el arma sin skin y, si tampoco está, nada. */
export function GameImage({
  id,
  weapon,
  alt,
  className,
  eager,
}: {
  id: string
  weapon: string | null
  alt: string
  className?: string
  eager?: boolean
}) {
  const [src, setSrc] = useState(itemImage(id))
  const [gone, setGone] = useState(false)
  if (gone) return <div className={className} aria-hidden />
  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      className={cn("object-contain select-none", className)}
      onError={() => {
        const fallback = weapon ? weaponImage(weapon) : null
        if (fallback && src !== fallback) setSrc(fallback)
        else setGone(true)
      }}
    />
  )
}

export function Pager({
  page,
  pages,
  busy,
  onPage,
  className,
}: {
  page: number
  pages: number
  busy: boolean
  onPage: (p: number) => void
  className?: string
}) {
  return (
    <nav
      aria-label="Páginas"
      className={cn(
        "flex items-center gap-2 text-xs text-muted-foreground",
        className
      )}
    >
      <Button
        size="sm"
        variant="outline"
        disabled={busy || page <= 1}
        onClick={() => onPage(page - 1)}
      >
        Anterior
      </Button>
      <span className="tabular-nums">
        Página {num(page)} de {num(pages)}
      </span>
      <Button
        size="sm"
        variant="outline"
        disabled={busy || page >= pages}
        onClick={() => onPage(page + 1)}
      >
        Siguiente
      </Button>
    </nav>
  )
}

export type PreviewRow = {
  slot: string
  id: string
  name: string
  weapon: string | null
  rarity: string | null
  knife: boolean
  trying: boolean
  wear: number | null
  name_tag: string | null
  stattrak: boolean
  kills: number
  stickers: LoadoutEntry["stickers"]
}

/** Lo puesto, como fila de la vista. */
export const rowOf = (w: LoadoutEntry): PreviewRow => ({
  slot: w.slot,
  id: w.item_id,
  name: w.name,
  weapon: w.weapon,
  rarity: w.rarity,
  knife: w.kind === "knife" || isKnifeClass(w.weapon ?? ""),
  trying: false,
  wear: w.kind === "knife" ? null : w.wear,
  name_tag: w.name_tag,
  stattrak: w.stattrak,
  kills: w.kills,
  stickers: w.stickers,
})

/**
 * Un equipo de CS:GO: lo que se prueba (o el cuchillo) en grande, con su skin, stickers, nombre y StatTrak, y la lista de
 * lo puesto. Lo usan la vista previa de la tienda y el inventario del perfil (replanteo 188).
 */
export function LoadoutShowcase({
  rows,
  empty,
  title,
  listLabel,
  onClear,
  limit = 6,
  paged = false,
}: {
  rows: PreviewRow[]
  empty: ReactNode
  title: string
  listLabel: string
  onClear?: () => void
  limit?: number
  /** Con paginador, de a `limit`; si no, solo los primeros y "y N más". */
  paged?: boolean
}) {
  const [wanted, setPage] = useState(1)
  const pages = Math.max(1, Math.ceil(rows.length / limit))
  // Lo puesto puede achicarse al recargarse.
  const page = paged ? Math.min(wanted, pages) : 1
  const knifeRow = rows.find((r) => r.slot === "knife") ?? null
  // Primero el cuchillo, después su skin, los guantes y las armas.
  const rank = (r: PreviewRow) =>
    r.slot === "knife"
      ? 0
      : r.knife
        ? 1
        : r.slot === "gloves"
          ? 2
          : r.trying
            ? 3
            : 4
  rows.sort((a, b) => rank(a) - rank(b))

  const hero = rows.find((r) => r.trying) ?? knifeRow ?? rows[0] ?? null
  // El cuchillo con la skin que le tienes puesta.
  const shown =
    hero?.slot === "knife"
      ? (rows.find((r) => r.slot === hero.weapon) ?? hero)
      : hero
  // Una skin de cuchillo se ve solo con ese cuchillo puesto.
  const needKnife =
    !!shown &&
    shown.slot !== "knife" &&
    shown.knife &&
    knifeRow?.weapon !== shown.weapon
  const color = shown ? rarityColor(shown.rarity, shown.knife) : "#8a8f98"
  const r = shown?.rarity ? RARITY[shown.rarity] : undefined
  const [base, skin] = shown ? splitName(shown.name) : ["", undefined]

  return (
    <div className="grid flex-1 gap-4 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div
        className="relative min-h-[220px] overflow-hidden rounded-xl border"
        style={stage(color)}
      >
        {shown ? (
          <>
            <GameImage
              key={shown.id}
              id={shown.id}
              weapon={shown.weapon}
              alt={shown.name}
              eager
              className="absolute inset-0 m-auto h-full w-full p-5 pb-16 drop-shadow-[0_18px_22px_rgb(0_0_0/.55)] motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:fade-in"
            />
            {(shown.stattrak || shown.name_tag) && (
              <div className="absolute top-2.5 left-2.5 flex flex-col items-start gap-1">
                {shown.stattrak && (
                  <span className="rounded bg-[#cf6a32] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                    StatTrak™ {num(shown.kills)}
                  </span>
                )}
                {shown.name_tag && (
                  <span className="rounded bg-background/80 px-1.5 py-0.5 text-xs font-semibold">
                    “{shown.name_tag}”
                  </span>
                )}
              </div>
            )}
            {shown.stickers.length > 0 && (
              <ul
                aria-label="Stickers"
                className="absolute top-2.5 right-2.5 flex gap-1"
              >
                {shown.stickers.map((st) => (
                  <li
                    key={st.pos}
                    title={st.name}
                    className="size-10 rounded-md bg-background/55 p-0.5 backdrop-blur-sm"
                  >
                    <GameImage
                      id={st.id}
                      weapon={null}
                      alt={st.name}
                      eager
                      className="h-full w-full"
                    />
                  </li>
                ))}
              </ul>
            )}
            <div
              className="absolute inset-x-0 bottom-0 flex flex-col gap-0.5 p-3"
              style={{
                background:
                  "linear-gradient(0deg, var(--card) 15%, transparent)",
              }}
            >
              <p className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span
                  className="rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wide uppercase"
                  style={{ background: `${color}2e`, color }}
                >
                  {r?.label ?? "★ Cuchillo"}
                </span>
                <span className="text-muted-foreground">
                  {shown.knife || shown.slot === "gloves" ? `★ ${base}` : base}
                </span>
              </p>
              <p className="truncate text-lg font-bold tracking-tight">
                {skin ?? base}
              </p>
              {needKnife && (
                <p className="text-[11px] text-muted-foreground">
                  Se ve con el {base} puesto.
                </p>
              )}
            </div>
          </>
        ) : (
          <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted-foreground">
            {empty}
          </p>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-2">
        <p className="text-xs font-semibold text-muted-foreground">{title}</p>
        {rows.length === 0 ? (
          <p className="rounded-lg border border-dashed p-4 text-xs text-muted-foreground">
            El cuchillo, los guantes y las armas de siempre.
          </p>
        ) : (
          <ul aria-label={listLabel} className="flex flex-col gap-1.5">
            {rows.slice((page - 1) * limit, page * limit).map((row) => {
              const c = rarityColor(row.rarity, row.knife)
              const [b, s] = splitName(row.name)
              return (
                <li
                  key={row.slot}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg border bg-card/70 p-1.5 pr-2.5",
                    row.trying && "border-primary bg-primary/10"
                  )}
                  style={{ boxShadow: `inset 2px 0 0 ${c}` }}
                >
                  <div
                    className="relative h-[42px] w-[56px] shrink-0 rounded-md"
                    style={stage(c)}
                  >
                    <GameImage
                      key={row.id}
                      id={row.id}
                      weapon={row.weapon}
                      alt=""
                      eager
                      className="absolute inset-0 h-full w-full p-0.5"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] text-muted-foreground">
                      {row.slot === "knife"
                        ? "Cuchillo"
                        : row.knife || row.slot === "gloves"
                          ? `★ ${b}`
                          : b}
                    </p>
                    <p className="truncate text-[13px] font-semibold">
                      {s ?? b}
                    </p>
                  </div>
                  {row.trying && onClear ? (
                    <button
                      type="button"
                      onClick={onClear}
                      className="shrink-0 rounded bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground"
                    >
                      Probando
                    </button>
                  ) : (
                    row.wear != null && (
                      <span className="shrink-0 font-mono text-[10px] text-muted-foreground tabular-nums">
                        {row.wear.toFixed(3)}
                      </span>
                    )
                  )}
                </li>
              )
            })}
            {!paged && rows.length > limit && (
              <li className="text-[11px] text-muted-foreground">
                y {rows.length - limit} más
              </li>
            )}
          </ul>
        )}
        {paged && pages > 1 && (
          <Pager
            page={page}
            pages={pages}
            busy={false}
            onPage={setPage}
            className="justify-center"
          />
        )}
      </div>
    </div>
  )
}
