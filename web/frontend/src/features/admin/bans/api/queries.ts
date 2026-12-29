import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"

import { api, unwrap } from "@/api/client"
import type { Game } from "@/features/shell/lib/game"
import type {
  Ban,
  BanStatus,
  BanCreate,
  BanPatch,
  BanFilters,
  BanLimitsInput,
  BanPerson,
  SupportActionFilters,
} from "../types"

export const BANS_PER = 25

export const banKeys = {
  all: ["admin", "bans"] as const,
  list: (status: BanStatus | undefined, f: BanFilters, page: number) =>
    ["admin", "bans", "list", status ?? "all", f, page] as const,
  count: (status: BanStatus, f: BanFilters) =>
    ["admin", "bans", "count", status, f] as const,
  person: (key: string, game: Game) =>
    ["admin", "bans", "person", key, game] as const,
}

const filterQuery = (f: BanFilters) => ({
  game: f.game,
  ...(f.source ? { source: f.source } : {}),
  ...(f.server ? { server: f.server } : {}),
  ...(f.q ? { q: f.q } : {}),
})

export function bansOptions(
  status: BanStatus | undefined,
  f: BanFilters,
  page: number
) {
  return queryOptions({
    queryKey: banKeys.list(status, f, page),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/bans", {
          params: {
            query: {
              page,
              per: BANS_PER,
              ...(status ? { status } : {}),
              ...filterQuery(f),
              ...(f.sort === "soon"
                ? { sort: "expires_at" as const, order: "asc" as const }
                : {}),
            },
          },
          signal,
        })
      ),
    placeholderData: keepPreviousData,
  })
}

/** Total de un estado con los mismos filtros, para las pestañas (la API no tiene estadísticas). */
export function banCountOptions(status: BanStatus, f: BanFilters) {
  return queryOptions({
    queryKey: banKeys.count(status, f),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/bans", {
          params: { query: { status, per: 1, ...filterQuery(f) } },
          signal,
        })
      ),
    select: (page) => page.total,
    placeholderData: keepPreviousData,
  })
}

/** Baneos activos del juego elegido, para el contador del sidebar. */
export const activeBanCountOptions = (game: Game) =>
  banCountOptions("active", { game, sort: "recent" })

export function banPerson(b: Ban): BanPerson | null {
  if (b.player) return { kind: "player", id: b.player.id }
  return b.steam_id ? { kind: "steam", steamId: b.steam_id } : null
}

/** Los baneos de esa persona que valen en el juego: los de la ficha, o la búsqueda por SteamID si no tiene ficha. */
export function personBansOptions(p: BanPerson | null, game: Game) {
  return queryOptions({
    queryKey: banKeys.person(
      p ? (p.kind === "player" ? `p:${p.id}` : `s:${p.steamId}`) : "",
      game
    ),
    queryFn: ({ signal }) =>
      p?.kind === "player"
        ? unwrap(
            api.GET("/api/v1/players/{id}/bans", {
              params: { path: { id: p.id }, query: { per: 50, game } },
              signal,
            })
          )
        : unwrap(
            api.GET("/api/v1/bans", {
              params: { query: { q: p?.steamId ?? "", per: 50, game } },
              signal,
            })
          ),
    enabled: p !== null,
  })
}

/**
 * Baneos activos de una ficha o un SteamID, para avisar que el nuevo los reemplaza. Por la ficha, no por el apodo:
 * el buscador no encuentra apodos con guion bajo.
 */
export function activeBansForOptions(p: BanPerson | null) {
  return queryOptions({
    queryKey: [
      "admin",
      "bans",
      "active-for",
      p ? (p.kind === "player" ? `p:${p.id}` : `s:${p.steamId}`) : "",
    ] as const,
    queryFn: ({ signal }) =>
      p?.kind === "player"
        ? unwrap(
            api.GET("/api/v1/players/{id}/bans", {
              params: {
                path: { id: p.id },
                query: { status: "active", per: 50 },
              },
              signal,
            })
          )
        : unwrap(
            api.GET("/api/v1/bans", {
              params: {
                query: { status: "active", q: p?.steamId ?? "", per: 50 },
              },
              signal,
            })
          ),
    enabled: p !== null,
  })
}

/** Cupo de baneos de soporte del jugador, si ya está baneado y los límites que valen (replanteos 117 y 121). */
export function supportQuotaOptions(p: BanPerson | null, game: Game | null) {
  return queryOptions({
    queryKey: [
      "admin",
      "bans",
      "support-quota",
      p ? (p.kind === "player" ? `p:${p.id}` : `s:${p.steamId}`) : "",
      game,
    ] as const,
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/admin/bans/support-quota", {
          params: {
            query: {
              ...(p?.kind === "player"
                ? { player_id: p.id }
                : { steam_id: p?.kind === "steam" ? p.steamId : "" }),
              // Sin juego, si está baneado en cualquiera: es lo que frena un baneo en todos los juegos.
              ...(game ? { game } : {}),
            },
          },
          signal,
        })
      ),
    enabled: p !== null,
  })
}

/** Los límites del soporte: minutos, y baneos por jugador en tantos días (replanteo 121). */
export function banLimitsOptions(enabled = true) {
  return queryOptions({
    queryKey: ["admin", "bans", "limits"] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET("/api/v1/admin/bans/limits", { signal })),
    enabled,
  })
}

/** Guarda los límites del soporte (solo un admin). */
export function useSaveBanLimits() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: BanLimitsInput) =>
      unwrap(api.PUT("/api/v1/admin/bans/limits", { body })),
    onSuccess: (saved) => {
      qc.setQueryData(["admin", "bans", "limits"], saved)
      void qc.invalidateQueries({
        queryKey: ["admin", "bans", "support-quota"],
      })
    },
  })
}

export const SUPPORT_ACTIONS_PER = 25

/** Baneos › Actividad del soporte (moderadores y admins, replanteo 117). */
export function supportActionsOptions(f: SupportActionFilters, page: number) {
  return queryOptions({
    queryKey: ["admin", "bans", "support-actions", f, page] as const,
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/admin/support-actions", {
          params: {
            query: {
              page,
              per: SUPPORT_ACTIONS_PER,
              ...(f.action ? { action: f.action } : {}),
              ...(f.actor ? { actor: f.actor } : {}),
            },
          },
          signal,
        })
      ),
    placeholderData: keepPreviousData,
  })
}

const touchedBans = (qc: ReturnType<typeof useQueryClient>) => {
  void qc.invalidateQueries({ queryKey: banKeys.all })
  void qc.invalidateQueries({ queryKey: ["player"] as const })
}

export function useCreateBan() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: BanCreate) =>
      unwrap(api.POST("/api/v1/admin/bans", { body })),
    onSuccess: () => touchedBans(qc),
  })
}

export function useUpdateBan() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: BanPatch }) =>
      unwrap(
        api.PATCH("/api/v1/admin/bans/{id}", { params: { path: { id } }, body })
      ),
    onSuccess: () => touchedBans(qc),
  })
}

export function useLiftBan() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      unwrap(
        api.POST("/api/v1/admin/bans/{id}/lift", {
          params: { path: { id } },
          body: { reason },
        })
      ),
    onSuccess: () => touchedBans(qc),
  })
}

// ---------- baneo por IP (replanteo 149, docs/bitacora/2026-11-26-baneo-por-ip) ----------

const ipKeys = {
  ban: (id: string) => ["admin", "ban-ips", id] as const,
  candidates: (player: string) => ["admin", "ip-candidates", player] as const,
  range: (range: string) => ["admin", "ip-range", range] as const,
}

export function banIpsOptions(banId: string, page: number) {
  return queryOptions({
    queryKey: [...ipKeys.ban(banId), page] as const,
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/admin/bans/{id}/ips", {
          params: { path: { id: banId }, query: { page, per: 50 } },
          signal,
        })
      ),
  })
}

export function ipCandidatesOptions(playerId: string, page: number) {
  return queryOptions({
    queryKey: [...ipKeys.candidates(playerId), page] as const,
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/admin/ip-candidates", {
          params: { query: { player_id: playerId, page, per: 50 } },
          signal,
        })
      ),
  })
}

/** Las fichas y cuentas que usaron alguna IP del rango: a quién afecta banearlo. */
export function ipRangeAccountsOptions(range: string, page = 1) {
  return queryOptions({
    queryKey: [...ipKeys.range(range), page] as const,
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/admin/ip-ranges/accounts", {
          params: { query: { range, page, per: 50 } },
          signal,
        })
      ),
    enabled: range.length > 0,
    placeholderData: keepPreviousData,
  })
}

/** Los baneos por IP sin ficha: los !banip de los servidores (replanteo 151). */
export const LOOSE_BAN_IPS_PER = 50

export function looseBanIpsOptions(game: Game, page: number) {
  return queryOptions({
    queryKey: ["admin", "ban-ips", "loose", game, page] as const,
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/admin/ban-ips", {
          params: { query: { page, per: LOOSE_BAN_IPS_PER, game } },
          signal,
        })
      ),
    placeholderData: keepPreviousData,
  })
}

const touchedIps = (qc: ReturnType<typeof useQueryClient>) => {
  void qc.invalidateQueries({ queryKey: ["admin", "ban-ips"] as const })
  void qc.invalidateQueries({ queryKey: ["admin", "ip-candidates"] as const })
}

export function useSetBanIps(banId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (ips: string[]) =>
      unwrap(
        api.PUT("/api/v1/admin/bans/{id}/ips", {
          params: { path: { id: banId } },
          body: { ips },
        })
      ),
    onSuccess: () => touchedIps(qc),
  })
}

export function useLiftBanIp() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.DELETE("/api/v1/admin/ban-ips/{id}", { params: { path: { id } } })
      ),
    onSuccess: () => touchedIps(qc),
  })
}

/** Banear una IP o rango sin ficha (replanteo 152): con motivo y como mucho 30 días. */
export function useAddLooseBanIp() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: {
      ip: string
      reason: string
      minutes: number
      /** `null`: en todos los juegos. */
      game: Game | null
      except_players?: string[]
      except_users?: string[]
    }) => unwrap(api.POST("/api/v1/admin/ban-ips", { body })),
    onSuccess: () => touchedIps(qc),
  })
}

// Excepciones (replanteo 150).

export function useAddBanIp(banId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: {
      ip: string
      except_players?: string[]
      except_users?: string[]
      /** Hasta que venza el baneo (permanente si el baneo lo es); sin esto, como mucho 30 días. */
      full?: boolean
    }) =>
      unwrap(
        api.POST("/api/v1/admin/bans/{id}/ip", {
          params: { path: { id: banId } },
          body,
        })
      ),
    onSuccess: () => touchedIps(qc),
  })
}

export function useAddBanIpException() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      banIpId,
      ...body
    }: {
      banIpId: string
      player_id?: string
      user_id?: string
    }) =>
      unwrap(
        api.POST("/api/v1/admin/ban-ips/{id}/exceptions", {
          params: { path: { id: banIpId } },
          body,
        })
      ),
    onSuccess: () => touchedIps(qc),
  })
}

export function useRemoveBanIpException() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.DELETE("/api/v1/admin/ban-ip-exceptions/{id}", {
          params: { path: { id } },
        })
      ),
    onSuccess: () => touchedIps(qc),
  })
}

// Bloqueos de KACR por reconexión (replanteo 162): duran 1 minuto, así que la lista se pide cada 10 s.
export type ConnBlockStatus = "active" | "lifted" | "expired" | "all"
export const CONN_BLOCKS_PER = 25

export function connBlocksOptions(f: {
  status: ConnBlockStatus
  game: Game
  server?: string
  q?: string
  page: number
}) {
  return queryOptions({
    queryKey: ["admin", "conn-blocks", f] as const,
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/admin/conn-blocks", {
          params: {
            query: {
              status: f.status,
              game: f.game,
              server: f.server,
              q: f.q,
              page: f.page,
              per: CONN_BLOCKS_PER,
            },
          },
          signal,
        })
      ),
    placeholderData: keepPreviousData,
    refetchInterval: 10_000,
  })
}

export function useLiftConnBlock() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.POST("/api/v1/admin/conn-blocks/{id}/lift", {
          params: { path: { id } },
        })
      ),
    onSettled: () =>
      qc.invalidateQueries({ queryKey: ["admin", "conn-blocks"] as const }),
  })
}
