import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"

import { api, unwrap } from "@/api/client"
import type { Game } from "@/features/shell/lib/game"
import { CONFIRM_TEXT } from "../../lib/format"
import type {
  ServerCreate,
  ServerPatch,
  DemoStatus,
  EloValues,
  AdjustInput,
} from "../types"

export const adminServerKeys = {
  all: ["admin", "servers"] as const,
  servers: (game: Game) => ["admin", "servers", "list", game] as const,
  demoSummary: (game: Game) =>
    ["admin", "servers", "demo-summary", game] as const,
  demos: (game: Game, status: DemoStatus | undefined, page: number) =>
    ["admin", "servers", "demos", game, status ?? "all", page] as const,
  workers: ["admin", "servers", "workers"] as const,
  eloConfig: ["elo", "config"] as const,
  eloPreview: (v: EloValues) => ["admin", "elo", "preview", v] as const,
  adjustments: (game: Game, page: number) =>
    ["admin", "elo", "adjustments", game, page] as const,
  recompute: ["admin", "elo", "recompute"] as const,
  pendingMixes: (game: Game) =>
    ["admin", "servers", "pending-mixes", game] as const,
  pendingMix: (id: string) => ["admin", "servers", "pending-mix", id] as const,
  staleMixes: (game: Game) =>
    ["admin", "servers", "stale-mixes", game] as const,
  playerSearch: (q: string, game: Game) =>
    ["admin", "player-search", q, game] as const,
}

// ---------- servidores ----------

// Son pocos: se piden todos los del juego elegido (replanteo 186) y los filtros de la pantalla se aplican en el navegador.
export function serversOptions(game: Game) {
  return queryOptions({
    queryKey: adminServerKeys.servers(game),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/admin/servers", {
          params: { query: { per: 100, sort: "name", order: "asc", game } },
          signal,
        })
      ),
    refetchInterval: 60_000,
  })
}

export function useCreateServer() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: ServerCreate) =>
      unwrap(api.POST("/api/v1/admin/servers", { body })),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["admin", "servers", "list"] as const }),
  })
}

export function useUpdateServer() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: ServerPatch }) =>
      unwrap(
        api.PATCH("/api/v1/admin/servers/{id}", {
          params: { path: { id } },
          body,
        })
      ),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["admin", "servers", "list"] as const }),
  })
}

export function useRotateServerToken() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.POST("/api/v1/admin/servers/{id}/token", {
          params: { path: { id } },
        })
      ),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["admin", "servers", "list"] as const }),
  })
}

/** HUD de un servidor: puerto del relay (null lo saca) y si está activo. La base valida puerto y SourceTV. */
export function useSetServerHud() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      port,
      enabled,
    }: {
      id: string
      port: number | null
      enabled: boolean
    }) =>
      unwrap(
        api.PUT("/api/v1/admin/servers/{id}/hud", {
          params: { path: { id } },
          body: { port, enabled },
        })
      ),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["admin", "servers", "list"] as const }),
  })
}

/** Clave nueva del HUD: hay que subirla al csstv_hud.cfg del servidor. */
export function useNewHudKey() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.POST("/api/v1/admin/servers/{id}/hud/key", {
          params: { path: { id } },
        })
      ),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["admin", "servers", "list"] as const }),
  })
}

export function useDeleteServer() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.DELETE("/api/v1/admin/servers/{id}", { params: { path: { id } } })
      ),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["admin", "servers", "list"] as const }),
  })
}

// ---------- demos ----------

export function demoSummaryOptions(game: Game) {
  return queryOptions({
    queryKey: adminServerKeys.demoSummary(game),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/admin/demos/summary", {
          params: { query: { game } },
          signal,
        })
      ),
    refetchInterval: 60_000,
  })
}

export const DEMOS_PER = 25

export function demosOptions(
  game: Game,
  status: DemoStatus | undefined,
  page: number
) {
  return queryOptions({
    queryKey: adminServerKeys.demos(game, status, page),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/admin/demos", {
          params: {
            query: {
              page,
              per: DEMOS_PER,
              game,
              ...(status ? { status } : {}),
            },
          },
          signal,
        })
      ),
    placeholderData: keepPreviousData,
  })
}

export function useRetryDemo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (matchId: string) =>
      unwrap(
        api.POST("/api/v1/admin/demos/{matchId}/retry", {
          params: { path: { matchId } },
        })
      ),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["admin", "servers"] as const }),
  })
}

export const workersOptions = queryOptions({
  queryKey: adminServerKeys.workers,
  queryFn: ({ signal }) =>
    unwrap(
      api.GET("/api/v1/admin/demo-workers", {
        params: { query: { per: 50 } },
        signal,
      })
    ),
})

export function useUpdateWorker() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      unwrap(
        api.PATCH("/api/v1/admin/demo-workers/{id}", {
          params: { path: { id } },
          body: { active },
        })
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: adminServerKeys.all }),
  })
}

export function useRotateWorkerToken() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.POST("/api/v1/admin/demo-workers/{id}/token", {
          params: { path: { id } },
          body: { confirm: CONFIRM_TEXT },
        })
      ),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: adminServerKeys.workers }),
  })
}

// ---------- reglas del ELO ----------

export const eloConfigOptions = queryOptions({
  queryKey: adminServerKeys.eloConfig,
  queryFn: ({ signal }) => unwrap(api.GET("/api/v1/elo/config", { signal })),
})

export function eloPreviewOptions(values: EloValues | null) {
  return queryOptions({
    queryKey: adminServerKeys.eloPreview(values ?? ({} as EloValues)),
    queryFn: ({ signal }) =>
      unwrap(api.POST("/api/v1/admin/elo/preview", { body: values!, signal })),
    enabled: values !== null,
    placeholderData: keepPreviousData,
    staleTime: Infinity,
  })
}

export function useSaveEloConfig() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (config: EloValues) =>
      unwrap(api.PUT("/api/v1/admin/elo/config", { body: { config } })),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: adminServerKeys.eloConfig }),
  })
}

// ---------- ajustes manuales ----------

export const ADJ_PER = 20

export function adjustmentsOptions(game: Game, page: number) {
  return queryOptions({
    queryKey: adminServerKeys.adjustments(game, page),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/admin/elo/adjustments", {
          params: { query: { page, per: ADJ_PER, game } },
          signal,
        })
      ),
    placeholderData: keepPreviousData,
  })
}

/** Buscador de fichas con SteamID (los ajustes las necesitan). */
export function playerSearchOptions(q: string, game: Game) {
  return queryOptions({
    queryKey: adminServerKeys.playerSearch(q, game),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/players", {
          params: {
            query: {
              q,
              per: 8,
              has_steam: "true",
              sort: "alias",
              order: "asc",
              game,
            },
          },
          signal,
        })
      ),
    enabled: q.length > 0,
    placeholderData: keepPreviousData,
  })
}

export function useAdjustElo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: AdjustInput) =>
      unwrap(api.POST("/api/v1/admin/elo/adjustments", { body })),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin", "elo"] as const })
      void qc.invalidateQueries({
        queryKey: ["admin", "player-search"] as const,
      })
      void qc.invalidateQueries({ queryKey: ["player"] as const })
    },
  })
}

/**
 * (replanteo 187) El recálculo del ELO de todos corre en segundo plano, una vez por minuto si hay un pedido. Mientras está
 * pedido o corriendo, se vuelve a pedir cada 15 s. Deshacer un ajuste lo refresca (invalida ["admin", "elo"]).
 */
export const recomputeOptions = queryOptions({
  queryKey: adminServerKeys.recompute,
  queryFn: ({ signal }) =>
    unwrap(api.GET("/api/v1/admin/elo/recompute", { signal })),
  refetchInterval: (q) =>
    q.state.data && q.state.data.state !== "idle" ? 15_000 : false,
})

export function useUndoAdjustment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) =>
      unwrap(
        api.DELETE("/api/v1/admin/elo/adjustments/{id}", {
          params: { path: { id } },
          body: { confirm: CONFIRM_TEXT },
        })
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin", "elo"] as const })
      void qc.invalidateQueries({
        queryKey: ["admin", "player-search"] as const,
      })
    },
  })
}

// ---------- mixes por revisar ----------

export function pendingMixesOptions(game: Game) {
  return queryOptions({
    queryKey: adminServerKeys.pendingMixes(game),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/matches", {
          params: {
            query: {
              kind: "mix",
              review: "pending",
              per: 50,
              sort: "played_at",
              game,
            },
          },
          signal,
        })
      ),
    refetchInterval: 60_000,
  })
}

/** El detalle trae `review_detail` (rondas, si se puede aplicar y por qué no). */
export function pendingMixOptions(id: string) {
  return queryOptions({
    queryKey: adminServerKeys.pendingMix(id),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/matches/{id}", { params: { path: { id } }, signal })
      ),
  })
}

export function staleMixesOptions(game: Game) {
  return queryOptions({
    queryKey: adminServerKeys.staleMixes(game),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/mixes/live", {
          params: { query: { stale: "true", per: 50, game } },
          signal,
        })
      ),
    refetchInterval: 60_000,
  })
}

const reviewDone = (qc: ReturnType<typeof useQueryClient>) => {
  void qc.invalidateQueries({
    queryKey: ["admin", "servers", "pending-mixes"] as const,
  })
  void qc.invalidateQueries({
    queryKey: ["admin", "servers", "stale-mixes"] as const,
  })
  void qc.invalidateQueries({ queryKey: ["mixes"] as const })
}

export function useApplyMixElo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.POST("/api/v1/admin/mixes/{id}/apply-elo", {
          params: { path: { id } },
          body: { confirm: CONFIRM_TEXT },
        })
      ),
    onSuccess: () => reviewDone(qc),
  })
}

export function useDiscardMix() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.POST("/api/v1/admin/mixes/{id}/discard", {
          params: { path: { id } },
        })
      ),
    onSuccess: () => reviewDone(qc),
  })
}

export function useCloseStaleMix() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (uid: string) =>
      unwrap(
        api.POST("/api/v1/admin/mixes/live/{uid}/close", {
          params: { path: { uid } },
        })
      ),
    onSuccess: () => reviewDone(qc),
  })
}
