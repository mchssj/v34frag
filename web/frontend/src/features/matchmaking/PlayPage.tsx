import { toast } from "sonner"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { cn } from "cn"
import {
  BanIcon,
  CalendarClockIcon,
  LogOutIcon,
  MonitorDownIcon,
  ShieldCheckIcon,
  ShieldAlertIcon,
  ClockIcon,
  Volume2Icon,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { errorMessage } from "@/api/errors"
import { gameLabel, useGame } from "@/features/shell/lib/game"
import { LiveDot } from "@/components/brand/LiveDot"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AcceptDialog } from "./AcceptDialog"
import {
  alertInvite,
  alertFriend,
  alertMatchFound,
  alertServerReady,
  unlockAudio,
  useAudioReady,
} from "./alert"
import { ChatDock } from "./ChatDock"
import { GroupSlots } from "./GroupSlots"
import { InviteDialog } from "./InviteDialog"
import {
  fmtClock,
  fmtDateTime,
  modeFullLabel,
  queueOfGame,
  secondsLeft,
  stateOfGame,
} from "./labels"
import { noticePartyDisbanded } from "./PartyMenu"
import { ANY_REGION, OtherQueue, PlayBar } from "./PlayBar"
import { PlayFeed } from "./PlayFeed"
import { SoundSettingsDialog } from "./SoundSettings"
import { MatchRoom } from "./room/MatchRoom"
import {
  lobbyMatchOptions,
  mmStateOptions,
  useLastLobby,
  useMmAction,
  useMmSocket,
} from "./queries"
import { useMmSource } from "./source"
import type { MmInvite, MmLobby, MmState } from "./types"
import { useNow } from "./useNow"
import { showLauncherLinks } from "@/lib/launcher"

// Jugar (plan docs/bitacora/2026-10-28-matchmaking, sección 7): tu equipo y el panel de partida;
// después, confirmación, veto de capitanes y sala.
// Los datos salen de MmSource (API o demo); el socket solo avisa que hay que volver a pedir.

export function PlayPage() {
  const source = useMmSource()
  const soundUrl = useRef<string | null>(null)
  const socketUp = useMmSocket(source, (e) => {
    if (e.t === "lobby.found") alertMatchFound(soundUrl.current)
    if (e.t === "lobby.server") alertServerReady()
    if (e.t === "lobby.cancelled") {
      const d = (e.d ?? {}) as { reason?: string; requeue?: boolean }
      // Si sale otra sala enseguida, que se note que es otra (bitácora 2026-11-02-mm-flujo-sala).
      toast.warning(
        d.reason
          ? `La partida se canceló: ${d.reason}`
          : "La partida se canceló",
        {
          description: d.requeue
            ? "Si aceptaste, volviste a la cola con tu lugar."
            : undefined,
        }
      )
    }
    if (e.t === "party.disbanded") noticePartyDisbanded(e.d)
    if (e.t === "friend.searching" && e.friend) {
      const { player_id, nick } = e.friend
      alertFriend(nick)
      toast(`${nick} está buscando partida`, {
        action: {
          label: "Invitar",
          onClick: () =>
            source.invite(player_id).catch((err: unknown) => {
              toast.error(errorMessage(err))
            }),
        },
      })
    }
  })
  const {
    data: full,
    isPending,
    error,
  } = useQuery(mmStateOptions(source, socketUp, useQueryClient()))
  // Las sanciones, la exclusión y por qué no puede entrar, del juego elegido arriba (replanteo 183).
  const game = useGame()
  const state = full && stateOfGame(full, game)
  const accept = useMmAction(source, "accept")
  const decline = useMmAction(source, "decline")
  useInviteSound(state?.invites)
  const selectedSound = state?.sounds.url ?? null
  useEffect(() => {
    soundUrl.current = selectedSound
  }, [selectedSound])

  // La principal es Jugar; la última partida terminada tiene su pestaña (Daniel, 2026-11-02). Solo se pasa sola a
  // "Tu última partida" si quien mira estaba en la sala cuando terminó; entrar a la cola o a otra sala vuelve a Jugar.
  const [view, setView] = useState<"play" | "last">("play")
  const [watched, setWatched] = useState<string | null>(null)
  const [droppedSeen, setDroppedSeen] = useState<string | null>(null)
  const dropped = state?.queue_dropped_at ?? null
  const lobby = state?.lobby ?? null
  const last = useLastLobby(source, state)
  const room = lobby && lobby.status !== "accepting" ? lobby : null
  if (room && watched !== room.id) setWatched(room.id)
  if (!room && last && watched === last.id) {
    setWatched(null)
    setView("last")
  }
  if ((queueOfGame(state, game) || lobby) && view !== "play") setView("play")

  return (
    <section className="mx-auto flex w-full max-w-[1600px] flex-col gap-6">
      {error && (
        <Alert variant="destructive">
          <AlertTitle>No se pudo cargar el matchmaking</AlertTitle>
          <AlertDescription>{errorMessage(error)}</AlertDescription>
        </Alert>
      )}
      {isPending && <Skeleton className="h-80 w-full rounded-xl" />}
      {state && (
        <>
          {state.season && <SeasonAlert {...state.season} />}
          {state.ban && (
            <Alert variant="destructive">
              <BanIcon />
              <AlertTitle>Estás excluido del matchmaking</AlertTitle>
              <AlertDescription>
                {state.ban.reason.replace(/\.+$/, "")}. Puedes volver a jugar el{" "}
                {fmtDateTime(state.ban.until).replace(/\.+$/, "")}.
              </AlertDescription>
            </Alert>
          )}
          {state.penalty && <PenaltyAlert until={state.penalty.until} />}
          {dropped && dropped !== droppedSeen && (
            <Alert>
              <LogOutIcon />
              <AlertTitle>
                Te sacamos de la cola porque cerraste la web
              </AlertTitle>
              <AlertDescription>
                <span>
                  Si cierras la web o la sesión mientras buscas, sales de la
                  cola sin sanción. Vuelve a buscar cuando quieras.
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  className="mt-1 -ml-2 w-fit"
                  onClick={() => setDroppedSeen(dropped)}
                >
                  Entendido
                </Button>
              </AlertDescription>
            </Alert>
          )}
          {state.anticheat.required && state.anticheat.status !== "ok" && (
            <Alert variant="destructive">
              <ShieldAlertIcon />
              <AlertTitle>Para jugar necesitas el anticheat activo</AlertTitle>
              <AlertDescription>
                <span>
                  {state.anticheat.status === "stale"
                    ? "Tu agente dejó de responder. Ábrelo de nuevo en esta PC."
                    : state.anticheat.matches_left
                      ? `Te faltan ${state.anticheat.matches_left} ${state.anticheat.matches_left === 1 ? "partida" : "partidas"} para jugar sin el anticheat. Hasta entonces, abre CMLeague Anticheat en tu PC y vincula esta cuenta.`
                      : "Abre CMLeague Anticheat en tu PC y vincula esta cuenta."}{" "}
                  {/* A /anticheat, donde se elige la versión de 64 o de 32 bits. */}
                  <Link
                    to="/anticheat"
                    className="font-medium underline underline-offset-4"
                  >
                    Descargar CMLeague Anticheat
                  </Link>
                  {" · "}
                  <Link
                    to="/anticheat/vincular"
                    className="font-medium underline underline-offset-4"
                  >
                    Vincular el agente
                  </Link>
                </span>
              </AlertDescription>
            </Alert>
          )}
          {room ? (
            <MatchRoom lobby={room} onBack={() => setView("play")} />
          ) : (
            <>
              {last && (
                <Tabs
                  value={view}
                  onValueChange={(v) => setView(v as "play" | "last")}
                >
                  <TabsList aria-label="Jugar o tu última partida">
                    <TabsTrigger value="play">Jugar</TabsTrigger>
                    <TabsTrigger value="last">Tu última partida</TabsTrigger>
                  </TabsList>
                </Tabs>
              )}
              {view === "last" && last ? (
                <LastMatch lobby={last} onBack={() => setView("play")} />
              ) : (
                <GroupView state={state} socketUp={socketUp} />
              )}
            </>
          )}
          {state.lobby?.status === "accepting" && (
            <AcceptDialog
              // Una sala nueva es otra ventana: se nota que la anterior se canceló.
              key={state.lobby.id}
              lobby={state.lobby}
              pending={accept.isPending || decline.isPending}
              onAccept={() => accept.mutate()}
              onDecline={() => decline.mutate()}
              auto={!!state.auto_accept?.allowed && !!state.auto_accept.enabled}
              sound={selectedSound}
            />
          )}
          {!state.lobby && state.invites[0] && (
            <InviteDialog key={state.invites[0].id} invite={state.invites[0]} />
          )}
        </>
      )}
    </section>
  )
}

/** La última partida terminada: las estadísticas se piden al abrirla (una sola vez). */
function LastMatch({ lobby, onBack }: { lobby: MmLobby; onBack: () => void }) {
  const source = useMmSource()
  const match = useQuery(lobbyMatchOptions(source, lobby.id))
  if (match.isPending) return <Skeleton className="h-80 w-full rounded-xl" />
  const full =
    match.data && lobby.match
      ? { ...lobby, match: { ...lobby.match, ...match.data } }
      : lobby
  // Sin las estadísticas (la API falló), la sala se muestra sin la pestaña Estadísticas.
  if (!full.match?.stats)
    return <MatchRoom lobby={{ ...full, match: null }} onBack={onBack} />
  return <MatchRoom lobby={full} onBack={onBack} />
}

function GroupView({ state, socketUp }: { state: MmState; socketUp: boolean }) {
  const source = useMmSource()
  // Chat del grupo aparte, abajo a la derecha (prototipo): con grupo y si la fuente lo tiene (hoy, la demo).
  const showChat =
    !!state.party &&
    state.party.members.length > 1 &&
    !!source.partyChat &&
    !!source.sendPartyChat
  const [picked, setPicked] = useState<string | null>(null)
  const [region, setRegion] = useState(ANY_REGION)
  // Los modos del juego elegido arriba (csgo_port). En la cola de este juego manda su modo; si el elegido se apagó,
  // el primero habilitado.
  const game = useGame()
  const gameModes = state.modes.filter((m) => (m.game ?? "v34") === game)
  const queue = queueOfGame(state, game)
  const noModes = !queue && gameModes.length === 0
  const mode =
    queue?.mode ??
    (gameModes.some((m) => m.mode === picked)
      ? picked!
      : (gameModes[0]?.mode ?? state.modes[0]?.mode ?? "5v5"))
  const teamSize =
    state.modes.find((m) => m.mode === mode)?.players_per_team ?? 5

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-5 border-b border-border/70 pb-5">
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold tracking-[0.18em] text-primary uppercase">
            CMLeague · Matchmaking
          </span>
          <h1 className="text-3xl font-bold tracking-[-0.8px]">Jugar</h1>
          <p className="max-w-[72ch] text-sm leading-relaxed text-pretty text-muted-foreground">
            Entra solo o invita a un amigo. Equipos parejos por ELO, veto de
            capitanes y servidor automático.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/mixes"
            className="inline-flex items-center gap-2 text-[13px] font-medium hover:text-primary"
          >
            <LiveDot />
            Partidas en vivo
            <span className="font-mono text-xs tabular-nums">
              {state.live_matches}
            </span>
          </Link>
          {showLauncherLinks() && (
            <Link
              to="/launcher"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium hover:text-primary"
            >
              <MonitorDownIcon aria-hidden className="size-4" />
              Launcher para Windows
            </Link>
          )}
          <Link
            to="/anticheat"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium hover:text-primary"
          >
            <ShieldCheckIcon aria-hidden className="size-4" />
            Anticheat para Windows
          </Link>
          <ConnectionChip up={socketUp} />
          <SoundButton />
          <SoundSettingsDialog
            sounds={state.sounds}
            autoAccept={state.auto_accept}
          />
        </div>
      </header>
      <Card
        variant="outline"
        className="grid items-stretch overflow-hidden border-border/80 bg-card shadow-[0_12px_36px_rgb(0_0_0/.08)] xl:grid-cols-[minmax(0,1fr)_23rem]"
      >
        <section aria-label="Tu equipo" className="flex min-w-0 flex-col gap-4 p-5 xl:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
            <h2 className="text-base font-semibold tracking-tight">
              Tu equipo{" "}
            <span className="font-mono text-xs font-normal text-muted-foreground">
              {modeFullLabel(mode)}
            </span>
            </h2>
            <span className="text-xs text-muted-foreground">{state.party?.members.length ?? 1} / {teamSize} jugadores del grupo</span>
          </div>
          <div className="min-h-[280px] flex-1">
            <GroupSlots state={state} teamSize={teamSize} />
          </div>
        </section>
        <aside aria-label="Configuración de búsqueda" className="border-t bg-muted/20 p-5 xl:border-t-0 xl:border-l xl:p-6">
          {noModes ? (
            <div className="flex flex-col gap-4">
              <p className="text-sm text-muted-foreground">
                Todavía no hay partidas de {gameLabel(game)}. Elige otro juego
                arriba, junto al buscador.
              </p>
              {state.queue && <OtherQueue mode={state.queue.mode} />}
            </div>
          ) : (
            <PlayBar
              state={state}
              mode={mode}
              onMode={setPicked}
              region={region}
              onRegion={setRegion}
            />
          )}
        </aside>
      </Card>
      <PlayFeed state={state} />
      {showChat && <ChatDock party={state.party!} meNick={state.me.nick} />}
    </div>
  )
}

/** Suena una vez por cada invitación nueva, llegue por el socket o por el polling. */
function useInviteSound(invites: MmInvite[] | undefined) {
  const seen = useRef(new Set<string>())
  useEffect(() => {
    for (const inv of invites ?? []) {
      if (seen.current.has(inv.id)) continue
      seen.current.add(inv.id)
      alertInvite(inv.from.nick)
    }
  }, [invites])
}

/** "Activar sonido" mientras el navegador no deja sonar (plan, decisión "Sonido bloqueado"). */
function SoundButton() {
  const ready = useAudioReady()
  if (ready) return null
  return (
    <Button variant="outline" size="sm" onClick={unlockAudio}>
      <Volume2Icon aria-hidden />
      Activar sonido
    </Button>
  )
}

function SeasonAlert({
  ends_at,
  queue_closes_at,
}: {
  ends_at: string
  queue_closes_at: string
}) {
  const now = useNow(true)
  const closed = Date.parse(queue_closes_at) <= now
  return (
    <Alert>
      <CalendarClockIcon />
      <AlertTitle>
        La temporada cierra en {fmtClock(secondsLeft(ends_at, now) * 1000)}
      </AlertTitle>
      <AlertDescription>
        {closed
          ? "La cola ya cerró. Vuelve a abrir con la temporada nueva."
          : `La cola cierra en ${fmtClock(secondsLeft(queue_closes_at, now) * 1000)} y vuelve a abrir con la temporada nueva. Las partidas ya armadas siguen.`}
      </AlertDescription>
    </Alert>
  )
}

function ConnectionChip({ up }: { up: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
      title={
        up
          ? "Los cambios llegan al instante"
          : "Sin conexión en tiempo real: se actualiza cada 5 segundos"
      }
    >
      <span
        aria-hidden
        className={cn(
          "size-1.5 rounded-full",
          up ? "bg-win" : "bg-sidebar-primary"
        )}
      />
      {up ? "En tiempo real" : "Actualizando cada 5 s"}
    </span>
  )
}

function PenaltyAlert({ until }: { until: string }) {
  const now = useNow(true)
  return (
    <Alert>
      <ClockIcon />
      <AlertTitle>No puedes entrar a la cola por ahora</AlertTitle>
      <AlertDescription>
        No aceptaste o no entraste a una partida. Puedes volver en{" "}
        <span className="font-mono tabular-nums">
          {fmtClock(secondsLeft(until, now) * 1000)}
        </span>
        .
      </AlertDescription>
    </Alert>
  )
}
