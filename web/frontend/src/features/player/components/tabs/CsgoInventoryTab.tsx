import { useQuery } from "@tanstack/react-query"
import { Link, useNavigate } from "@tanstack/react-router"
import { cn } from "cn"
import { BookmarkPlusIcon, EyeOffIcon, PackageIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { errorMessage } from "@/api/errors"
import { useMe } from "@/auth/queries"
import { EmptyState } from "@/components/brand/EmptyState"
import { InfoTip } from "@/components/brand/InfoTip"
import { Segmented } from "@/components/brand/Segmented"
import { Button, buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import {
  GameImage,
  LoadoutShowcase,
  Pager,
  num,
  rowOf,
  stage,
} from "@/features/shop/CsgoParts"
import { PresetNameDialog } from "@/features/shop/CsgoPresets"
import {
  RARITY,
  STICKER_RARITY,
  isKnifeClass,
  playerInventoryOptions,
  presetsOptions,
  rarityColor,
  splitName,
  useSavePreset,
  useSetInventoryVisibility,
  type GameKind,
  type InventoryItem,
} from "@/features/shop/csgo"
import { VipDialog } from "@/features/vip/VipDialog"

// Pestaña Inventario del perfil, solo con el juego CS:GO elegido (replanteo 188, bitácora
// 2026-12-14-csgo-inventario-en-perfil): lo que tiene puesto (lo que se le ve en el juego) y todo lo que compró, de a
// páginas. Los VIP lo copian como preset; el dueño lo puede ocultar.

const PER = 30
const PER_WORN = 10
const KINDS: { value: GameKind; label: string }[] = [
  { value: "skin", label: "Skins" },
  { value: "knife", label: "Cuchillos" },
  { value: "glove", label: "Guantes" },
  { value: "sticker", label: "Stickers" },
]

function ItemCard({ i }: { i: InventoryItem }) {
  const knife = i.kind === "knife" || isKnifeClass(i.weapon)
  const c = rarityColor(i.rarity, knife)
  const label =
    i.kind === "sticker"
      ? STICKER_RARITY[i.rarity ?? ""]
      : i.rarity
        ? RARITY[i.rarity]?.label
        : "★ Cuchillo"
  const [base, skin] = splitName(i.name)
  return (
    <li
      className={cn(
        "relative flex flex-col overflow-hidden rounded-lg border bg-card/70",
        !i.usable && "opacity-60"
      )}
      style={{ boxShadow: `inset 0 -2px 0 ${c}` }}
    >
      <div className="relative aspect-[4/3]" style={stage(c)}>
        <GameImage
          id={i.id}
          weapon={i.weapon || null}
          alt={i.name}
          className="absolute inset-0 h-full w-full p-2"
        />
        <div className="absolute top-1.5 left-1.5 flex flex-col items-start gap-1">
          {i.equipped && (
            <span className="rounded bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
              Puesto
            </span>
          )}
          {i.stattrak && (
            <span className="rounded bg-[#cf6a32] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
              StatTrak™ {num(i.kills)}
            </span>
          )}
        </div>
        {i.stickers.length > 0 && (
          <ul
            aria-label="Stickers"
            className="absolute right-1.5 bottom-1.5 flex gap-0.5"
          >
            {i.stickers.map((st) => (
              <li
                key={st.pos}
                title={st.name}
                className="size-6 rounded bg-background/55 p-0.5"
              >
                <GameImage
                  id={st.id}
                  weapon={null}
                  alt={st.name}
                  className="h-full w-full"
                />
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-0.5 p-2">
        <p className="truncate text-[11px]" style={{ color: c }}>
          {label ?? ""}
        </p>
        <p className="truncate text-[13px] font-semibold" title={i.name}>
          {i.kind === "sticker" ? i.name : (skin ?? base)}
        </p>
        <p className="truncate text-[11px] text-muted-foreground">
          {i.name_tag
            ? `“${i.name_tag}”`
            : i.kind === "skin" || i.kind === "glove"
              ? knife || i.kind === "glove"
                ? `★ ${base}`
                : base
              : " "}
        </p>
        {!i.usable && (
          <p className="text-[10px] text-muted-foreground">
            Sin VIP no se ve en el juego
          </p>
        )}
      </div>
    </li>
  )
}

export function CsgoInventory({
  playerId,
  alias,
}: {
  playerId: string
  alias: string
}) {
  const me = useMe().data
  const navigate = useNavigate()
  const [kind, setKind] = useState<GameKind>("skin")
  const [page, setPage] = useState(1)
  const q = useQuery(playerInventoryOptions(playerId, kind, page, PER))
  const presets = useQuery({ ...presetsOptions(), enabled: !!me })
  const visibility = useSetInventoryVisibility()
  const save = useSavePreset()
  const [naming, setNaming] = useState(false)
  const [vipOpen, setVipOpen] = useState(false)

  if (q.isPending)
    return (
      <div aria-busy className="flex flex-col gap-4 pt-4">
        <Skeleton className="h-[240px] rounded-xl" />
        <Skeleton className="h-[320px] rounded-xl" />
      </div>
    )
  if (q.isError)
    return (
      <p className="pt-4 text-sm text-muted-foreground">
        {errorMessage(q.error)}
      </p>
    )
  const inv = q.data
  if (!inv.account)
    return (
      <EmptyState icon={PackageIcon} title="Sin inventario" className="mt-4">
        Este jugador no tiene una cuenta en la web, así que no tiene inventario
        de CS:GO.
      </EmptyState>
    )
  if (inv.hidden)
    return (
      <EmptyState icon={EyeOffIcon} title="Inventario oculto" className="mt-4">
        {alias} ocultó su inventario de CS:GO.
      </EmptyState>
    )

  const rows = inv.loadout.map(rowOf)
  const pages = Math.max(1, Math.ceil(inv.total / PER))
  const vip = !!presets.data?.vip
  const full = !!presets.data && presets.data.total >= presets.data.max
  const name = inv.mine ? "Mi equipo" : `El de ${alias}`.slice(0, 40)

  return (
    <div className="flex flex-col gap-4 pt-4">
      {inv.mine && (
        <label className="flex items-center gap-3 rounded-xl border p-3 text-sm">
          <Switch
            checked={inv.public}
            disabled={visibility.isPending}
            onCheckedChange={(on) =>
              visibility.mutate(
                { public: on },
                {
                  onSuccess: () =>
                    toast.success(
                      on
                        ? "Tu inventario se ve en tu perfil"
                        : "Ocultaste tu inventario"
                    ),
                  onError: (e) => toast.error(errorMessage(e)),
                }
              )
            }
          />
          <span className="flex-1">Mostrar mi inventario en el perfil</span>
          <InfoTip>
            Encendido, cualquiera (también sin sesión) ve lo que tienes puesto y
            lo que compraste de CS:GO, y los VIP pueden copiar tu equipo como
            preset. Apagado, solo lo ves tú.
          </InfoTip>
        </label>
      )}

      <section
        aria-labelledby="inv-puesto"
        className="flex flex-col gap-3 rounded-xl border p-4"
      >
        <div className="flex flex-wrap items-center gap-2">
          <h3 id="inv-puesto" className="text-sm font-semibold">
            {inv.mine ? "Lo que tienes puesto" : "Lo que tiene puesto"}
          </h3>
          <span className="text-xs text-muted-foreground">
            Como se ve en los servidores de CS:GO
          </span>
          {me && rows.length > 0 && (
            <div className="ml-auto">
              {!presets.data ? null : vip ? (
                <Button
                  size="sm"
                  disabled={full || save.isPending}
                  title={
                    full
                      ? "Ya tienes 10: borra uno para guardar otro"
                      : undefined
                  }
                  onClick={() => setNaming(true)}
                >
                  <BookmarkPlusIcon aria-hidden className="size-3.5" />
                  {inv.mine ? "Guardar como preset" : "Copiar como preset"}
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setVipOpen(true)}
                >
                  Hazte VIP para copiarlo
                </Button>
              )}
            </div>
          )}
        </div>
        <LoadoutShowcase
          rows={rows}
          empty={
            inv.mine
              ? "No tienes nada puesto en CS:GO."
              : "No tiene nada puesto en CS:GO: juega con el cuchillo y las armas de siempre."
          }
          title="Equipo"
          listLabel={inv.mine ? "Tu equipo" : `El equipo de ${alias}`}
          limit={PER_WORN}
          paged
        />
      </section>

      <section
        aria-labelledby="inv-todo"
        className="flex flex-col gap-3 rounded-xl border p-4"
      >
        <div className="flex flex-wrap items-center gap-2">
          <h3 id="inv-todo" className="text-sm font-semibold">
            Inventario
          </h3>
          <Segmented
            label="Qué mostrar"
            size="sm"
            value={kind}
            options={KINDS.map((k) => ({
              value: k.value,
              label: `${k.label} (${num(inv.counts[k.value] ?? 0)})`,
            }))}
            onChange={(k) => {
              setKind(k)
              setPage(1)
            }}
            className="ml-auto"
          />
        </div>
        {inv.items.length === 0 ? (
          <p className="rounded-lg border border-dashed p-4 text-xs text-muted-foreground">
            {kind === "skin"
              ? "No tiene skins."
              : kind === "knife"
                ? "No tiene cuchillos."
                : kind === "glove"
                  ? "No tiene guantes."
                  : "No tiene stickers."}
          </p>
        ) : (
          <ul
            aria-label="Lo que tiene"
            className={cn(
              "grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5",
              q.isPlaceholderData && "opacity-60"
            )}
          >
            {inv.items.map((i) => (
              <ItemCard key={i.id} i={i} />
            ))}
          </ul>
        )}
        {pages > 1 && (
          <Pager
            page={page}
            pages={pages}
            busy={q.isFetching}
            onPage={setPage}
            className="justify-center"
          />
        )}
      </section>

      <PresetNameDialog
        open={naming}
        onOpenChange={setNaming}
        title={inv.mine ? "Guardar tu equipo" : `Copiar el equipo de ${alias}`}
        description="Se guardan el cuchillo, los guantes y las skins (con desgaste, semilla, stickers y nombre), sin el StatTrak. Copiar no te da los artículos: al usarlo se pone lo que tienes y ves lo que falta, con su precio."
        initial={name}
        busy={save.isPending}
        submit="Guardar"
        onSubmit={(n) =>
          save.mutate(
            { name: n, ...(inv.mine ? {} : { player: playerId }) },
            {
              onSuccess: () => {
                setNaming(false)
                toast.success("Guardado en tus presets", {
                  description: "Úsalo en Inventario, con CS:GO elegido arriba.",
                  action: {
                    label: "Ir",
                    onClick: () => void navigate({ to: "/inventory" }),
                  },
                })
              },
              onError: (e) => toast.error(errorMessage(e)),
            }
          )
        }
      />
      <VipDialog open={vipOpen} onOpenChange={setVipOpen} />
      {!me && rows.length > 0 && (
        <p className="text-xs text-muted-foreground">
          <Link
            to="/login"
            className={cn(buttonVariants({ variant: "link" }), "h-auto p-0")}
          >
            Inicia sesión
          </Link>{" "}
          para copiar este equipo como preset (siendo VIP).
        </p>
      )}
    </div>
  )
}
