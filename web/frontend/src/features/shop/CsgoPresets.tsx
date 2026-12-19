import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { cn } from "cn"
import { BookmarkPlusIcon, CoinsIcon, LockIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { errorMessage } from "@/api/errors"
import { useMe } from "@/auth/queries"
import { InfoTip } from "@/components/brand/InfoTip"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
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
import { Label } from "@/components/ui/label"

import { priceChanged, useBuy } from "./api"
import { GameImage, num, stage } from "./CsgoParts"
import {
  isKnifeClass,
  loadoutOptions,
  presetsOptions,
  rarityColor,
  splitName,
  useApplyPreset,
  useDeletePreset,
  useRenamePreset,
  useSavePreset,
  type Preset,
  type PresetItem,
} from "./csgo"
import type { Points } from "./types"

// Los presets de CS:GO (replanteo 188, bitácora 2026-12-14-csgo-inventario-en-perfil): siendo VIP, hasta 10 equipos
// guardados, copiados del perfil de otro jugador o el tuyo. Usar uno pone lo que tienes y lista lo que falta, con su precio:
// copiar no regala nada.

const NAME_MAX = 40

/** El nombre de un preset nuevo o al renombrarlo. */
export function PresetNameDialog({
  open,
  onOpenChange,
  title,
  description,
  initial,
  busy,
  submit,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  initial: string
  busy: boolean
  submit: string
  onSubmit: (name: string) => void
}) {
  const [name, setName] = useState(initial)
  const clean = name.trim()
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (o) setName(initial)
        onOpenChange(o)
      }}
    >
      <DialogContent className="sm:max-w-md">
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (clean) onSubmit(clean)
          }}
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="preset-name" className="flex items-center gap-1">
              Nombre del preset
              <InfoTip>
                Para reconocerlo en tu lista de presets (en Inventario, con
                CS:GO elegido arriba). Hasta {NAME_MAX} caracteres.
              </InfoTip>
            </Label>
            <Input
              id="preset-name"
              value={name}
              maxLength={NAME_MAX}
              autoFocus
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={!clean || busy}>
              {submit}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** Una miniatura de un artículo del preset: apagada si no lo tienes. */
function Thumb({
  item,
  size = "md",
}: {
  item: PresetItem
  size?: "sm" | "md"
}) {
  const knife = item.kind === "knife" || isKnifeClass(item.weapon)
  const c = rarityColor(item.rarity, knife)
  return (
    <div
      title={`${item.name}${item.usable ? "" : " (no lo tienes)"}`}
      className={cn(
        "relative shrink-0 rounded-md border",
        size === "md" ? "h-[42px] w-[56px]" : "size-8",
        !item.usable && "opacity-45 grayscale-[.6]"
      )}
      style={{ ...stage(c), boxShadow: `inset 0 -2px 0 ${c}` }}
    >
      <GameImage
        id={item.id}
        weapon={item.weapon || null}
        alt=""
        className="absolute inset-0 h-full w-full p-0.5"
      />
      {!item.usable && (
        <LockIcon
          aria-hidden
          className="absolute right-0.5 bottom-0.5 size-3 text-muted-foreground"
        />
      )}
    </div>
  )
}

/** Todo lo de un preset (artículos y stickers), sin repetir. */
function allItems(p: Preset): PresetItem[] {
  const by = new Map<string, PresetItem>()
  for (const e of p.items) {
    by.set(e.item.id, e.item)
    for (const s of e.stickers) by.set(s.item.id, s.item)
  }
  return [...by.values()]
}

/** Lo que falta para usar un preset tal cual, con "Comprar" en cada cosa. */
function MissingDialog({
  missing,
  onClose,
  onRetry,
  points,
  retrying,
}: {
  missing: PresetItem[] | null
  onClose: () => void
  onRetry: () => void
  points?: Points
  retrying: boolean
}) {
  const buy = useBuy()
  const [bought, setBought] = useState<Set<string>>(new Set())
  const left = (missing ?? []).filter((m) => !bought.has(m.id))
  const total = left.reduce((n, m) => n + (m.cost ?? 0), 0)
  const balance = points?.points.balance ?? 0
  return (
    <Dialog
      open={!!missing}
      onOpenChange={(o) => {
        if (!o) {
          setBought(new Set())
          onClose()
        }
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Lo que te falta de este preset</DialogTitle>
          <DialogDescription>
            Ya te pusimos lo que tienes. Esto se compra aparte, con puntos; al
            terminar, toca «Usar otra vez».
          </DialogDescription>
        </DialogHeader>
        {left.length === 0 ? (
          <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
            Ya tienes todo. Toca «Usar otra vez» para ponértelo.
          </p>
        ) : (
          <ul
            aria-label="Lo que falta"
            className="flex max-h-[50svh] flex-col gap-1.5 overflow-y-auto"
          >
            {left.map((m) => {
              const [b, s] = splitName(m.name)
              const can = m.cost != null && m.cost <= balance
              return (
                <li
                  key={m.id}
                  className="flex items-center gap-2.5 rounded-lg border bg-card/70 p-1.5 pr-2"
                >
                  <Thumb item={{ ...m, usable: true }} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] text-muted-foreground">
                      {m.kind === "sticker" ? "Sticker" : b}
                    </p>
                    <p className="truncate text-[13px] font-semibold">
                      {s ?? b}
                    </p>
                  </div>
                  {m.cost == null ? (
                    <span className="text-[11px] text-muted-foreground">
                      Ya no está a la venta
                    </span>
                  ) : m.owned ? (
                    <span className="text-[11px] text-muted-foreground">
                      Lo tienes, pero no lo puedes usar
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      disabled={!can || buy.isPending}
                      title={can ? undefined : "No te alcanzan los puntos"}
                      onClick={() =>
                        buy.mutate(
                          { id: m.id, price: m.cost! },
                          {
                            onSuccess: () => {
                              setBought((x) => new Set(x).add(m.id))
                              toast.success(`Compraste ${m.name}`)
                            },
                            onError: (e) => {
                              toast.error(errorMessage(e))
                              // Con los precios de ahora.
                              if (priceChanged(e)) onRetry()
                            },
                          }
                        )
                      }
                    >
                      <CoinsIcon aria-hidden className="size-3.5" />
                      {m.cost_before != null && (
                        <s className="text-[11px] font-normal opacity-70">
                          {num(m.cost_before)}
                        </s>
                      )}
                      {num(m.cost)}
                    </Button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
        <p className="text-xs text-muted-foreground">
          Te quedan {num(balance)} puntos
          {left.length > 0 && <> · Todo junto: {num(total)}</>}
        </p>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              setBought(new Set())
              onClose()
            }}
          >
            Cerrar
          </Button>
          <Button disabled={retrying || bought.size === 0} onClick={onRetry}>
            Usar otra vez
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Tus presets, en Inventario con CS:GO elegido. */
export function CsgoPresets({
  points,
  onVip,
}: {
  points?: Points
  onVip: () => void
}) {
  const me = useMe().data
  const q = useQuery({ ...presetsOptions(), enabled: !!me })
  const loadout = useQuery({ ...loadoutOptions, enabled: !!me })
  const save = useSavePreset()
  const rename = useRenamePreset()
  const del = useDeletePreset()
  const apply = useApplyPreset()
  const [creating, setCreating] = useState(false)
  const [renaming, setRenaming] = useState<Preset | null>(null)
  const [deleting, setDeleting] = useState<Preset | null>(null)
  const [missing, setMissing] = useState<{
    preset: Preset
    items: PresetItem[]
  } | null>(null)

  if (!me || !q.data) return null
  const { items, total, max, vip } = q.data
  const full = total >= max
  const wearing = (loadout.data?.items.length ?? 0) > 0

  const use = (p: Preset) =>
    apply.mutate(p.id, {
      onSuccess: (r) => {
        if (r.missing.length) {
          setMissing({ preset: p, items: r.missing })
          if (r.applied)
            toast.success(`Te pusimos lo que tienes de «${p.name}»`)
        } else {
          setMissing(null)
          toast.success(
            `Listo: tienes puesto «${p.name}». Se ve desde la próxima ronda.`
          )
        }
      },
      onError: (e) => toast.error(errorMessage(e)),
    })

  return (
    <section
      aria-labelledby="presets-title"
      className="flex flex-col gap-3 rounded-xl border p-4"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h3
          id="presets-title"
          className="flex items-center gap-1.5 text-sm font-semibold"
        >
          Presets
          <span className="rounded-full bg-muted px-1.5 font-mono text-[11px] text-muted-foreground tabular-nums">
            {total} de {max}
          </span>
          <InfoTip label="Qué son los presets">
            Equipos guardados: cuchillo, guantes, skins, desgaste, semilla,
            stickers y nombre. Cópialos del perfil de cualquier jugador (pestaña
            Inventario, con el juego CS:GO elegido) o guarda el tuyo. Usar uno
            te pone lo que tienes; lo demás se compra aparte. Son para VIP.
          </InfoTip>
        </h3>
        {vip ? (
          <Button
            size="sm"
            variant="outline"
            className="ml-auto"
            disabled={full || !wearing || save.isPending}
            title={
              full
                ? "Ya tienes 10: borra uno para guardar otro"
                : !wearing
                  ? "No tienes nada puesto"
                  : undefined
            }
            onClick={() => setCreating(true)}
          >
            <BookmarkPlusIcon aria-hidden className="size-3.5" />
            Guardar lo que tengo puesto
          </Button>
        ) : (
          <Button size="sm" className="ml-auto" onClick={onVip}>
            Hazte VIP para usar presets
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed p-4 text-xs text-muted-foreground">
          No tienes presets. Abre el perfil de un jugador, elige CS:GO arriba y,
          en la pestaña Inventario, toca «Copiar como preset».
        </p>
      ) : (
        <ul aria-label="Tus presets" className="grid gap-2 md:grid-cols-2">
          {items.map((p) => {
            const all = allItems(p)
            const have = all.filter((i) => i.usable).length
            return (
              <li
                key={p.id}
                className="flex flex-col gap-2 rounded-lg border bg-card/70 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{p.name}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {p.source ? (
                      <>
                        Copiado de{" "}
                        <Link
                          to="/player/$nick"
                          params={{ nick: p.source.nick }}
                          search={{ tab: "inventario" }}
                          className="underline-offset-2 hover:underline"
                        >
                          {p.source.nick}
                        </Link>
                      </>
                    ) : (
                      "Tu equipo"
                    )}{" "}
                    · Tienes {have} de {all.length}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1">
                  {p.items.map((e) => (
                    <Thumb key={e.slot} item={e.item} />
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {vip && (
                    <>
                      <Button
                        size="sm"
                        disabled={apply.isPending}
                        onClick={() => use(p)}
                      >
                        Usar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setRenaming(p)}
                      >
                        Renombrar
                      </Button>
                    </>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive"
                    onClick={() => setDeleting(p)}
                  >
                    Borrar
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <PresetNameDialog
        open={creating}
        onOpenChange={setCreating}
        title="Guardar lo que tienes puesto"
        description="Se guarda tu cuchillo, tus guantes y tus skins (con desgaste, semilla, stickers y nombre) para volver a ponértelo cuando quieras."
        initial="Mi equipo"
        busy={save.isPending}
        submit="Guardar"
        onSubmit={(name) =>
          save.mutate(
            { name },
            {
              onSuccess: () => {
                setCreating(false)
                toast.success("Guardado en tus presets")
              },
              onError: (e) => toast.error(errorMessage(e)),
            }
          )
        }
      />
      <PresetNameDialog
        key={renaming?.id}
        open={!!renaming}
        onOpenChange={(o) => !o && setRenaming(null)}
        title="Renombrar el preset"
        description="Solo cambia el nombre: lo guardado queda igual."
        initial={renaming?.name ?? ""}
        busy={rename.isPending}
        submit="Renombrar"
        onSubmit={(name) =>
          renaming &&
          rename.mutate(
            { id: renaming.id, name },
            {
              onSuccess: () => setRenaming(null),
              onError: (e) => toast.error(errorMessage(e)),
            }
          )
        }
      />
      <AlertDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Borrar «{deleting?.name}»?</AlertDialogTitle>
            <AlertDialogDescription>
              Se borra el preset; lo que compraste y lo que tienes puesto no
              cambian.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={del.isPending}
              onClick={() =>
                deleting &&
                del.mutate(deleting.id, {
                  onSuccess: () => toast.success("Preset borrado"),
                  onError: (e) => toast.error(errorMessage(e)),
                })
              }
            >
              Borrar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <MissingDialog
        missing={missing?.items ?? null}
        points={points}
        retrying={apply.isPending}
        onClose={() => setMissing(null)}
        onRetry={() => missing && use(missing.preset)}
      />
    </section>
  )
}
