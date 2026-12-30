import { keepPreviousData, queryOptions } from "@tanstack/react-query"

import { api, unwrap } from "@/api/client"
import { isApiError } from "@/api/errors"
import type { Game } from "@/features/shell/lib/game"
import { toMatchesQuery, type PlayerSearch } from "../lib/search"

// Todas las rutas aceptan el nick o el id (contrato 5). La clave usa el nick en minúsculas.
// (replanteo 184) Lo de cada juego (ELO, estadísticas, partidas, mapas, temporadas y medallas) lleva el juego en la clave.
const k = (nick: string) => nick.toLowerCase()
const MINUTE = 60_000
const path = (id: string) => ({ path: { id } })

export const playerKeys = {
  all: (nick: string) => ["public-player", k(nick)] as const,
  detail: (nick: string, game: Game = "v34") =>
    ["public-player", k(nick), "detail", game] as const,
  elo: (nick: string, per: number, game: Game = "v34") =>
    ["public-player", k(nick), "elo", per, game] as const,
  recent: (nick: string, game: Game = "v34") =>
    ["public-player", k(nick), "recent", game] as const,
  matches: (nick: string, s: PlayerSearch, game: Game = "v34") =>
    ["public-player", k(nick), "matches", game, toMatchesQuery(s)] as const,
  maps: (nick: string, game: Game = "v34") =>
    ["public-player", k(nick), "maps", game] as const,
  /** Sin juego: todas las de medallas (para invalidar). */
  medals: (nick: string, game?: Game) =>
    game
      ? (["public-player", k(nick), "medals", game] as const)
      : (["public-player", k(nick), "medals"] as const),
  medalList: (nick: string, game: Game = "v34") =>
    ["public-player", k(nick), "medals", game, "list"] as const,
  medalProgress: (nick: string, game: Game = "v34") =>
    ["public-player", k(nick), "medals", game, "progress"] as const,
  adjustments: (nick: string, game: Game) =>
    ["public-player", k(nick), "adjustments", game] as const,
  teams: (nick: string) => ["public-player", k(nick), "teams"] as const,
  seasons: (nick: string, game: Game = "v34") =>
    ["public-player", k(nick), "seasons", game] as const,
  titles: (nick: string) => ["public-player", k(nick), "titles"] as const,
  // Por id: la ruta de los destacados no acepta el nick (replanteo 76).
  featured: (id: string) => ["public-player", "featured", id] as const,
}

export function playerOptions(nick: string, game: Game = "v34") {
  return queryOptions({
    queryKey: playerKeys.detail(nick, game),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/players/{id}", {
          params: { ...path(nick), query: { game } },
          signal,
        })
      ),
    staleTime: MINUTE,
    // 404 = no existe ese nick: no tiene sentido reintentar.
    retry: (failures, e) => failures < 2 && !isApiError(e, "NOT_FOUND"),
  })
}

/** Los baneos vigentes en ese juego (los suyos y los de todos). Va bajo "player": es lo que se refresca al banear o levantar. */
export function activeBansOptions(id: string, game: Game) {
  return queryOptions({
    queryKey: ["player", id, "active-bans", game] as const,
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/players/{id}/bans", {
          params: { ...path(id), query: { status: "active", game } },
          signal,
        })
      ),
    staleTime: MINUTE,
  })
}

/** Historial de ELO, del más viejo al más nuevo (la API lo manda al revés). */
export function eloHistoryOptions(
  nick: string,
  per: number,
  game: Game = "v34"
) {
  return queryOptions({
    queryKey: playerKeys.elo(nick, per, game),
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/players/{id}/elo-history", {
            params: { ...path(nick), query: { per, game } },
            signal,
          })
        )
      ).items
        .slice()
        .reverse(),
    placeholderData: keepPreviousData,
    staleTime: MINUTE,
  })
}

export function recentMatchesOptions(nick: string, game: Game = "v34") {
  return queryOptions({
    queryKey: playerKeys.recent(nick, game),
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/players/{id}/matches", {
            params: { ...path(nick), query: { per: 6, game } },
            signal,
          })
        )
      ).items,
    staleTime: MINUTE,
  })
}

export function playerMatchesOptions(
  nick: string,
  search: PlayerSearch,
  game: Game = "v34"
) {
  return queryOptions({
    queryKey: playerKeys.matches(nick, search, game),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/players/{id}/matches", {
          params: { ...path(nick), query: { ...toMatchesQuery(search), game } },
          signal,
        })
      ),
    placeholderData: keepPreviousData,
    staleTime: MINUTE,
  })
}

export function mapStatsOptions(nick: string, game: Game = "v34") {
  return queryOptions({
    queryKey: playerKeys.maps(nick, game),
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/players/{id}/map-stats", {
            params: {
              ...path(nick),
              query: { per: 100, sort: "maps", order: "desc", game },
            },
            signal,
          })
        )
      ).items,
    staleTime: 5 * MINUTE,
  })
}

export function medalsOptions(nick: string, game: Game = "v34") {
  return queryOptions({
    queryKey: playerKeys.medals(nick, game),
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/players/{id}/medals/summary", {
            params: { ...path(nick), query: { per: 50, game } },
            signal,
          })
        )
      ).items,
    staleTime: 5 * MINUTE,
  })
}

/** Todas sus medallas, con el dibujo (replanteo 79), para Logros. */
export function medalListOptions(nick: string, game: Game = "v34") {
  return queryOptions({
    queryKey: playerKeys.medalList(nick, game),
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/players/{id}/medals", {
            params: { ...path(nick), query: { per: 100, game } },
            signal,
          })
        )
      ).items,
    staleTime: 5 * MINUTE,
  })
}

/** Cada medalla activa con su progreso (las bloqueadas de Logros). */
export function medalProgressOptions(nick: string, game: Game = "v34") {
  return queryOptions({
    queryKey: playerKeys.medalProgress(nick, game),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/players/{id}/medals/progress", {
          params: { ...path(nick), query: { game } },
          signal,
        })
      ),
    staleTime: 5 * MINUTE,
  })
}

/** Los del ELO del juego elegido (replanteo 186). */
export function adjustmentsOptions(nick: string, game: Game) {
  return queryOptions({
    queryKey: playerKeys.adjustments(nick, game),
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/players/{id}/elo-adjustments", {
            params: { ...path(nick), query: { per: 20, game } },
            signal,
          })
        )
      ).items,
    staleTime: 5 * MINUTE,
  })
}

export function teamsOptions(nick: string) {
  return queryOptions({
    queryKey: playerKeys.teams(nick),
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/players/{id}/teams", {
            params: { ...path(nick), query: { per: 50 } },
            signal,
          })
        )
      ).items,
    staleTime: 5 * MINUTE,
  })
}

export function seasonsOptions(nick: string, game: Game = "v34") {
  return queryOptions({
    queryKey: playerKeys.seasons(nick, game),
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/players/{id}/seasons", {
            params: { ...path(nick), query: { per: 50, game } },
            signal,
          })
        )
      ).items,
    staleTime: 5 * MINUTE,
  })
}

export function titlesOptions(nick: string) {
  return queryOptions({
    queryKey: playerKeys.titles(nick),
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/players/{id}/titles", {
            params: { ...path(nick), query: { per: 50 } },
            signal,
          })
        )
      ).items,
    staleTime: 5 * MINUTE,
  })
}

/** Los clips destacados de la ficha (elegidos o, en automático, los mejores), en orden. */
export function featuredClipsOptions(playerId: string) {
  return queryOptions({
    queryKey: playerKeys.featured(playerId),
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/players/{id}/clips/featured", {
            params: path(playerId),
            signal,
          })
        )
      ).items,
    staleTime: MINUTE,
  })
}

/** Recap de una temporada (replanteo 129): la foto del cierre o, para un admin con la temporada activa, en vivo. */
export function seasonRecapOptions(
  nick: string,
  number: number,
  game: Game = "v34"
) {
  return queryOptions({
    queryKey: [...playerKeys.seasons(nick, game), "recap", number] as const,
    queryFn: async ({ signal }) =>
      unwrap(
        api.GET("/api/v1/players/{id}/seasons/{number}/recap", {
          params: { path: { id: nick, number }, query: { game } },
          signal,
        })
      ),
    staleTime: 5 * MINUTE,
    retry: false,
  })
}
