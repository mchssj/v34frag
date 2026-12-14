import {
  infiniteQueryOptions,
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"

import { api, unwrap } from "@/api/client"
import { ApiError } from "@/api/errors"
import type { Game } from "@/features/shell/lib/game"
import type { EventDetail, EventMatch } from "../types"

const MINUTE = 60_000

export const eventKeys = {
  list: ["events"] as const,
  // La comparte el breadcrumb del shell (features/shell/queries.ts).
  detail: (id: string) => ["event", id] as const,
  registrations: (id: string) => ["event", id, "registrations"] as const,
  matches: (id: string) => ["event", id, "matches"] as const,
  standings: (id: string) => ["event", id, "standings"] as const,
}

const EVENTS_PER_PAGE = 24

/**
 * Torneos de a 24, con el filtro por estado y el orden por fecha en la API (regla de las listas). "Ver más" pide la
 * página siguiente.
 */
export const eventListOptions = (
  status?: "registration" | "in_progress" | "finished",
  order: "asc" | "desc" = "desc",
  game: Game = "v34"
) =>
  infiniteQueryOptions({
    // (replanteo 185) Los torneos del juego elegido arriba.
    queryKey: [...eventKeys.list, { status, order, game }] as const,
    queryFn: ({ signal, pageParam }) =>
      unwrap(
        api.GET("/api/v1/events", {
          params: {
            query: {
              page: pageParam,
              per: EVENTS_PER_PAGE,
              sort: "starts_on",
              order,
              game,
              ...(status ? { status } : {}),
            },
          },
          signal,
        })
      ),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.page * last.per < last.total ? last.page + 1 : undefined,
    staleTime: MINUTE,
  })

export function eventDetailOptions(id: string) {
  return queryOptions({
    queryKey: eventKeys.detail(id),
    queryFn: ({ signal }): Promise<EventDetail> =>
      unwrap(
        api.GET("/api/v1/events/{id}", { params: { path: { id } }, signal })
      ),
    staleTime: MINUTE,
    // Un torneo pendiente, rechazado o en testing es un 404 para quien no lo puede ver: no se reintenta.
    retry: (n, e) => !(e instanceof ApiError && e.status === 404) && n < 3,
  })
}

/** Inscritos por orden de siembra. */
export function eventRegistrationsOptions(id: string) {
  return queryOptions({
    queryKey: eventKeys.registrations(id),
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/events/{id}/registrations", {
            params: { path: { id }, query: { per: 100 } },
            signal,
          })
        )
      ).items.toSorted((a, b) => a.seed - b.seed),
    staleTime: MINUTE,
  })
}

/** Partidas en el orden de la llave (fase, etapa, grupo, ronda y posición), sin los libres. */
export function eventMatchesOptions(id: string) {
  return queryOptions({
    queryKey: eventKeys.matches(id),
    queryFn: async ({ signal }): Promise<EventMatch[]> =>
      (
        await unwrap(
          api.GET("/api/v1/events/{id}/matches", {
            params: { path: { id }, query: { per: 200 } },
            signal,
          })
        )
      ).items,
    staleTime: MINUTE,
    refetchInterval: MINUTE,
  })
}

export function eventStandingsOptions(id: string) {
  return queryOptions({
    queryKey: eventKeys.standings(id),
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/events/{id}/standings", {
            params: { path: { id }, query: { per: 200 } },
            signal,
          })
        )
      ).items,
    staleTime: MINUTE,
  })
}

type RegistrationVars = { eventId: string; teamId: string }

/** Inscribir o cambiar los inscritos (líder u organizador, hasta que se arma el fixture). */
export function useRegisterTeam() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      eventId,
      teamId,
      active,
      subs,
    }: RegistrationVars & { active: string[]; subs: string[] }) =>
      unwrap(
        api.PUT("/api/v1/events/{id}/registrations/{teamId}", {
          params: { path: { id: eventId, teamId } },
          body: { active, subs },
        })
      ),
    onSettled: (_d, _e, { eventId }) => invalidate(qc, eventId),
  })
}

export function useUnregisterTeam() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ eventId, teamId }: RegistrationVars) =>
      unwrap(
        api.DELETE("/api/v1/events/{id}/registrations/{teamId}", {
          params: { path: { id: eventId, teamId } },
        })
      ),
    onSettled: (_d, _e, { eventId }) => invalidate(qc, eventId),
  })
}

// El detalle (conteo de inscritos y sorteo), los inscritos y el listado cambian con cada inscripción.
function invalidate(qc: ReturnType<typeof useQueryClient>, eventId: string) {
  return Promise.all([
    qc.invalidateQueries({ queryKey: ["event", eventId] }),
    qc.invalidateQueries({ queryKey: eventKeys.list }),
  ])
}
