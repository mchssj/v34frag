import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"

import { api, unwrap } from "@/api/client"
import type { Game } from "@/features/shell/lib/game"

// La página de PCW contra la API (bitácora 2026-11-08-pcw-real). Las acciones vuelven a pedir lo que cambió.

export const pcwKeys = {
  all: ["pcw"] as const,
  posts: (game: Game) => ["pcw", "posts", game] as const,
  myPost: ["pcw", "my-post"] as const,
  myMatches: (game: Game) => ["pcw", "my-matches", game] as const,
  context: (game: Game) => ["pcw", "context", game] as const,
  results: (game: Game) => ["pcw", "results", game] as const,
  formats: ["pcw", "formats"] as const,
  servers: (game: Game) => ["pcw", "servers", game] as const,
}

/** El tablón cambia con las ofertas de los demás: se refresca cada 20 s. */
const BOARD_MS = 20_000

// (replanteo 185) Las PCW son del juego elegido arriba: el tablón, mis PCW, el contexto, los resultados y los servidores.
export const pcwPostsOptions = (game: Game) =>
  queryOptions({
    queryKey: pcwKeys.posts(game),
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/pcw/posts", {
            params: {
              query: { per: 100, sort: "created_at", order: "desc", game },
            },
            signal,
          })
        )
      ).items,
    refetchInterval: BOARD_MS,
  })

export const myPcwPostOptions = queryOptions({
  queryKey: pcwKeys.myPost,
  queryFn: ({ signal }) => unwrap(api.GET("/api/v1/me/pcw/post", { signal })),
  refetchInterval: BOARD_MS,
})

/** Las próximas y las últimas: las 50 más nuevas por hora. Con una reserva abierta se refresca cada 10 s. */
export const myPcwMatchesOptions = (game: Game) =>
  queryOptions({
    queryKey: pcwKeys.myMatches(game),
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/me/pcw/matches", {
            params: {
              query: { per: 50, sort: "starts_at", order: "desc", game },
            },
            signal,
          })
        )
      ).items,
    refetchInterval: (q) =>
      q.state.data?.some((m) => m.booking) ? 10_000 : BOARD_MS,
  })

export const pcwContextOptions = (game: Game) =>
  queryOptions({
    queryKey: pcwKeys.context(game),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/me/pcw/context", {
          params: { query: { game } },
          signal,
        })
      ),
    staleTime: 60_000,
  })

/** Las últimas PCW jugadas de todos: la actividad del costado. */
export const pcwResultsOptions = (game: Game) =>
  queryOptions({
    queryKey: pcwKeys.results(game),
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/matches", {
            params: {
              query: {
                kind: "pcw",
                status: "finished",
                per: 20,
                sort: "played_at",
                order: "desc",
                game,
              },
            },
            signal,
          })
        )
      ).items,
    staleTime: 60_000,
  })

export const pcwFormatsOptions = queryOptions({
  queryKey: pcwKeys.formats,
  queryFn: ({ signal }) => unwrap(api.GET("/api/v1/pcw/formats", { signal })),
  staleTime: 10 * 60_000,
})

/** Servidores libres y aptos para PCW. */
export const pcwServersOptions = (game: Game) =>
  queryOptions({
    queryKey: pcwKeys.servers(game),
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/servers/free", {
            params: { query: { kind: "pcw", per: 100, game } },
            signal,
          })
        )
      ).items,
    refetchInterval: 30_000,
  })

function usePcwMutation<V, R>(fn: (v: V) => Promise<R>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSettled: () => qc.invalidateQueries({ queryKey: pcwKeys.all }),
  })
}

export type PublishBody = {
  best_of: 1 | 3 | 5
  starts_at?: string
  note?: string
  map_pool?: string[] | null
  game?: Game
  team_id?: string
  name?: string
  players: string[]
  guests: string[]
}

export const usePublishPcw = () =>
  usePcwMutation((body: PublishBody) =>
    unwrap(api.POST("/api/v1/pcw/posts", { body }))
  )

export const useCancelPcwPost = () =>
  usePcwMutation((id: string) =>
    unwrap(api.DELETE("/api/v1/pcw/posts/{id}", { params: { path: { id } } }))
  )

export type OfferBody = Omit<PublishBody, "best_of" | "note" | "map_pool">

export const useSendOffer = () =>
  usePcwMutation(({ postId, body }: { postId: string; body: OfferBody }) =>
    unwrap(
      api.POST("/api/v1/pcw/posts/{id}/offers", {
        params: { path: { id: postId } },
        body,
      })
    )
  )

export const useWithdrawOffer = () =>
  usePcwMutation((id: string) =>
    unwrap(api.DELETE("/api/v1/pcw/offers/{id}", { params: { path: { id } } }))
  )

export const useChooseOffer = () =>
  usePcwMutation((id: string) =>
    unwrap(
      api.POST("/api/v1/pcw/offers/{id}/choose", { params: { path: { id } } })
    )
  )

export const useCancelPcwMatch = () =>
  usePcwMutation((id: string) =>
    unwrap(
      api.POST("/api/v1/pcw/matches/{id}/cancel", { params: { path: { id } } })
    )
  )

/** "Estamos listos" y "Ya no estamos listos" (replanteo 56). */
export const usePcwReady = () =>
  usePcwMutation(({ id, ready }: { id: string; ready: boolean }) =>
    ready
      ? unwrap(
          api.POST("/api/v1/matches/{id}/ready", { params: { path: { id } } })
        )
      : unwrap(
          api.DELETE("/api/v1/matches/{id}/ready", { params: { path: { id } } })
        )
  )
