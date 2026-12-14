import { useQuery } from "@tanstack/react-query"
import { cn } from "cn"
import { BanIcon } from "lucide-react"
import { useState } from "react"
import { z } from "zod"

import {
  canBanPermanent,
  canSeeSupportActivity,
  isSupportOnly,
} from "@/auth/permissions"
import { useMe } from "@/auth/queries"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { SelectButton } from "@/components/data-table/DataTable"
import {
  useServerTable,
  type DataColumn,
} from "@/components/data-table/useServerTable"
import { serverStatusOptions } from "@/features/public/api/queries"
import { apiMmSource } from "@/features/matchmaking/apiSource"
import { ReportsPanel } from "@/features/matchmaking/admin/ReportsPanel"
import { SanctionsPanel } from "@/features/matchmaking/admin/SanctionsPanel"
import {
  adminBansOptions,
  adminPenaltiesOptions,
  adminReportsOptions,
} from "@/features/matchmaking/queries"
import { MmSourceContext } from "@/features/matchmaking/source"
import { SearchBox } from "@/components/brand/SearchBox"
import {
  gameLabel,
  inGame,
  scopeLabel,
  useGame,
} from "@/features/shell/lib/game"
import { BAN_REASONS } from "../lib/ban-reasons"
import { fmtDate, fmtDateTime } from "../../lib/format"
import {
  AdminHeader,
  AdminTable,
  AdminTabs,
  Chip,
  PickHint,
  SplitLayout,
} from "../../components/ui"
import { BanDialog } from "../components/BanDialog"
import { BanPanel } from "../components/BanPanel"
import { ServerIpBansPanel } from "../components/ServerIpBansPanel"
import { ConnBlocksPanel } from "../components/ConnBlocksPanel"
import { SupportActivityPanel } from "../components/SupportActivityPanel"
import {
  CommentReportsPanel,
  useOpenCommentReports,
} from "../components/CommentReportsPanel"
import {
  TierlistReportsPanel,
  useOpenTierlistReports,
} from "../components/TierlistReportsPanel"
import {
  MediaReportsPanel,
  useOpenMediaReports,
} from "../components/MediaReportsPanel"
import {
  BAN_STATUS,
  banLabel,
  banOrigin,
  banRemaining,
  supportLimitsText,
} from "../lib/bans"
import {
  BANS_PER,
  banCountOptions,
  banLimitsOptions,
  banPerson,
  bansOptions,
  personBansOptions,
} from "../api/queries"
import type { Ban, BanFilters, BanStatus } from "../types"
import { banSearchSchema, STATUS_TABS } from "../lib/search"

type StatusTab = (typeof STATUS_TABS)[number]
export type BanSearch = z.infer<typeof banSearchSchema>

const ALL = "all"

const BAN_COLUMNS: DataColumn<Ban>[] = [
  {
    id: "player",
    header: "Jugador",
    headClassName: "pl-4",
    cellClassName: "py-1.5 pl-2",
    cell: ({ row: { original: b } }) => (
      <SelectButton>
        <span
          className={cn(
            "font-semibold break-all",
            !b.player && !b.nick && "font-mono text-[13px] font-normal"
          )}
        >
          {banLabel(b)}
        </span>
        <span className="text-xs text-muted-foreground">
          {b.player ? "Ficha" : "SteamID sin ficha"}
        </span>
        {b.game === null && <Chip tone="primary">{scopeLabel(null)}</Chip>}
      </SelectButton>
    ),
  },
  {
    id: "reason",
    header: "Motivo",
    cellClassName: "max-w-[280px] py-3 whitespace-normal",
    cell: ({ row: { original: b } }) => {
      if (!b.reason_code) return b.reason
      const label = BAN_REASONS[b.reason_code].label
      return (
        <span className="flex flex-col gap-1">
          <Badge variant="soft" className="w-fit">
            {label}
          </Badge>
          {b.description && (
            <span className="text-xs text-muted-foreground">
              {b.description}
            </span>
          )}
        </span>
      )
    },
  },
  {
    id: "expires",
    header: "Vence",
    cellClassName: "py-3 whitespace-nowrap",
    cell: ({ row: { original: b } }) => {
      return (
        <span className="flex flex-col gap-0.5">
          <span className={cn(b.permanent && "font-semibold text-destructive")}>
            {b.permanent ? "Permanente" : fmtDateTime(b.expires_at)}
          </span>
          <span className="text-xs text-muted-foreground">
            {b.status === "active" && !b.permanent && b.expires_at
              ? banRemaining(b.expires_at)
              : b.status === "lifted" && b.lifted
                ? `${b.lifted.replaced_by ? "Reemplazado" : "Levantado"} el ${fmtDate(b.lifted.at)}`
                : `Desde ${fmtDate(b.created_at)}`}
          </span>
        </span>
      )
    },
  },
  {
    id: "origin",
    header: "Origen",
    cellClassName: "py-3",
    cell: ({ row }) => {
      const origin = banOrigin(row.original)
      return (
        <span className="flex flex-col items-start gap-1">
          <Chip tone={origin.tone}>{origin.label}</Chip>
          <span className="text-xs text-muted-foreground">{origin.by}</span>
        </span>
      )
    },
  },
]

// En "Todos" se suma el estado de cada baneo.
const BAN_COLUMNS_ALL: DataColumn<Ban>[] = [
  ...BAN_COLUMNS,
  {
    id: "status",
    header: "Estado",
    cellClassName: "py-3",
    cell: ({ row }) => {
      const st = BAN_STATUS[row.original.status]
      return <Chip tone={st.tone}>{st.label}</Chip>
    },
  },
]

export function AdminBansPage({
  search,
  onSearch,
}: {
  search: BanSearch
  /** Cambia parte de la búsqueda; `undefined` borra el filtro. */
  onSearch: (patch: Partial<BanSearch>) => void
}) {
  const me = useMe().data
  // Todo lo de esta página es del juego elegido arriba (replanteo 183), salvo lo de los perfiles, que son compartidos.
  const game = useGame()
  const role = me?.role ?? "user"
  const canPermanent = canBanPermanent(role)
  // Soporte (replanteo 117): banea por minutos, solo toca sus baneos y no ve las exclusiones del matchmaking.
  const support = isSupportOnly(role)
  const supportUserId = support ? me?.id : undefined
  const seesActivity = canSeeSupportActivity(role)
  const asked: StatusTab = search.status ?? "active"
  const tab: StatusTab =
    (asked === "support" && !seesActivity) ||
    (asked === "ips" && !canPermanent) ||
    (asked === "players" && support)
      ? "active"
      : asked
  const status: BanStatus | undefined =
    tab === "all" ||
    tab === "mm" ||
    tab === "players" ||
    tab === "comments" ||
    tab === "tierlists" ||
    tab === "images" ||
    tab === "ips" ||
    tab === "conn" ||
    tab === "support"
      ? undefined
      : tab
  const page = search.page ?? 1
  const servers = (useQuery(serverStatusOptions).data?.servers ?? []).filter(
    (s) => s.game === game
  )
  const filters: BanFilters = {
    game,
    source: search.source,
    // Al cambiar de juego, el filtro por un servidor del otro no cuenta.
    server: servers.some((s) => s.id === search.server)
      ? search.server
      : undefined,
    q: search.q,
    sort: search.sort ?? "recent",
  }
  // Cambiar un filtro vuelve a la primera página.
  const filter = (patch: Partial<BanSearch>) =>
    onSearch({ ...patch, page: undefined })

  const list = useQuery(bansOptions(status, filters, page))
  const table = useServerTable({
    columns: tab === "all" ? BAN_COLUMNS_ALL : BAN_COLUMNS,
    data: list.data?.items,
    total: list.data?.total,
    page,
    per: BANS_PER,
    onPage: (p) => onSearch({ page: p === 1 ? undefined : p }),
    getRowId: (b) => b.id,
  })
  const counts = {
    active: useQuery(banCountOptions("active", filters)).data,
    expired: useQuery(banCountOptions("expired", filters)).data,
    lifted: useQuery(banCountOptions("lifted", filters)).data,
  }
  const mmPenalties = useQuery(adminPenaltiesOptions(apiMmSource, game)).data
  const mmBans = useQuery({
    ...adminBansOptions(apiMmSource, game),
    enabled: !support,
  }).data
  const mmCount = support
    ? mmPenalties?.length
    : mmPenalties && mmBans
      ? mmPenalties.length + mmBans.length
      : undefined
  // (replanteo 176) Reportes de jugadores pendientes: moderadores y admins, no el soporte.
  const openPlayers = useQuery({
    ...adminReportsOptions(apiMmSource, game),
    enabled: !support,
  }).data?.filter((r) => r.status === "pending").length
  const openComments = useOpenCommentReports()
  const openTierlists = useOpenTierlistReports()
  const openImages = useOpenMediaReports()
  const [banning, setBanning] = useState(false)
  const supportLimits = useQuery(banLimitsOptions(support))

  // El baneo elegido sale de la lista, del historial de esa persona o del último que se abrió
  // (la API no tiene GET /bans/{id}).
  const [picked, setPicked] = useState<Ban | null>(null)
  const fromList = list.data?.items.find((b) => b.id === search.ban)
  const base =
    fromList ??
    (picked?.id === search.ban && inGame(game)(picked) ? picked : null)
  const history = useQuery(
    personBansOptions(base ? banPerson(base) : null, game)
  )
  const selected =
    fromList ?? history.data?.items.find((b) => b.id === search.ban) ?? base

  const open = (b: Ban | string) => {
    if (typeof b === "string") {
      onSearch({ ban: b })
      return
    }
    setPicked(b)
    onSearch({ ban: b.id })
  }

  return (
    <section className="flex flex-col gap-5">
      <AdminHeader
        title="Baneos"
        subtitle={`Los que valen en los servidores de ${gameLabel(game)}. Entran los que se ponen desde la web${game === "v34" ? ", los !ban del juego y los importados de los servidores viejos" : " y los !ban del juego"}.`}
        action={
          <Button
            size="md"
            className="bg-destructive text-white hover:bg-destructive/90"
            onClick={() => setBanning(true)}
          >
            <BanIcon aria-hidden />
            Banear
          </Button>
        }
      />
      {support ? (
        <Alert>
          <AlertDescription>
            Entras como soporte: baneas por minutos
            {supportLimits.data
              ? `, ${supportLimitsText(supportLimits.data)}, `
              : " "}
            a quien no esté baneado. Los límites los fija un admin. Solo cambias
            o levantas los baneos que pusiste tú. Para algo más largo, pásale el
            caso a un moderador.
          </AlertDescription>
        </Alert>
      ) : (
        !canPermanent && (
          <Alert>
            <AlertDescription>
              Entras como moderador: puedes banear, cambiar o levantar cualquier
              baneo que no sea permanente. Los permanentes son de los admins.
            </AlertDescription>
          </Alert>
        )
      )}

      <AdminTabs
        label="Estado de los baneos"
        value={tab}
        onChange={(t) =>
          filter({ status: t === "active" ? undefined : t, ban: undefined })
        }
        tabs={[
          { key: "active", label: "Activos", badge: counts.active },
          { key: "expired", label: "Vencidos", badge: counts.expired },
          { key: "lifted", label: "Levantados", badge: counts.lifted },
          {
            key: "all",
            label: "Todos",
            badge:
              counts.active !== undefined &&
              counts.expired !== undefined &&
              counts.lifted !== undefined
                ? counts.active + counts.expired + counts.lifted
                : undefined,
          },
          { key: "mm", label: "Matchmaking", badge: mmCount },
          ...(support
            ? []
            : [
                {
                  key: "players" as const,
                  label: "Jugadores",
                  badge: openPlayers,
                },
              ]),
          { key: "comments", label: "Comentarios", badge: openComments },
          { key: "tierlists", label: "Tierlists", badge: openTierlists },
          { key: "images", label: "Imágenes", badge: openImages },
          // Las IPs solo las ven los admins
          ...(canPermanent
            ? [{ key: "ips" as const, label: "IPs sin ficha" }]
            : []),
          { key: "conn", label: "Bloqueos por reconexión" },
          ...(seesActivity
            ? [{ key: "support" as const, label: "Actividad del soporte" }]
            : []),
        ]}
      />

      {tab === "support" ? (
        <SupportActivityPanel canEditLimits={canPermanent} />
      ) : tab === "players" ? (
        <MmSourceContext value={apiMmSource}>
          <ReportsPanel game={game} />
        </MmSourceContext>
      ) : tab === "comments" ? (
        <CommentReportsPanel />
      ) : tab === "tierlists" ? (
        <TierlistReportsPanel />
      ) : tab === "images" ? (
        <MediaReportsPanel />
      ) : tab === "ips" ? (
        <ServerIpBansPanel />
      ) : tab === "conn" ? (
        <ConnBlocksPanel key={game} game={game} servers={servers} />
      ) : tab === "mm" ? (
        <MmSourceContext value={apiMmSource}>
          <p className="text-[13px] leading-relaxed text-muted-foreground">
            {support
              ? "Lo que deja a alguien sin buscar partida, sin tocar los servidores: las sanciones que pone la cola sola. Las exclusiones que se ponen al resolver un reporte son de los moderadores."
              : "Lo que deja a alguien sin buscar partida, sin tocar los servidores: las sanciones que pone la cola sola y las exclusiones que se ponen al resolver un reporte."}
          </p>
          <SanctionsPanel game={game} showBans={!support} />
        </MmSourceContext>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <SearchBox
              value={search.q}
              label="Buscar baneos"
              placeholder="Nick, motivo o SteamID"
              onChange={(q) => filter({ q })}
            />
            <FilterSelect
              label="Origen"
              value={search.source ?? ALL}
              onChange={(v) =>
                filter({ source: v === ALL ? undefined : (v as Ban["source"]) })
              }
              options={[
                { value: ALL, label: "Todos" },
                { value: "web", label: "Web" },
                { value: "server", label: "Juego (!ban)" },
                { value: "import", label: "Importados" },
                { value: "anticheat", label: "Anticheat" },
                { value: "evasion", label: "Evasión" },
              ]}
            />
            <FilterSelect
              label="Servidor"
              value={filters.server ?? ALL}
              onChange={(v) => filter({ server: v === ALL ? undefined : v })}
              options={[
                { value: ALL, label: "Todos" },
                ...servers.map((s) => ({ value: s.id, label: s.name })),
              ]}
            />
            <FilterSelect
              className="sm:ml-auto"
              label="Orden"
              value={filters.sort}
              onChange={(v) =>
                filter({ sort: v === "soon" ? "soon" : undefined })
              }
              options={[
                { value: "recent", label: "Más recientes" },
                { value: "soon", label: "Vencen antes" },
              ]}
            />
          </div>

          <SplitLayout
            asideLabel="Detalle del baneo"
            focusKey={search.ban}
            main={
              <AdminTable
                table={table}
                query={list}
                className="min-w-[700px]"
                empty="Ningún baneo con esos filtros."
                rowClassName={() => "align-top"}
                selection={{
                  isSelected: (b) => b.id === search.ban,
                  onSelect: open,
                }}
              />
            }
            aside={
              <>
                {selected ? (
                  <BanPanel
                    key={selected.id}
                    ban={selected}
                    others={history.data?.items}
                    canPermanent={canPermanent}
                    supportUserId={supportUserId}
                    onClose={() => onSearch({ ban: undefined })}
                    onPick={open}
                    onChanged={open}
                  />
                ) : (
                  <PickHint
                    title="Elige un baneo"
                    text="Acá ves quién lo puso y dónde, si se levantó o lo reemplazó otro, y los demás baneos de esa persona."
                  />
                )}
                <p className="rounded-lg bg-muted px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
                  El baneo lo saca de la cola del matchmaking, no lo deja volver
                  a buscar partida y vale en los servidores de {gameLabel(game)}
                  , o de todos los juegos si lo dice. Si está jugando, el
                  servidor lo echa en 5 minutos como mucho.
                </p>
              </>
            }
          />
        </>
      )}

      {banning && (
        <BanDialog
          canPermanent={canPermanent}
          support={support}
          accounts={canPermanent}
          onClose={() => setBanning(false)}
          onSaved={(b) => {
            setPicked(b)
            onSearch({ status: undefined, page: undefined, ban: b.id })
          }}
        />
      )}
    </section>
  )
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (v: string) => void
  className?: string
}) {
  return (
    <span
      className={cn(
        "flex items-center gap-2 text-[13px] text-muted-foreground",
        className
      )}
    >
      {label}
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label} className="h-9 w-[150px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </span>
  )
}
