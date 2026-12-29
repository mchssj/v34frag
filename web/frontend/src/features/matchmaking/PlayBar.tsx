import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { cn } from "cn"
import {
  InfoIcon,
  LoaderIcon,
  MegaphoneIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
} from "lucide-react"
import { useState, type ReactNode } from "react"
import { toast } from "sonner"

import { errorMessage } from "@/api/errors"
import { CountryFlag } from "@/components/brand/CountryFlag"
import { LevelBadge } from "@/components/brand/LevelBadge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { SteamLinkDialog } from "@/features/steam/SteamLinkDialog"
import { missingSteam, type MissingSteam } from "@/features/steam/lib"
import { askNotificationPermission, notificationsBlocked } from "./alert"
import { EloMeter } from "./EloMeter"
import {
  fmtClock,
  GAME_LABEL,
  gameOfMode,
  isCountry,
  modeFullLabel,
  modeLabel,
  queueOfGame,
} from "./labels"
import { PrevetoPicker } from "./PrevetoPicker"
import { mmKeys, useMmAction, useMmMutation } from "./queries"
import { useMmSource } from "./source"
import type { InvitePref, MmState } from "./types"
import { useNow } from "./useNow"

// Panel al costado de "Tu equipo": tu ELO, modo, región, invitaciones y buscar partida.

export const ANY_REGION = "any"

export function PlayBar({
  state,
  mode,
  onMode,
  region,
  onRegion,
}: {
  state: MmState
  mode: string
  onMode: (mode: string) => void
  region: string
  onRegion: (region: string) => void
}) {
  const source = useMmSource()
  const join = useMmMutation(() =>
    source.join(mode, region === ANY_REGION ? null : region)
  )
  // CS:GO sin la cuenta de Steam vinculada (replanteo 190): en vez del error, la ventana para vincularla.
  const [noSteam, setNoSteam] = useState<MissingSteam | null>(null)
  const leave = useMmAction(source, "leave")
  const setPref = useMmMutation((p: InvitePref) => source.setInvitePref(p))
  const groupSize = state.party?.members.length ?? 1
  const leader = state.party?.members.find((m) => m.is_leader)
  const follower = groupSize > 1 && !leader?.is_me
  const pending = state.invites.length
  const modeInfo = state.modes.find((m) => m.mode === mode)
  // Varios juegos (replanteo 178): el juego se elige arriba, junto al buscador (useGame); acá, sus modos.
  const game = modeInfo?.game ?? "v34"
  // Solo una cola por cuenta: la de otro juego no se muestra como "Buscando", pero hay que dejarla antes de buscar acá.
  const queue = queueOfGame(state, game)
  const queued = !!queue
  const now = useNow(queued)
  const gameModes = state.modes.filter((m) => (m.game ?? "v34") === game)
  // Los servidores del juego del modo (QA 2026-12-10): con CS:GO elegido no cuentan los de v34.
  const servers = state.servers.by_game
    ? (state.servers.by_game[game] ?? { free: 0, total: 0 })
    : state.servers
  const noServer = servers.free === 0

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-xl border border-border/80 bg-card p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Tu rating</span>
          <span className="text-[10px] font-medium text-muted-foreground">MMR</span>
        </div>
        <EloMeter elo={state.me.elo} level={state.me.level} />
      </div>
      <div className="flex flex-col gap-5">
      <Column title="Modo">
        <Segmented
          label="Modo de juego"
          value={mode}
          options={gameModes.map((m) => ({
            value: m.mode,
            label: modeLabel(m.mode),
            // El grupo tiene que entrar en un equipo del modo.
            disabled: queued || groupSize > m.players_per_team,
          }))}
          onChange={onMode}
        />
        {modeInfo && !modeInfo.affects_elo && (
          <span className="w-full text-right text-xs text-muted-foreground">
            {modeLabel(mode)} no da ELO: sirve para practicar
          </span>
        )}
      </Column>
      <PrevetoPicker preveto={state.preveto} mode={mode} />
      <Column title="Últimas">
        <ul aria-label="Últimos resultados" className="flex gap-1">
          {state.me.recent.map((r, i) => (
            <li
              key={i}
              title={r === "W" ? "Ganada" : "Perdida"}
              className={cn(
                "grid size-5 place-items-center rounded font-mono text-[10px] font-bold",
                r === "W"
                  ? "bg-win/15 text-win"
                  : "bg-destructive/15 text-destructive"
              )}
            >
              {r === "W" ? "G" : "P"}
            </li>
          ))}
        </ul>
      </Column>

      <Column title="Servidor">
        <Select value={region} onValueChange={onRegion} disabled={queued}>
          <SelectTrigger aria-label="Región del servidor" className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY_REGION}>Cualquiera</SelectItem>
            {state.regions.map((r) => (
              <SelectItem key={r} value={r}>
                {isCountry(r) && <CountryFlag country={r} />}
                {r}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Column>

      <Column title="Invitaciones">
        <Segmented
          label="Quién te puede invitar"
          value={state.invites_pref}
          options={[
            { value: "private", label: "Privado" },
            { value: "public", label: "Público" },
          ]}
          onChange={(v) => setPref.mutate(v as InvitePref)}
        />
        <span className="w-full text-right text-xs text-muted-foreground">
          {state.invites_pref === "private"
            ? "Nadie te puede invitar"
            : pending
              ? `${pending} ${pending === 1 ? "invitación" : "invitaciones"}`
              : "No hay invitaciones"}
        </span>
      </Column>

      </div>
      <div className="flex flex-col gap-3 rounded-xl border border-primary/20 bg-card p-4 shadow-sm">
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <QueueInfo
            activity={state.queue_activity}
            searching={state.queue_size}
          />
          {state.active_players} jugadores activos
        </span>
        <span
          className={cn(
            "rounded-md px-2 py-1 text-xs font-medium",
            noServer ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
          )}
        >
          {servers.total === 0
            ? `Todavía no hay servidores de ${GAME_LABEL[game] ?? game}`
            : `Servidores: ${servers.free} de ${servers.total} libres`}
        </span>
        {queue ? (
          <div className="flex w-full flex-col items-center gap-2 rounded-lg border border-primary/35 bg-primary/6 p-3 shadow-inner">
            <span className="flex items-center gap-2 font-semibold">
              <LoaderIcon className="size-4 animate-spin" aria-hidden />
              Buscando{" "}
              <span role="timer" className="font-mono tabular-nums">
                {fmtClock(now - Date.parse(queue.joined_at))}
              </span>
            </span>
            <span className="text-center text-xs text-muted-foreground">
              {noServer
                ? "Todos los servidores están ocupados: la partida se arma cuando se libere uno"
                : `Rival de ±${queue.elo_window ?? "∞"} ELO${
                    queue.eta_s
                      ? ` · espera estimada ${fmtClock(queue.eta_s * 1000)}`
                      : ""
                  }`}
            </span>
            <Button
              variant="outline"
              className="w-full"
              disabled={leave.isPending}
              onClick={() => leave.mutate()}
            >
              Cancelar
            </Button>
            <QueuePing now={now} />
          </div>
        ) : state.queue ? (
          <OtherQueue mode={state.queue.mode} />
        ) : (
          <Button
            size="xl"
            className="min-h-12 w-full text-base font-semibold shadow-md shadow-primary/15"
            disabled={
              follower ||
              !state.open ||
              // Sin ningún servidor del juego no hay dónde jugar (la base también lo rechaza; QA 2026-12-11).
              servers.total === 0 ||
              !!state.penalty ||
              (state.anticheat.required && state.anticheat.status !== "ok") ||
              !!state.ban ||
              !!state.block_reason ||
              !!state.vpn_blocked ||
              join.isPending
            }
            onClick={() => {
              askNotificationPermission()
              join.mutate(undefined, {
                onError: (e) => {
                  const missing = missingSteam(e)
                  if (missing) setNoSteam(missing)
                  else toast.error(errorMessage(e))
                },
              })
            }}
          >
            {state.open ? "Buscar partida" : "Cola cerrada"}
          </Button>
        )}
        {notificationsBlocked() && (
          <span className="text-center text-xs text-muted-foreground">
            Las notificaciones están bloqueadas: actívalas desde el candado de
            la barra de direcciones para enterarte de la partida aunque estés en
            otra ventana.
          </span>
        )}
        {follower && (
          <span className="text-center text-xs text-muted-foreground">
            {leader?.nick} es el líder y busca por el grupo.
          </span>
        )}
        <SteamLinkDialog missing={noSteam} onClose={() => setNoSteam(null)} />
        <AnticheatLine
          anticheat={state.anticheat}
          outdated={!!state.anticheat.outdated?.[game]}
        />
        {state.block_reason && (
          <span className="text-center text-xs text-destructive">
            {state.block_reason}
          </span>
        )}
        {state.vpn_blocked && !state.block_reason && (
          <span role="alert" className="text-center text-xs text-destructive">
            Desactiva la VPN o el proxy para buscar partida. Si crees que es un
            error, escríbenos por Discord.
          </span>
        )}
      </div>
    </div>
  )
}

/** En la cola de otro juego: se dice de cuál y se puede dejar, sin cambiar el juego elegido arriba. */
export function OtherQueue({ mode }: { mode: string }) {
  const source = useMmSource()
  const leave = useMmAction(source, "leave")
  const label =
    gameOfMode(mode) === "v34"
      ? `${GAME_LABEL.v34} ${mode}`
      : modeFullLabel(mode)
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <span className="text-center text-xs text-muted-foreground">
        Estás en la cola de {label}. Déjala para buscar acá.
      </span>
      <Button
        variant="outline"
        className="w-full"
        disabled={leave.isPending}
        onClick={() =>
          leave.mutate(undefined, {
            onError: (e) => toast.error(errorMessage(e)),
          })
        }
      >
        Dejar la cola de {label}
      </Button>
    </div>
  )
}

/**
 * "Avisar en Discord" (replanteo 57): publica en #avisos que hay gente en la cola, mencionando al rol @player. Uno cada
 * 15 minutos para todo el servidor; los moderadores y admins, siempre.
 */
function QueuePing({ now }: { now: number }) {
  const source = useMmSource()
  const qc = useQueryClient()
  const key = ["mm", "queue-ping"] as const
  const status = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => source.queuePingStatus(signal),
    refetchInterval: 30_000,
  })
  const ping = useMutation({
    mutationFn: () => source.queuePing(),
    onSuccess: (s) => {
      qc.setQueryData(key, s)
      toast.success("Listo: avisamos en Discord que hay gente buscando.")
    },
    onError: (e) => {
      toast.error(errorMessage(e))
      void qc.invalidateQueries({ queryKey: key })
    },
  })
  const s = status.data
  if (!s) return null
  const wait = !s.staff && s.next_at ? Date.parse(s.next_at) - now : 0
  return (
    <div className="flex w-full flex-col items-center gap-1">
      <Button
        variant="ghost"
        size="sm"
        className="w-full"
        disabled={ping.isPending || wait > 0 || (!s.staff && !s.queued)}
        onClick={() => ping.mutate()}
      >
        <MegaphoneIcon aria-hidden />
        Avisar en Discord
      </Button>
      <span className="text-center text-xs text-muted-foreground">
        {wait > 0
          ? `Ya se avisó hace poco: el próximo aviso, en ${fmtClock(wait)}`
          : "Le avisa al rol @player que hay gente buscando"}
      </span>
    </div>
  )
}

/** Círculo con la i: al pasar el ratón, cuánta gente hay buscando; con un clic, quiénes son. */
function QueueInfo({
  activity,
  searching,
}: {
  activity: MmState["queue_activity"]
  searching: number
}) {
  const [detail, setDetail] = useState(false)
  const queryClient = useQueryClient()
  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label="Ver quiénes están buscando partida"
            onClick={() => {
              setDetail(true)
              // La lista no viaja por el socket: se pide al abrirla.
              void queryClient.invalidateQueries({ queryKey: mmKeys.state })
            }}
            className="rounded-full hover:text-foreground"
          >
            <InfoIcon aria-hidden className="size-3.5" />
          </button>
        </TooltipTrigger>
        <TooltipContent className="max-w-none p-3">
          <div className="w-56">
            <p className="mb-2 text-xs font-semibold">
              {searching} buscando partida
            </p>
            <ul className="flex flex-col gap-1 text-xs">
              {activity.modes.map((m) => (
                <li key={m.mode} className="flex justify-between gap-2">
                  <span>
                    <span className="font-mono font-semibold">
                      {modeFullLabel(m.mode)}
                    </span>{" "}
                    {m.searching} buscando
                  </span>
                  <span className="opacity-70">
                    {m.missing === 1 ? "falta 1" : `faltan ${m.missing}`}
                  </span>
                </li>
              ))}
            </ul>
            <ul className="mt-2 flex flex-col gap-0.5 border-t border-current/15 pt-2 text-xs">
              {activity.levels.map((l) => (
                <li key={l.label} className="flex justify-between gap-2">
                  {l.label}
                  <span className="font-mono tabular-nums">{l.count}</span>
                </li>
              ))}
            </ul>
          </div>
        </TooltipContent>
      </Tooltip>
      <Dialog open={detail} onOpenChange={setDetail}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>{searching} buscando partida</DialogTitle>
          </DialogHeader>
          {activity.players.length ? (
            <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto text-sm">
              {activity.players.map((p) => (
                <li key={p.player_id} className="flex items-center gap-2">
                  <LevelBadge level={p.level} size={20} />
                  <span className="min-w-0 flex-1 truncate">{p.nick}</span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {modeFullLabel(p.mode)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              Nadie está buscando partida.
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

function AnticheatLine({
  anticheat,
  outdated,
}: {
  anticheat: MmState["anticheat"]
  /** Abierto, pero con una versión que no sirve para el juego elegido. */
  outdated: boolean
}) {
  const ok = anticheat.status === "ok" && !outdated
  // Sin el agente activo, el link para bajarlo (también cuando todavía no es obligatorio).
  // A /anticheat, donde se elige la versión de 64 o de 32 bits.
  const download = !ok && (
    <Link
      to="/anticheat"
      className="font-medium text-foreground underline underline-offset-4"
    >
      Descargar CMLeague Anticheat
    </Link>
  )
  if (!anticheat.required && !outdated)
    return (
      <span className="text-center text-xs text-muted-foreground">
        Anticheat no obligatorio{download && <> · {download}</>}
      </span>
    )
  const Icon = ok ? ShieldCheckIcon : ShieldAlertIcon
  return (
    <span
      className={cn(
        "inline-flex flex-wrap items-center justify-center gap-1.5 text-xs",
        ok ? "text-win" : "text-destructive"
      )}
    >
      <Icon aria-hidden className="size-3.5" />
      {ok
        ? "Anticheat activo"
        : outdated
          ? "Anticheat desactualizado"
          : "Anticheat inactivo"}
      {download && <> · {download}</>}
    </span>
  )
}

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <span className="text-xs font-medium text-muted-foreground">{title}</span>
      {children}
    </div>
  )
}

/** Botones de una sola opción (radio), como el selector de modo del diseño. */
function Segmented({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: { value: string; label: string; disabled?: boolean }[]
  onChange: (value: string) => void
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex gap-0.5 rounded-lg bg-muted p-[3px]"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          disabled={o.disabled && o.value !== value}
          onClick={() => onChange(o.value)}
          className={cn(
            "h-7 rounded-md px-3 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40",
            o.value === value && "bg-card text-foreground shadow-xs"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
