import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"

import { api, unwrap } from "@/api/client"
import type { VpnCategory } from "../../lib/vpn"

// Freno de VPN (replanteo 165, docs/bitacora/2026-11-28-bloqueo-vpn). Solo admins.

export const VPN_PER = 15

const vpnKeys = {
  all: ["admin", "vpn"] as const,
  config: ["admin", "vpn", "config"] as const,
  stats: ["admin", "vpn", "stats"] as const,
  accounts: (q: string, c: VpnCategory | "all", page: number) =>
    ["admin", "vpn", "accounts", q, c, page] as const,
  exceptions: (page: number) => ["admin", "vpn", "exceptions", page] as const,
  blocks: (page: number) => ["admin", "vpn", "blocks", page] as const,
}

export const vpnConfigOptions = queryOptions({
  queryKey: vpnKeys.config,
  queryFn: ({ signal }) =>
    unwrap(api.GET("/api/v1/admin/vpn/config", { signal })),
})

export const vpnStatsOptions = queryOptions({
  queryKey: vpnKeys.stats,
  queryFn: ({ signal }) =>
    unwrap(api.GET("/api/v1/admin/vpn/stats", { signal })),
})

export function vpnAccountsOptions(
  q: string,
  category: VpnCategory | "all",
  page: number
) {
  return queryOptions({
    queryKey: vpnKeys.accounts(q, category, page),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/admin/vpn/accounts", {
          params: {
            query: {
              page,
              per: VPN_PER,
              ...(q ? { q } : {}),
              ...(category !== "all" ? { category } : {}),
            },
          },
          signal,
        })
      ),
    placeholderData: keepPreviousData,
  })
}

export function vpnExceptionsOptions(page: number) {
  return queryOptions({
    queryKey: vpnKeys.exceptions(page),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/admin/vpn/exceptions", {
          params: { query: { page, per: VPN_PER } },
          signal,
        })
      ),
    placeholderData: keepPreviousData,
  })
}

export function vpnBlocksOptions(page: number) {
  return queryOptions({
    queryKey: vpnKeys.blocks(page),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/admin/vpn/blocks", {
          params: { query: { page, per: VPN_PER } },
          signal,
        })
      ),
    placeholderData: keepPreviousData,
  })
}

const touched = (qc: ReturnType<typeof useQueryClient>) =>
  qc.invalidateQueries({ queryKey: vpnKeys.all })

export function useSetVpnConfig() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: { mode: "marcar" | "frenar"; block_relays: boolean }) =>
      unwrap(api.PUT("/api/v1/admin/vpn/config", { body })),
    onSuccess: (s) => {
      qc.setQueryData(vpnKeys.config, s)
      return touched(qc)
    },
  })
}

export function useAddVpnException() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: {
      player_id?: string
      user_id?: string
      note?: string
    }) => unwrap(api.POST("/api/v1/admin/vpn/exceptions", { body })),
    onSuccess: () => touched(qc),
  })
}

export function useRemoveVpnException() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.DELETE("/api/v1/admin/vpn/exceptions/{id}", {
          params: { path: { id } },
        })
      ),
    onSuccess: () => touched(qc),
  })
}
