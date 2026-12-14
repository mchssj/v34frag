import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { useEffect } from "react"

import { api, unwrap, type Schemas } from "@/api/client"
import { useMe } from "@/auth/queries"
import { currentGame, GAMES, setBlockedGames, type Game } from "../lib/game"

export type GameStatus = Schemas["Game"]

export const gamesKeys = { all: ["games"] as const }

/** Los juegos con si están habilitados (replanteo 189). Pocos: una página alcanza. */
export const gamesOptions = queryOptions({
  queryKey: gamesKeys.all,
  queryFn: ({ signal }) =>
    unwrap(
      api.GET("/api/v1/games", { params: { query: { per: 50 } }, signal })
    ),
  staleTime: 60_000,
  refetchOnWindowFocus: true,
})

/** Los juegos del menú deshabilitados. Mientras no se sabe, ninguno. */
export function disabledGames(list: GameStatus[] | undefined): Game[] {
  return GAMES.filter((g) => list?.some((s) => s.code === g && !s.enabled))
}

/** Si el juego está habilitado (v34 siempre). Mientras no se sabe, sí: la base igual rechaza lo que no se puede. */
export function useGameEnabled(game: string) {
  const list = useQuery(gamesOptions).data?.items
  return game === "v34" || !list?.some((s) => s.code === game && !s.enabled)
}

/**
 * Lleva a la web lo que dice la base: quien tenía elegido un juego deshabilitado pasa a CS:S v34 (sin perder su
 * elección: vuelve sola cuando se habilita). Un admin puede seguir en él para prepararlo.
 */
export function useGameGuard() {
  const list = useQuery(gamesOptions).data?.items
  const admin = useMe().data?.role === "admin"
  const key = admin ? "" : disabledGames(list).join(",")
  const qc = useQueryClient()
  useEffect(() => {
    const before = currentGame()
    setBlockedGames(key ? (key.split(",") as Game[]) : [])
    // Pasó a otro juego: lo de la cola no lleva el juego en la clave (igual que al elegirlo arriba).
    if (currentGame() !== before)
      void qc.invalidateQueries({
        queryKey: ["mm"],
        predicate: (q) => q.queryKey[1] !== "admin",
      })
  }, [key, qc])
}

/** Habilitar o deshabilitar un juego (solo admin). */
export function useSetGameEnabled() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ code, enabled }: { code: string; enabled: boolean }) =>
      unwrap(
        api.PUT("/api/v1/admin/games/{code}", {
          params: { path: { code } },
          body: { enabled },
        })
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: gamesKeys.all }),
  })
}
