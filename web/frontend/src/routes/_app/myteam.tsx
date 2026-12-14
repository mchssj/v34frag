import { useQuery } from "@tanstack/react-query"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { z } from "zod"

import { Spinner } from "@/components/ui/spinner"
import { CreateTeam } from "@/features/teams/pages/CreateTeam"
import { FindTeam } from "@/features/teams/pages/FindTeam"
import { NoTeam } from "@/features/teams/pages/NoTeam"
import { myTeamsOptions } from "@/features/teams/api/queries"
import { myProfileOptions } from "@/features/profile/api/queries"
import {
  TeamSwitcher,
  type MyTeam,
} from "@/features/teams/components/TeamSwitcher"
import { teamsOf, useGame } from "@/features/shell/lib/game"
import { TeamView } from "@/features/teams/pages/TeamView"
import { DraftTeams } from "@/features/teams/components/DraftTeams"

// ?team: el equipo elegido entre los propios; ?view: Crear o Buscar (así funciona Atrás).
const searchSchema = z.object({
  team: z.string().optional().catch(undefined),
  view: z.enum(["create", "find"]).optional().catch(undefined),
})

export const Route = createFileRoute("/_app/myteam")({
  validateSearch: searchSchema,
  component: MyTeamPage,
})

function MyTeamPage() {
  const { team: chosen, view } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const game = useGame()
  const mine = useQuery(myTeamsOptions).data
  // Puede crear otro mientras sea capitán de menos equipos de ese juego que el tope del admin (max_led).
  const lead = useQuery(myProfileOptions).data?.team_lead
  const canCreate = !!lead && (lead.led[game] ?? 0) < lead.max

  // Los del juego elegido arriba (replanteo 183), en el orden de la API: el principal primero, y sin ?team abre ese.
  const myTeams: MyTeam[] = teamsOf(mine, game).map((t) => ({
    id: t.id,
    name: t.name,
    tag: t.tag,
    logo_url: t.logo_url,
    role: t.my_role,
    is_primary: t.is_primary,
  }))

  const go = (search: z.infer<typeof searchSchema>) => void navigate({ search })

  if (!mine) return <Spinner className="size-6 text-muted-foreground" />
  if (view === "create")
    return (
      <CreateTeam
        onCancel={() => go({})}
        onCreated={(id) => go({ team: id })}
      />
    )
  if (view === "find")
    return (
      <FindTeam onBack={() => go({})} myTeamIds={myTeams.map((t) => t.id)} />
    )
  if (myTeams.length === 0)
    return (
      <NoTeam
        onCreate={() => go({ view: "create" })}
        onFind={() => go({ view: "find" })}
      />
    )

  const current = myTeams.find((t) => t.id === chosen) ?? myTeams[0]
  return (
    <>
      {game === "v34" && <DraftTeams className="mb-4" />}
      <TeamView
        key={current.id}
        teamId={current.id}
        mode="mine"
        switcher={
          <TeamSwitcher
            teams={myTeams}
            currentId={current.id}
            onSelect={(id) => go({ team: id })}
            onFind={() => go({ view: "find" })}
            onCreate={canCreate ? () => go({ view: "create" }) : undefined}
          />
        }
      />
    </>
  )
}
