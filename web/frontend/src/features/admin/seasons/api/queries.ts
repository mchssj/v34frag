import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"

import type { Game } from "@/features/shell/lib/game"
import { api, unwrap } from "@/api/client"
import { rankingKeys } from "@/features/ranking/api/queries"
import type {
  SeasonConfig,
  SeasonPatch,
  PreviewParams,
  PreviewFilter,
} from "../types"

export const seasonConfigOptions = queryOptions({
  queryKey: ["admin", "seasons", "config"] as const,
  queryFn: ({ signal }) =>
    unwrap(api.GET("/api/v1/admin/seasons/config", { signal })),
})

/** Jugadores de la temporada y cuántos llegan al mínimo, para el encabezado. */
export function seasonCountsOptions(id: string, game: Game = "v34") {
  return queryOptions({
    queryKey: ["admin", "seasons", "counts", id, game] as const,
    queryFn: async ({ signal }) => {
      const get = (eligible?: "true") =>
        unwrap(
          api.GET("/api/v1/seasons/{id}/standings", {
            params: {
              path: { id },
              query: { per: 1, game, ...(eligible ? { eligible } : {}) },
            },
            signal,
          })
        )
      const [all, ranked] = await Promise.all([get(), get("true")])
      return { players: all.total, ranked: ranked.total }
    },
  })
}

export function seasonPreviewOptions(
  p: PreviewParams,
  filter: PreviewFilter,
  q: string,
  page: number,
  game: Game = "v34"
) {
  return queryOptions({
    queryKey: [
      "admin",
      "seasons",
      "preview",
      game,
      p,
      filter,
      q,
      page,
    ] as const,
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/admin/seasons/preview", {
          params: {
            query: {
              ...p,
              reset_all: p.reset_all ? "true" : "false",
              page,
              per: 25,
              ...(filter ? { [filter]: "true" as const } : {}),
              ...(q ? { q } : {}),
              game,
            },
          },
          signal,
        })
      ),
    placeholderData: keepPreviousData,
  })
}

const touched = (qc: ReturnType<typeof useQueryClient>) => {
  void qc.invalidateQueries({ queryKey: ["admin", "seasons"] as const })
  return qc.invalidateQueries({ queryKey: rankingKeys.all })
}

export function useSaveSeasonConfig() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: SeasonConfig) =>
      unwrap(api.PUT("/api/v1/admin/seasons/config", { body })),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: seasonConfigOptions.queryKey }),
  })
}

export function useOpenSeason() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => unwrap(api.POST("/api/v1/admin/seasons", { body: {} })),
    onSuccess: () => touched(qc),
  })
}

export function usePatchSeason(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: SeasonPatch) =>
      unwrap(
        api.PATCH("/api/v1/admin/seasons/{id}", {
          params: { path: { id } },
          body,
        })
      ),
    onSuccess: () => touched(qc),
  })
}

export function useCloseSeason(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (confirm: string) =>
      unwrap(
        api.POST("/api/v1/admin/seasons/{id}/close", {
          params: { path: { id } },
          body: { confirm },
        })
      ),
    onSuccess: () => touched(qc),
  })
}
