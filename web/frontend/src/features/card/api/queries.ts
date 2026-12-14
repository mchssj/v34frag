import { keepPreviousData, queryOptions } from "@tanstack/react-query"

import { api, unwrap } from "@/api/client"
import { isApiError } from "@/api/errors"
import type { Game } from "@/features/shell/lib/game"
import type { CardPeriod } from "../types"

/** Las stats de mi tarjeta en un período. */
export function cardOptions(period: CardPeriod, game: Game = "v34") {
  return queryOptions({
    queryKey: ["my-card", period, game] as const,
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/me/card", {
          params: { query: { period, game } },
          signal,
        })
      ),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    retry: (failures, e) => failures < 2 && !isApiError(e, "PLAYER_NOT_LINKED"),
  })
}
