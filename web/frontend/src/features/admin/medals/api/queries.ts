import {
  infiniteQueryOptions,
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"

import { api, unwrap, type Schemas } from "@/api/client"
import type { Game } from "@/features/shell/lib/game"

// Administración › Medallas (replanteo 79, plan docs/bitacora/2026-11-04-medallas-configurables, sección 9.1).

export type MedalDefinition = Schemas["MedalDefinition"]
export type MedalDefinitionCreate = Schemas["MedalDefinitionCreate"]
export type MedalDefinitionPatch = Schemas["MedalDefinitionPatch"]

export const medalKeys = {
  all: ["medal-definitions"] as const,
  admin: () => [...medalKeys.all, "admin"] as const,
  public: () => [...medalKeys.all, "public"] as const,
}

export type MedalStatusFilter = "active" | "draft" | "archived" | undefined

/**
 * Administración › Medallas: la API filtra por estado y por juego (las del juego y las de temporada, que valen en
 * todos; replanteo 184), ordena por serie y pagina de a 60 ("Ver más").
 */
export const adminMedalsOptions = (status: MedalStatusFilter, game: Game) =>
  infiniteQueryOptions({
    queryKey: [...medalKeys.admin(), { status, game }] as const,
    queryFn: ({ pageParam, signal }) =>
      unwrap(
        api.GET("/api/v1/admin/medals/definitions", {
          params: {
            query: {
              page: pageParam,
              per: 60,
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
  })

/** Una medalla para editarla: se busca en la primera página grande (hay unas 150). */
export const adminMedalOptions = (id: string) =>
  queryOptions({
    queryKey: [...medalKeys.admin(), "one", id] as const,
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/admin/medals/definitions", {
            params: { query: { per: 200 } },
            signal,
          })
        )
      ).items.find((d) => d.id === id) ?? null,
  })

export const activeMedalsOptions = queryOptions({
  queryKey: medalKeys.public(),
  queryFn: async () =>
    (await unwrap(api.GET("/api/v1/medals/definitions"))).items,
  staleTime: 5 * 60_000,
})

/** Lo que cambia con una medalla: las listas, los perfiles y las temporadas. */
function useTouched() {
  const qc = useQueryClient()
  return () => {
    void qc.invalidateQueries({ queryKey: medalKeys.all })
    void qc.invalidateQueries({ queryKey: ["public-player"] })
  }
}

export function useCreateMedal() {
  const touched = useTouched()
  return useMutation({
    mutationFn: (body: MedalDefinitionCreate) =>
      unwrap(api.POST("/api/v1/admin/medals/definitions", { body })),
    onSuccess: touched,
  })
}

export function usePatchMedal() {
  const touched = useTouched()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: MedalDefinitionPatch }) =>
      unwrap(
        api.PATCH("/api/v1/admin/medals/definitions/{id}", {
          params: { path: { id } },
          body,
        })
      ),
    onSuccess: touched,
  })
}

export function useActivateMedal() {
  const touched = useTouched()
  return useMutation({
    mutationFn: ({ id, retroactive }: { id: string; retroactive: boolean }) =>
      unwrap(
        api.POST("/api/v1/admin/medals/definitions/{id}/activate", {
          params: { path: { id } },
          body: { retroactive },
        })
      ),
    onSuccess: touched,
  })
}

export function useArchiveMedal() {
  const touched = useTouched()
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.POST("/api/v1/admin/medals/definitions/{id}/archive", {
          params: { path: { id } },
        })
      ),
    onSuccess: touched,
  })
}

export function useDeleteMedal() {
  const touched = useTouched()
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.DELETE("/api/v1/admin/medals/definitions/{id}", {
          params: { path: { id } },
        })
      ),
    onSuccess: touched,
  })
}

/** (replanteo 184) Copia las medallas de logros de un juego a otro, como borradores. */
export function useCopyMedals() {
  const touched = useTouched()
  return useMutation({
    mutationFn: (body: Schemas["MedalCopyBody"]) =>
      unwrap(api.POST("/api/v1/admin/medals/copy", { body })),
    onSuccess: touched,
  })
}

/** "Calcular": cuántos la recibirían hoy. */
export function usePreviewMedal() {
  return useMutation({
    mutationFn: (body: Schemas["MedalPreviewBody"]) =>
      unwrap(api.POST("/api/v1/admin/medals/preview", { body })),
  })
}
