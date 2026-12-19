import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"

import { api, unwrap, type Schemas } from "@/api/client"
import { openSteam, rememberFrom, type SteamFrom } from "./lib"

// La cuenta oficial de Steam, para CS:GO (docs/bitacora/2026-12-18-steam-oficial-csgo). Nada de esto se pide con CS:S
// v34 elegido: ahí manda el SteamID del juego, con !claim.

export const steamKeys = {
  mine: ["steam", "account"] as const,
  admin: (id: string) => ["admin", "players", "steam-account", id] as const,
}

export const mySteamOptions = queryOptions({
  queryKey: steamKeys.mine,
  queryFn: async ({ signal }) =>
    (await unwrap(api.GET("/api/v1/steam/account", { signal }))).account,
})

/** Pide la dirección de Steam y va: en la misma pestaña, o en el navegador si es el launcher. */
export function useStartSteamLink(from: SteamFrom) {
  return useMutation({
    mutationFn: async () => {
      const { url } = await unwrap(api.POST("/api/v1/steam/link"))
      rememberFrom(from)
      openSteam(url)
    },
  })
}

export function useCompleteSteamLink() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Schemas["SteamLinkCompleteBody"]) =>
      unwrap(api.POST("/api/v1/steam/link/complete", { body })),
    // Al vincular cambian la ficha, Jugar y el equipo: se vuelve a pedir todo, sin esperarlo.
    onSuccess: () => void qc.invalidateQueries(),
  })
}

// ---------- Administración › Fichas ----------

export const adminSteamOptions = (id: string) =>
  queryOptions({
    queryKey: steamKeys.admin(id),
    queryFn: async ({ signal }) =>
      (
        await unwrap(
          api.GET("/api/v1/admin/players/{id}/steam-account", {
            params: { path: { id } },
            signal,
          })
        )
      ).account,
  })

export const STEAM_LOG_PER = 5
export const adminSteamLogOptions = (id: string, page: number) =>
  queryOptions({
    queryKey: [...steamKeys.admin(id), "log", page] as const,
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/admin/players/{id}/steam-account/log", {
          params: { path: { id }, query: { page, per: STEAM_LOG_PER } },
          signal,
        })
      ),
  })

export function useSetSteamAccount(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Schemas["AdminSteamAccountBody"]) =>
      unwrap(
        api.PUT("/api/v1/admin/players/{id}/steam-account", {
          params: { path: { id } },
          body,
        })
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: steamKeys.admin(id) }),
  })
}

export function useRemoveSteamAccount(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Schemas["AdminSteamRemoveBody"]) =>
      unwrap(
        api.POST("/api/v1/admin/players/{id}/steam-account/remove", {
          params: { path: { id } },
          body,
        })
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: steamKeys.admin(id) }),
  })
}
