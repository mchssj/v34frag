import { queryOptions } from "@tanstack/react-query"

import { api, unwrap } from "@/api/client"
import type { Game } from "@/features/shell/lib/game"

export const mapKeys = {
  all: ["maps"] as const,
  game: (game: Game) => ["maps", game] as const,
}

/** (replanteo 185) El catálogo de mapas de un juego: cada juego tiene el suyo. Sin juego, el de CS:S v34. */
export const mapsOptions = (game: Game = "v34") =>
  queryOptions({
    queryKey: mapKeys.game(game),
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/maps", {
            params: { query: { include_inactive: "true", per: 100, game } },
            signal,
          })
        )
      ).items,
    staleTime: 10 * 60_000,
  })
