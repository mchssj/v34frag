import { keepPreviousData, queryOptions } from "@tanstack/react-query"

import { api, unwrap } from "@/api/client"
import { isApiError } from "@/api/errors"
import type { Game } from "@/features/shell/lib/game"
import {
  toPlayerRankingQuery,
  toStandingsQuery,
  toTeamRankingQuery,
  type PlayerRankingSearch,
  type TeamRankingSearch,
} from "../lib/search"

export const rankingKeys = {
  all: ["ranking"] as const,
  players: (s: PlayerRankingSearch, vip: boolean, game: Game) =>
    ["ranking", "players", game, toPlayerRankingQuery(s, vip)] as const,
  podium: (game: Game) => ["ranking", "players", "podium", game] as const,
  seasons: (game: Game) => ["ranking", "seasons", game] as const,
  current: (game: Game) => ["ranking", "seasons", "current", game] as const,
  standings: (id: string, s: PlayerRankingSearch, vip: boolean, game: Game) =>
    ["ranking", "standings", id, game, toStandingsQuery(s, vip)] as const,
  standingsPodium: (id: string, game: Game) =>
    ["ranking", "standings", id, game, "podium"] as const,
  teams: (s: TeamRankingSearch, game: Game) =>
    ["ranking", "teams", game, toTeamRankingQuery(s)] as const,
  teamsPodium: (pcw: boolean, game: Game) =>
    ["ranking", "teams", "podium", game, pcw] as const,
  compare: (nicks: string[], game: Game) =>
    ["ranking", "compare", game, ...nicks] as const,
  playerSearch: (q: string) => ["ranking", "player-search", q] as const,
}

const MINUTE = 60_000

// (replanteo 184) Todo el ranking es del juego elegido arriba: su ELO, sus estadísticas, sus equipos y su tabla de temporada.
export function playerRankingOptions(
  search: PlayerRankingSearch,
  vip: boolean,
  game: Game = "v34"
) {
  return queryOptions({
    queryKey: rankingKeys.players(search, vip, game),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/ranking/players", {
          params: { query: { ...toPlayerRankingQuery(search, vip), game } },
          signal,
        })
      ),
    placeholderData: keepPreviousData,
    staleTime: MINUTE,
  })
}

// El podio son los 3 primeros sin filtros (contrato 5c): no cambia con el buscador ni con el nivel.
export const playerPodiumOptions = (game: Game = "v34") =>
  queryOptions({
    queryKey: rankingKeys.podium(game),
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/ranking/players", {
            params: { query: { per: 3, game } },
            signal,
          })
        )
      ).items,
    staleTime: MINUTE,
  })

/** Las temporadas: las fechas son las mismas en todos los juegos; el campeón y las medallas, del juego. */
export const seasonsOptions = (game: Game = "v34") =>
  queryOptions({
    queryKey: rankingKeys.seasons(game),
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/seasons", {
            params: { query: { per: 100, game } },
            signal,
          })
        )
      ).items,
    staleTime: 5 * MINUTE,
  })

/** La temporada activa, o null si no hay ninguna (404). */
export const currentSeasonOptions = (game: Game = "v34") =>
  queryOptions({
    queryKey: rankingKeys.current(game),
    queryFn: async ({ signal }) => {
      try {
        return await unwrap(
          api.GET("/api/v1/seasons/current", {
            params: { query: { game } },
            signal,
          })
        )
      } catch (e) {
        if (isApiError(e, "NOT_FOUND")) return null
        throw e
      }
    },
    staleTime: 5 * MINUTE,
  })

export function standingsOptions(
  id: string,
  search: PlayerRankingSearch,
  vip: boolean,
  game: Game = "v34"
) {
  return queryOptions({
    queryKey: rankingKeys.standings(id, search, vip, game),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/seasons/{id}/standings", {
          params: {
            path: { id },
            query: { ...toStandingsQuery(search, vip), game },
          },
          signal,
        })
      ),
    placeholderData: keepPreviousData,
    staleTime: MINUTE,
  })
}

/** Los 3 primeros con puesto de la temporada. */
export function standingsPodiumOptions(id: string, game: Game = "v34") {
  return queryOptions({
    queryKey: rankingKeys.standingsPodium(id, game),
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/seasons/{id}/standings", {
            params: {
              path: { id },
              query: { per: 3, eligible: "true", game },
            },
            signal,
          })
        )
      ).items,
    staleTime: MINUTE,
  })
}

export function teamRankingOptions(search: TeamRankingSearch, game: Game) {
  return queryOptions({
    queryKey: rankingKeys.teams(search, game),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/ranking/teams", {
          params: { query: { ...toTeamRankingQuery(search), game } },
          signal,
        })
      ),
    placeholderData: keepPreviousData,
    staleTime: MINUTE,
  })
}

/** Los 3 primeros del modo (con o sin PCW), sin el buscador. */
export function teamPodiumOptions(pcw: boolean, game: Game) {
  return queryOptions({
    queryKey: rankingKeys.teamsPodium(pcw, game),
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/ranking/teams", {
            params: { query: { per: 3, pcw: pcw ? "1" : "0", game } },
            signal,
          })
        )
      ).items,
    staleTime: MINUTE,
  })
}

/** De dos a cinco jugadores (más de dos, con VIP: la API da 403). */
export function compareOptions(nicks: string[], game: Game = "v34") {
  const [a = "", b = "", c, d, e] = nicks
  return queryOptions({
    queryKey: rankingKeys.compare(nicks, game),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/players/compare", {
          params: {
            query: {
              a,
              b,
              ...(c ? { c } : {}),
              ...(d ? { d } : {}),
              ...(e ? { e } : {}),
              game,
            },
          },
          signal,
        })
      ),
    placeholderData: keepPreviousData,
    retry: (failures, e) =>
      failures < 2 &&
      !isApiError(e, "NOT_FOUND") &&
      // Sin VIP, más de dos.
      !isApiError(e, "FORBIDDEN") &&
      !isApiError(e, "VALIDATION_ERROR"),
  })
}

/** Búsqueda de fichas para el combobox del comparador (por ELO, las 8 primeras). */
export function playerSearchOptions(q: string) {
  return queryOptions({
    queryKey: rankingKeys.playerSearch(q),
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/players", {
            params: {
              query: {
                per: 8,
                sort: "elo",
                order: "desc",
                ...(q ? { q } : {}),
              },
            },
            signal,
          })
        )
      ).items,
    placeholderData: keepPreviousData,
    staleTime: MINUTE,
  })
}

/** Estadísticas de toda la temporada (replanteo 129): públicas al cerrar; en vivo, solo para admins. */
export function seasonSummaryOptions(number: number, game: Game = "v34") {
  return queryOptions({
    queryKey: ["season-summary", number, game] as const,
    queryFn: async ({ signal }) =>
      unwrap(
        api.GET("/api/v1/seasons/{number}/summary", {
          params: { path: { number }, query: { game } },
          signal,
        })
      ),
    staleTime: MINUTE,
    retry: false,
  })
}
