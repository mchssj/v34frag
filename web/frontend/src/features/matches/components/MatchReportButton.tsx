import { FlagIcon } from "lucide-react"

import type { Schemas } from "@/api/client"
import { Button } from "@/components/ui/button"
import {
  ReportPlayerDialog,
  type Reportable,
} from "@/features/matchmaking/ReportDialog"
import { useMatchReport } from "../api/queries"

// Solo lo que usa: así sirve el detalle tal como lo devuelve la consulta.
type Line = Pick<Schemas["PlayerLine"], "player_id" | "alias" | "game_nick">
type Detail = {
  id: string
  viewer: Pick<NonNullable<Schemas["MatchDetail"]["viewer"]>, "report"> | null
  players: Line[]
  series_players: Line[]
  games: { players: Line[] }[]
}

/** Los que se pueden reportar todavía, con su nick de la web (o el del juego), sin repetir. */
export function reportables(m: Detail): Reportable[] {
  const r = m.viewer?.report
  if (!r) return []
  const targets = new Set(r.targets.filter((id) => !r.done.includes(id)))
  const out = new Map<string, string>()
  for (const p of [
    ...m.players,
    ...m.series_players,
    ...m.games.flatMap((g) => g.players),
  ])
    if (p.player_id && targets.has(p.player_id) && !out.has(p.player_id))
      out.set(p.player_id, p.alias ?? p.game_nick ?? "Jugador")
  return [...out].map(([id, nick]) => ({ id, nick }))
}

/** (replanteo 176) Reportar a alguien con quien jugaste esta partida, hasta 72 h después de que terminó. */
export function MatchReportButton({ match }: { match: Detail }) {
  const report = useMatchReport(match.id)
  const players = reportables(match)
  if (!players.length) return null
  return (
    <ReportPlayerDialog
      // Al reportar a uno, la lista cambia: se arma de nuevo con el primero elegido.
      key={players.map((p) => p.id).join()}
      players={players}
      onReport={(player_id, reason, note) =>
        report.mutateAsync({ player_id, reason, note: note || undefined })
      }
      trigger={
        <Button
          variant="outline"
          size="sm"
          className="h-[30px] gap-1.5 px-3 text-[13px]"
        >
          <FlagIcon />
          Reportar a un jugador
        </Button>
      }
    />
  )
}
