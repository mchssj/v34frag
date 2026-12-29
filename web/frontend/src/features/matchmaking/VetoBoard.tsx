import { cn } from "cn"
import { BanIcon, CrownIcon } from "lucide-react"
import { toast } from "sonner"

import { errorMessage } from "@/api/errors"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { prevetoLabel, secondsLeft, sideLabel } from "./labels"
import { suggestBan } from "./room/roomData"
import { banOptimistic, useMmMutation } from "./queries"
import { useMmSource } from "./source"
import type { MmLobby, MmVetoBan, MmVetoMap } from "./types"
import { useNow } from "./useNow"

// Veto de capitanes (plan, sección 2): banean por turnos hasta que queda un mapa. Solo el capitán
// del turno puede hacer clic; los demás lo ven en vivo.

export function VetoBoard({ lobby }: { lobby: MmLobby }) {
  const source = useMmSource()
  const veto = lobby.veto!
  const pool = veto.pool ?? []
  const now = useNow(veto.turn !== null, 250)
  const ban = useMmMutation(
    (map: string) => source.veto(lobby.match_id!, map),
    banOptimistic
  )

  const me = lobby.players.find((p) => p.is_me)
  const captainOf = (team: 1 | 2) =>
    lobby.players.find((p) => p.team === team && p.is_captain)
  const myTurn = veto.turn !== null && me?.is_captain && me.team === veto.turn
  const left = secondsLeft(veto.deadline, now)
  const suggestion = me ? suggestBan(veto, me.team) : null
  const banOf = new Map(veto.bans.map((b) => [b.map, b]))
  const turnCaptain = veto.turn ? captainOf(veto.turn) : null
  // En una PCW BO3 o BO5 también se eligen mapas; el matchmaking solo banea.
  const picking = veto.next_kind === "pick"
  const prevetoed = veto.bans.filter((b) => b.vip_votes).length
  const picks = veto.bans.filter((b) => b.kind === "pick").map((b) => b.map)
  const name = (t: 1 | 2) => sideLabel(lobby, t)

  return (
    <Card className="overflow-hidden border-border/80 shadow-xs">
      <CardHeader className="gap-3 border-b bg-muted/20 pb-4">
        <CardTitle className="text-base font-semibold tracking-tight">Veto de mapas</CardTitle>
        <CardDescription>
          {veto.turn === null
            ? lobby.map
              ? `Se juega ${pool.find((m) => m.name === lobby.map)?.label ?? lobby.map}.`
              : "No hay un mapa definido para esta partida."
            : myTurn
              ? picking
                ? "Tu turno: elige un mapa para jugar."
                : "Tu turno: banea un mapa."
              : `${picking ? "Elige" : "Banea"} ${turnCaptain?.nick ?? "el capitán"} (${name(veto.turn)}).`}
        </CardDescription>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border bg-card px-3 py-2.5 text-sm">
          {([1, 2] as const).map((t) => (
            <span
              key={t}
              className={cn(
                "inline-flex items-center gap-1.5",
                veto.turn === t ? "font-semibold" : "text-muted-foreground"
              )}
            >
              <CrownIcon aria-hidden className="size-3.5 text-primary" />
              {name(t)}: {captainOf(t)?.nick ?? "—"}
              {captainOf(t)?.is_me && " (tú)"}
            </span>
          ))}
          {veto.turn !== null && (
            <span
              role="timer"
              aria-label={`${left} segundos para ${picking ? "elegir" : "banear"}`}
              className={cn(
                "ml-auto font-mono text-lg font-bold tabular-nums",
                left <= 5 && "text-destructive"
              )}
            >
              {left}s
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {prevetoed > 0 && (
          <p className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="vip">VIP</Badge>
            {prevetoed === 1
              ? "1 mapa quedó fuera por el preveto de los VIP."
              : `${prevetoed} mapas quedaron fuera por el preveto de los VIP.`}
          </p>
        )}
        {me && veto.turn === me.team && !picking && suggestion && (
          <p className="mb-2 rounded-lg bg-primary/10 px-3 py-1.5 text-xs">
            Te conviene banear <strong>{suggestion.label}</strong>: tu equipo
            gana {suggestion.mine} %, ellos {suggestion.theirs} %.
          </p>
        )}
        {pool.length === 0 ? (
          <p className="rounded-lg border border-dashed px-3 py-4 text-center text-sm text-muted-foreground">
            No hay mapas configurados para este modo. El veto no puede mostrar opciones.
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-2 xl:grid-cols-2">
            {pool.map((m) => (
            <MapTile
              key={m.name}
              map={m}
              ban={banOf.get(m.name)}
              order={picks.indexOf(m.name)}
              name={name}
              verb={picking ? "Elegir" : "Banear"}
              picked={veto.turn === null && lobby.map === m.name}
              canBan={!!myTurn && !banOf.has(m.name) && !ban.isPending}
              onBan={() =>
                ban.mutate(m.name, {
                  onError: (e) => toast.error(errorMessage(e)),
                })
              }
            />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

const banText = (ban: MmVetoBan, name: (t: 1 | 2) => string) =>
  ban.team ? `baneado por ${name(ban.team)}` : prevetoLabel(ban)

function MapTile({
  map,
  ban: act,
  order,
  name,
  verb,
  picked,
  canBan,
  onBan,
}: {
  map: MmVetoMap
  ban: MmVetoBan | undefined
  /** Orden del mapa elegido (desde 0), o -1. */
  order: number
  name: (t: 1 | 2) => string
  verb: "Banear" | "Elegir"
  picked: boolean
  canBan: boolean
  onBan: () => void
}) {
  const label = map.label
  // Un pick no es un ban: se ve como mapa de la serie, no tachado.
  const ban = act?.kind === "pick" ? undefined : act
  const pick = act?.kind === "pick" ? act : undefined
  return (
    <li>
      <button
        type="button"
        disabled={!canBan}
        onClick={onBan}
        aria-label={
          ban
            ? `${label}, ${banText(ban, name)}`
            : pick
              ? `${label}, mapa ${order + 1}, elegido por ${pick.team ? name(pick.team) : "nadie"}`
              : canBan
                ? `${verb} ${label}`
                : label
        }
        className={cn(
          "flex min-h-11 w-full items-center gap-3 rounded-lg border bg-muted/40 pr-3 text-left text-[13px] transition-colors",
          canBan && "cursor-pointer hover:border-destructive hover:bg-muted",
          ban && "opacity-50",
          (picked || pick) && "border-primary bg-primary/10"
        )}
      >
        <span className="h-11 w-20 shrink-0 overflow-hidden rounded-l-[inherit] bg-muted">
          {map.image_url && (
            <img
              src={map.image_url}
              alt=""
              aria-hidden
              className={cn("size-full object-cover transition-transform", ban && "grayscale opacity-60")}
            />
          )}
        </span>
        <span className={cn("font-medium", ban && "line-through")}>
          {label}
        </span>
        {!ban && !pick && !picked && map.team1_win_pct !== null && (
          <span
            title="% de victorias en este mapa de cada equipo"
            className="ml-auto font-mono text-[11px] text-muted-foreground tabular-nums"
          >
            A {map.team1_win_pct}% · B {map.team2_win_pct}%
          </span>
        )}
        {ban && (
          <span className="ml-auto inline-flex items-center gap-1 text-xs text-muted-foreground">
            <BanIcon aria-hidden className="size-3" />
            {ban.team ? name(ban.team) : prevetoLabel(ban)}
            {ban.auto && " · auto"}
          </span>
        )}
        {pick && (
          <span className="ml-auto text-xs font-semibold text-primary">
            Mapa {order + 1}
            {pick.team && ` · ${name(pick.team)}`}
            {pick.auto && " · auto"}
          </span>
        )}
        {picked && (
          <span className="ml-auto text-xs font-semibold text-primary">
            Se juega
          </span>
        )}
        {canBan && (
          <span
            className={cn(
              "text-xs font-medium",
              verb === "Elegir" ? "text-primary" : "text-destructive"
            )}
          >
            {verb}
          </span>
        )}
      </button>
    </li>
  )
}
