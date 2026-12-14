import { keepPreviousData, queryOptions } from "@tanstack/react-query"

import { api, unwrap } from "@/api/client"
import type { Game } from "@/features/shell/lib/game"

export const PER = 12

/** Los mixes del juego elegido arriba (replanteo 184). */
export function eloBreakdownOptions(page: number, game: Game = "v34") {
  return queryOptions({
    queryKey: ["my-elo-breakdown", game, page] as const,
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/me/elo/breakdown", {
          params: { query: { page, per: PER, game } },
          signal,
        })
      ),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  })
}
