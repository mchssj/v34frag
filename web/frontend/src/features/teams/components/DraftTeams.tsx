import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { TrophyIcon } from "lucide-react"

import { TeamCrest } from "@/components/brand/TeamCrest"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { cn } from "cn"

import { myDraftTeamsOptions } from "../api/queries"

const ROLE: Record<"leader" | "player" | "sub", string> = {
  leader: "Eres el capitán",
  player: "Juegas",
  sub: "Eres suplente",
}

/**
 * (replanteo 173) Los equipos de draft donde juega, con el camino a su equipo y al draft del torneo. No están en
 * Mis equipos (no se inscriben en otros torneos ni buscan jugadores), así que Mi equipo los muestra aparte.
 */
export function DraftTeams({ className }: { className?: string }) {
  const items = useQuery(myDraftTeamsOptions).data?.items ?? []
  if (items.length === 0) return null
  return (
    <Card className={cn("gap-3 p-4 text-left", className)}>
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <TrophyIcon className="size-4 text-primary" aria-hidden />
        {items.length === 1 ? "Tu equipo de draft" : "Tus equipos de draft"}
      </h2>
      <ul className="flex flex-col gap-2">
        {items.map((t) => (
          <li key={t.id} className="flex flex-wrap items-center gap-3">
            <TeamCrest team={t} size="sm" />
            {/* Con un ancho mínimo, los botones bajan de renglón en el celular en vez de cortar los nombres. */}
            <span className="flex min-w-[min(100%_-_3rem,12rem)] flex-1 flex-col">
              <span className="truncate font-medium" title={t.name}>
                {t.name}
              </span>
              <span
                className="truncate text-xs text-muted-foreground"
                title={t.event.name}
              >
                {ROLE[t.my_role]} · {t.event.name}
              </span>
            </span>
            <span className="ml-auto flex gap-2">
              <Button asChild variant="ghost" size="sm">
                <Link to="/teams/$id" params={{ id: t.id }}>
                  Ver equipo
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link
                  to="/events/$id"
                  params={{ id: t.event.id }}
                  search={{ tab: "draft" }}
                >
                  Ver el draft
                </Link>
              </Button>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
