import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"

import { api, unwrap, type Schemas } from "@/api/client"
import { MIXES_REFRESH_MS } from "@/features/mixes/api/queries"
import { shellKeys } from "@/features/shell/api/keys"
import type { Game } from "@/features/shell/lib/game"
import { toMatchesQuery, type MatchesSearch } from "../lib/search"
import type { MatchItem } from "../types"
type MatchPage = Omit<Schemas["MatchList"], "items"> & { items: MatchItem[] }

const LISTS = ["matches", "list"] as const
export const matchKeys = {
  list: (s: MatchesSearch, vip = false, game: Game = "v34") =>
    [...LISTS, game, toMatchesQuery(s, vip)] as const,
}

/** `vip`: sin VIP, los filtros avanzados de la URL no se mandan. `game`: las del juego elegido arriba (replanteo 184). */
export function matchesListOptions(
  search: MatchesSearch,
  vip = false,
  game: Game = "v34"
) {
  return queryOptions({
    queryKey: matchKeys.list(search, vip, game),
    queryFn: ({ signal }): Promise<MatchPage> =>
      unwrap(
        api.GET("/api/v1/matches", {
          params: { query: { ...toMatchesQuery(search, vip), game } },
          signal,
        })
      ),
    // Al cambiar de página o de filtro, la tabla anterior queda hasta que llega la nueva.
    placeholderData: keepPreviousData,
    refetchInterval: MIXES_REFRESH_MS,
  })
}

/** Marcar (VIP) o sacar una favorita. La estrella cambia al instante y vuelve si falla. */
export function useFavorite() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, on }: { id: string; on: boolean }) => {
      const params = { params: { path: { id } } }
      await unwrap(
        on
          ? api.PUT("/api/v1/me/favorites/{id}", params)
          : api.DELETE("/api/v1/me/favorites/{id}", params)
      )
    },
    onMutate: async ({ id, on }) => {
      await queryClient.cancelQueries({ queryKey: LISTS })
      const before = queryClient.getQueriesData<MatchPage>({ queryKey: LISTS })
      queryClient.setQueriesData<MatchPage>(
        { queryKey: LISTS },
        (page) =>
          page && {
            ...page,
            items: page.items.map((m) =>
              m.id === id ? { ...m, favorite: on } : m
            ),
          }
      )
      return { before }
    },
    onError: (_e, _v, ctx) =>
      ctx?.before.forEach(([key, page]) => queryClient.setQueryData(key, page)),
    // Con el filtro Favoritas, la que se saca tiene que irse de la lista.
    onSettled: () => queryClient.invalidateQueries({ queryKey: LISTS }),
  })
}

/** (replanteo 176) Reportar a un jugador desde la página de una partida; al guardarse, el detalle se vuelve a pedir. */
export function useMatchReport(matchId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: Schemas["MatchReportBody"]) =>
      unwrap(
        api.POST("/api/v1/matches/{id}/reports", {
          params: { path: { id: matchId } },
          body,
        })
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: shellKeys.match(matchId) }),
  })
}
