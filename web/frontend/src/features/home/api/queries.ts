import { queryOptions } from "@tanstack/react-query"

import type { Game } from "@/features/shell/lib/game"
import { api, unwrap } from "@/api/client"
import { MIXES_REFRESH_MS } from "@/features/mixes/api/queries"
import type { MatchSummary } from "@/features/matches/types"

const MINUTE = 60_000

export const homeKeys = {
  live: (game: Game) => ["home", "live-matches", game] as const,
  upcoming: (game: Game) => ["home", "upcoming", game] as const,
  events: (game: Game) => ["home", "events", game] as const,
  teams: (game: Game) => ["home", "top-teams", game] as const,
}

/** Partidas de torneo y PCW en vivo (los mixes salen de `liveMixesOptions`). */
export const liveMatchesOptions = (game: Game) =>
  queryOptions({
    queryKey: homeKeys.live(game),
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/matches", {
            params: { query: { status: "live", per: 6, game } },
            signal,
          })
        )
      ).items as MatchSummary[],
    refetchInterval: MIXES_REFRESH_MS,
  })

/** Las próximas 4 partidas programadas del juego elegido, de la más cercana a la más lejana. */
export const upcomingMatchesOptions = (game: Game) =>
  queryOptions({
    queryKey: homeKeys.upcoming(game),
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/matches", {
            params: {
              query: {
                status: "upcoming",
                sort: "starts_at",
                order: "asc",
                per: 4,
                game,
              },
            },
            signal,
          })
        )
      ).items as MatchSummary[],
    staleTime: MINUTE,
  })

/** Torneos en curso y con inscripciones abiertas, en ese orden. */
export const activeEventsOptions = (game: Game) =>
  queryOptions({
    queryKey: homeKeys.events(game),
    queryFn: async ({ signal }) => {
      const get = (status: "in_progress" | "registration") =>
        unwrap(
          api.GET("/api/v1/events", {
            params: { query: { status, sort: "starts_on", per: 3, game } },
            signal,
          })
        )
      const [live, open] = await Promise.all([
        get("in_progress"),
        get("registration"),
      ])
      return [...live.items, ...open.items].slice(0, 3)
    },
    staleTime: MINUTE,
  })

/** Top 5 del ranking de equipos (puntos por partida de torneo ganada). */
export const topTeamsOptions = (game: Game) =>
  queryOptions({
    queryKey: homeKeys.teams(game),
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/ranking/teams", {
            params: { query: { per: 5, pcw: "0", game } },
            signal,
          })
        )
      ).items,
    staleTime: MINUTE,
  })
