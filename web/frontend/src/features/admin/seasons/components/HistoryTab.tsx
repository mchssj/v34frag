import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"

import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { seasonsOptions } from "@/features/ranking/api/queries"
import { gameLabel, useGame } from "@/features/shell/lib/game"
import { fmtDate } from "../../lib/format"
import { EmptyState, QueryError } from "../../components/ui"

/**
 * Las temporadas cerradas, de la más nueva a la más vieja, con las reglas que tuvieron.
 * El campeón, las medallas y el ranking final son los del juego elegido arriba (replanteo 184).
 */
export function HistoryTab() {
  const game = useGame()
  const seasons = useQuery(seasonsOptions(game))
  if (seasons.isError)
    return (
      <QueryError
        error={seasons.error}
        onRetry={() => void seasons.refetch()}
      />
    )
  if (seasons.isPending) return <Skeleton className="h-48 rounded-xl" />
  const closed = seasons.data.filter((s) => s.status === "closed")
  if (closed.length === 0)
    return <EmptyState>Todavía no terminó ninguna temporada.</EmptyState>

  return (
    <ul className="flex flex-col gap-2.5">
      {closed.map((s) => (
        <Card
          variant="outline"
          asChild
          className="flex flex-wrap items-center gap-4 px-4 py-3.5"
        >
          <li key={s.id}>
            <span className="flex min-w-[220px] flex-1 flex-col gap-0.5">
              <span className="font-semibold">
                Temporada {s.number} · {s.name}
              </span>
              <span className="text-[13px] text-muted-foreground">
                {fmtDate(s.starts_at)} – {fmtDate(s.closed_at ?? s.ends_at)}
              </span>
            </span>
            <span className="flex flex-col gap-0.5">
              <span className="text-xs text-muted-foreground">
                {game === "v34" ? "Campeón" : `Campeón de ${gameLabel(game)}`}
              </span>
              <span className="font-semibold">
                {s.champion ? s.champion.alias : "—"}
              </span>
            </span>
            <span className="flex flex-col gap-0.5">
              <span className="text-xs text-muted-foreground">Medallas</span>
              <span className="font-mono">{s.medals}</span>
            </span>
            <span className="text-xs text-muted-foreground">
              Top {s.top_n} · mínimo {s.min_matches} · reinicio {s.reset_pct} %
              sobre {s.reset_floor}
              {s.reset_all && " (todos)"}
            </span>
            <Link
              to="/ranking"
              search={{ season: s.id }}
              className="text-[13px] text-primary hover:underline"
            >
              Ver el ranking final
            </Link>
          </li>
        </Card>
      ))}
    </ul>
  )
}
