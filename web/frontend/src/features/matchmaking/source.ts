import { createContext, useContext } from "react"
import { currentGame } from "@/features/shell/lib/game"

import { authFetch } from "@/auth/authFetch"
import { errorFromResponse, networkError } from "@/api/errors"
import type { Schemas } from "@/api/client"
import { mapImage } from "@/features/maps/lib/catalog"
import type { MapEntry } from "@/features/maps/types"
import { env } from "@/lib/env"
import { syncServerClock } from "./serverClock"
import type {
  InvitePref,
  MmAcceptFilter,
  MmAcceptTime,
  MmAdminConfig,
  MmAdminLobby,
  MmAdminBan,
  MmAdminMap,
  MmAdminPenalty,
  MmAdminReport,
  MmAdminServer,
  MmChatMessage,
  MmEvent,
  MmFeed,
  MmGame,
  MmLobby,
  MmMatch,
  MmPartyChatMessage,
  MmPasswordEntry,
  MmPlayerHit,
  MmReplaceInfo,
  MmSound,
  MmState,
  MmStatsDay,
  QueuePingStatus,
  ReportReason,
} from "./types"
import { MM_ACCEPTS_PER } from "./types"

/**
 * De dónde salen los datos del matchmaking. La página no sabe si habla con la API o con la demo.
 * `subscribe` es el socket: avisa que algo cambió y devuelve cómo cortar.
 */
export type MmSource = {
  /** El estado completo, como antes (lo usan la demo y las acciones). */
  state(signal?: AbortSignal): Promise<MmState>
  /** Lo que cambia rápido: cola, sala (sin las estadísticas de la partida), grupo y contadores. */
  stateLive(signal?: AbortSignal): Promise<Partial<MmState>>
  /** Lo que casi no cambia: mi ficha, últimas partidas, amigos, sonidos y sanciones. */
  profile(signal?: AbortSignal): Promise<Partial<MmState>>
  /** La partida de una sala terminada, con las estadísticas y los clips. */
  lobbyMatch(lobbyId: string, signal?: AbortSignal): Promise<MmMatch | null>
  /** La última sala terminada, sin las estadísticas (replanteo 115). */
  lastLobby(signal?: AbortSignal): Promise<MmLobby | null>
  live(signal?: AbortSignal): Promise<MmFeed["live"]>
  feed(signal?: AbortSignal): Promise<Omit<MmFeed, "live">>
  join(mode: string, region: string | null): Promise<MmState>
  setInvitePref(pref: InvitePref): Promise<MmState>
  leave(): Promise<MmState>
  /** Aviso de la cola en Discord (#avisos). */
  queuePingStatus(signal?: AbortSignal): Promise<QueuePingStatus>
  queuePing(): Promise<QueuePingStatus>
  /** Link de reemplazo de Discord: la partida y si lo puedo tomar. */
  replaceInfo(token: string, signal?: AbortSignal): Promise<MmReplaceInfo>
  /** La sala de una partida del matchmaking terminada (el detalle de la partida); null si no es de una sala. */
  gameRoom(gameId: string, signal?: AbortSignal): Promise<MmLobby | null>
  /** Entrar como reemplazo: devuelve el estado con la sala. */
  replaceTake(token: string): Promise<MmState>
  accept(): Promise<MmState>
  decline(): Promise<MmState>
  veto(matchId: string, map: string): Promise<MmState>
  chat(matchId: string, signal?: AbortSignal): Promise<MmChatMessage[]>
  sendChat(matchId: string, message: string, teamOnly: boolean): Promise<void>
  /** Chat del grupo (replanteo 93): sin estos dos, Jugar no lo muestra. */
  partyChat?(signal?: AbortSignal): Promise<MmPartyChatMessage[]>
  sendPartyChat?(message: string): Promise<void>
  /** Denunciar fuera de una sala: al autor de un mensaje del chat del grupo, con el mensaje como prueba. */
  reportMessage?(
    messageId: string,
    reason: ReportReason,
    note: string
  ): Promise<void>
  report(
    lobbyId: string,
    playerId: string,
    reason: ReportReason,
    note: string
  ): Promise<MmState>
  commend(lobbyId: string, playerId: string): Promise<MmState>
  block(playerId: string): Promise<MmState>
  unblock(playerId: string): Promise<MmState>
  /** (replanteo 135) Solo admin. */
  setSuperBlock(playerId: string, enabled: boolean): Promise<MmState>
  setSound(soundId: string | null): Promise<MmState>
  /** Solo VIP. */
  setAutoAccept(enabled: boolean): Promise<MmState>
  /** El mapa que preveta en ese modo (solo VIP); null lo saca. */
  setPreveto(mode: string, map: string | null): Promise<MmState>
  /** Solo VIP. */
  uploadMySound(file: File): Promise<MmState>
  deleteMySound(): Promise<MmState>
  adminSounds(signal?: AbortSignal): Promise<MmSound[]>
  uploadSound(name: string, file: File): Promise<MmSound>
  deleteSound(soundId: string): Promise<void>
  /** Envía la solicitud (o la acepta, si esa persona ya te había enviado una). */
  addFriend(playerId: string): Promise<MmState>
  /** Elimina de amigos o cancela la solicitud enviada. */
  removeFriend(playerId: string): Promise<MmState>
  /** Acepta o rechaza (en silencio) la solicitud de ese jugador. */
  answerFriend(playerId: string, accept: boolean): Promise<MmState>
  searchPlayers(q: string, signal?: AbortSignal): Promise<MmPlayerHit[]>
  invite(playerId: string): Promise<MmState>
  respondInvite(inviteId: string, accept: boolean): Promise<MmState>
  leaveParty(): Promise<MmState>
  /** Solo el líder: saca a otro del grupo. */
  kickFromParty(playerId: string): Promise<MmState>
  /** Solo el líder: le pasa el liderazgo a otro del grupo. */
  promoteInParty(playerId: string): Promise<MmState>
  /** (replanteo 186) Sin juego, los de todos. */
  adminServers(game?: MmGame, signal?: AbortSignal): Promise<MmAdminServer[]>
  passwordHistory(
    serverId: string,
    signal?: AbortSignal
  ): Promise<MmPasswordEntry[]>
  rotatePassword(serverId: string): Promise<MmPasswordEntry>
  adminConfig(signal?: AbortSignal): Promise<MmAdminConfig>
  saveConfig(config: MmAdminConfig): Promise<MmAdminConfig>
  /** Imagen de la tarjeta del MVP (4:1). */
  uploadMvpImage(file: Blob): Promise<{ url: string }>
  deleteMvpImage(): Promise<{ url: null }>
  adminMaps(mode: string, signal?: AbortSignal): Promise<MmAdminMap[]>
  /** Los mapas del veto de ese modo, en orden. */
  saveMaps(mode: string, names: string[]): Promise<MmAdminMap[]>
  adminReports(game: MmGame, signal?: AbortSignal): Promise<MmAdminReport[]>
  resolveReport(
    reportId: string,
    action: "dismiss" | "warn" | "ban",
    days?: number
  ): Promise<void>
  adminBans(game: MmGame, signal?: AbortSignal): Promise<MmAdminBan[]>
  unban(userId: string, game: MmGame): Promise<void>
  adminPenalties(game: MmGame, signal?: AbortSignal): Promise<MmAdminPenalty[]>
  /** Corta la espera y baja un nivel de la escalera (replanteo 61). */
  liftPenalty(userId: string, reason: string, game: MmGame): Promise<void>
  adminStats(
    days: number,
    game?: MmGame,
    signal?: AbortSignal
  ): Promise<MmStatsDay[]>
  /** Aceptaciones (replanteo 169): por jugador, paginado, filtrado y ordenado en la base. */
  adminAcceptTimes(
    f: MmAcceptFilter,
    signal?: AbortSignal
  ): Promise<{ items: MmAcceptTime[]; total: number }>
  setServerEnabled(serverId: string, enabled: boolean): Promise<MmAdminServer>
  adminLobbies(game?: MmGame, signal?: AbortSignal): Promise<MmAdminLobby[]>
  /** Ver sala (replanteo 116): la sala completa, como la ve un jugador, con el servidor. */
  adminLobby(lobbyId: string, signal?: AbortSignal): Promise<MmLobby>
  cancelLobby(lobbyId: string): Promise<void>
  subscribe(
    onEvent: (e: MmEvent) => void,
    onStatus: (up: boolean) => void
  ): () => void
}

// Las rutas todavía no están en la OpenAPI: se llama con authFetch directo. Al existir, se pasa a
// `api.GET(...)` con `unwrap`, como el resto de las features.
async function call<T>(
  path: string,
  init?: RequestInit & { signal?: AbortSignal }
): Promise<T> {
  let res: Response
  const started = Date.now()
  try {
    res = await authFetch(`${env.apiUrl}${withGame(path)}`, init)
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e
    throw networkError()
  }
  const body: unknown = await res.json().catch(() => undefined)
  if (!res.ok) throw errorFromResponse(res, body)
  if (body && typeof body === "object" && "server_now" in body)
    syncServerClock(body.server_now, Date.now() - started)
  return body as T
}

/**
 * (replanteo 184) Las rutas de la cola llevan el juego elegido arriba: el ELO del grupo, de las invitaciones, de mi
 * tarjeta y de mis amigos es el de ese juego. La API lo lee de `?game=` en todas las de /mm.
 */
function withGame(path: string) {
  if (!path.startsWith("/api/v1/mm/") || /[?&]game=/.test(path)) return path
  return `${path}${path.includes("?") ? "&" : "?"}game=${currentGame()}`
}

const post = <T>(path: string) => call<T>(path, { method: "POST" })
const send = <T>(path: string, body: unknown, method = "POST") =>
  call<T>(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })

/** Imagen de la tarjeta del MVP, para el detalle de un mix (fuera de /play). */
export const fetchMvpImage = (signal?: AbortSignal) =>
  call<{ url: string | null }>("/api/v1/mm/mvp-image", { signal }).then(
    (r) => r.url
  )

/** La lista de una ruta, o vacía si falla: en el panel de Jugar cada parte puede faltar sola. */
const items = <T>(path: string, signal?: AbortSignal) =>
  call<{ items: T[] }>(path, { signal })
    .then((r) => r.items)
    .catch(() => [] as T[])

const mapCatalog = (game: string, signal?: AbortSignal) =>
  items<MapEntry>(
    `/api/v1/maps?include_inactive=true&per=100&game=${game}`,
    signal
  )

export function createApiSource(openSocket: MmSocketFactory): MmSource {
  return {
    uploadMvpImage: (file) => {
      const body = new FormData()
      body.set("file", file, "mvp.webp")
      return call("/api/v1/admin/mm/mvp-image", { method: "PUT", body })
    },
    deleteMvpImage: () =>
      call("/api/v1/admin/mm/mvp-image", { method: "DELETE" }),
    state: (signal) => call("/api/v1/mm/state", { signal }),
    // Rutas que ya existen. Cada una puede fallar sola (sin sesión no hay "mis partidas").
    live: async (signal) => {
      const game = currentGame()
      const live = await items<Schemas["LiveMixSummary"]>(
        `/api/v1/mixes/live?per=4&game=${game}`,
        signal
      )
      const maps = live.length ? await mapCatalog(game, signal) : []
      return live.map((m) => ({
        uid: m.uid,
        map: m.map,
        image_url: mapImage(maps, m.map),
        side1_name: m.side1.name ?? "Equipo A",
        side2_name: m.side2.name ?? "Equipo B",
        score1: m.side1.score ?? 0,
        score2: m.side2.score ?? 0,
        round: m.rounds_played,
      }))
    },
    feed: async (signal) => {
      const game = currentGame()
      const [mine, top, maps] = await Promise.all([
        items<Schemas["PlayerMatch"]>(
          `/api/v1/me/matches?per=5&game=${game}`,
          signal
        ),
        items<Schemas["RankingPlayer"]>(
          `/api/v1/ranking/players?per=5&game=${game}`,
          signal
        ),
        mapCatalog(game, signal),
      ])
      return {
        // La jugada de la semana todavía no tiene ruta.
        highlight: null,
        recent: mine.map((m) => ({
          match_id: m.match_id,
          map: m.map,
          image_url: mapImage(maps, m.map),
          won: m.won === true,
          score: `${m.score1 ?? 0} : ${m.score2 ?? 0}`,
          kills: m.kills ?? 0,
          deaths: m.deaths ?? 0,
          rating: m.rating,
          elo_delta: m.elo_delta,
        })),
        top: top.map((p) => ({
          position: p.position,
          nick: p.player.alias,
          player_id: p.player.id,
          photo_url: p.player.photo_url,
          elo: p.elo,
          level: p.level ?? 1,
        })),
      }
    },
    join: (mode, region) => send("/api/v1/mm/queue", { mode, region }),
    // Privado o Público es una preferencia más de la cuenta (ruta que ya existe).
    setInvitePref: async (mm_invites) => {
      await send("/api/v1/me/profile", { preferences: { mm_invites } }, "PATCH")
      return call("/api/v1/mm/state")
    },
    stateLive: (signal) => call("/api/v1/mm/state/live", { signal }),
    profile: (signal) => call("/api/v1/mm/profile", { signal }),
    lobbyMatch: (id, signal) =>
      call(`/api/v1/mm/lobbies/${id}/match`, { signal }),
    lastLobby: (signal) => call("/api/v1/mm/last-lobby", { signal }),
    leave: () => call("/api/v1/mm/queue", { method: "DELETE" }),
    queuePingStatus: (signal) => call("/api/v1/mm/queue/ping", { signal }),
    queuePing: () => call("/api/v1/mm/queue/ping", { method: "POST" }),
    replaceInfo: (token, signal) =>
      call(`/api/v1/mm/replace/${encodeURIComponent(token)}`, { signal }),
    replaceTake: (token) =>
      post(`/api/v1/mm/replace/${encodeURIComponent(token)}`),
    gameRoom: (id, signal) =>
      call(`/api/v1/mm/games/${encodeURIComponent(id)}/room`, { signal }),
    accept: () => post("/api/v1/mm/lobby/accept"),
    decline: () => post("/api/v1/mm/lobby/decline"),
    // Veto y chat: las rutas de partida que ya existen (la partida se crea al empezar el veto).
    veto: async (matchId, map) => {
      await send(`/api/v1/matches/${encodeURIComponent(matchId)}/veto`, { map })
      return call("/api/v1/mm/state")
    },
    chat: async (matchId, signal) =>
      (
        await call<{
          items: {
            id: number
            alias: string
            message: string
            created_at: string
            side?: 1 | 2 | null
          }[]
        }>(`/api/v1/matches/${encodeURIComponent(matchId)}/chat`, { signal })
      ).items.map((m) => ({
        id: String(m.id),
        nick: m.alias,
        team: m.side ?? null,
        message: m.message,
        created_at: m.created_at,
      })),
    sendChat: async (matchId, message, teamOnly) => {
      await send(`/api/v1/matches/${encodeURIComponent(matchId)}/chat`, {
        message,
        team_only: teamOnly,
      })
    },
    report: (lobby_id, player_id, reason, note) =>
      send("/api/v1/mm/reports", { lobby_id, player_id, reason, note }),
    // (replanteo 93) Chat del grupo: el socket avisa con 'party.chat' y la web lo vuelve a pedir.
    partyChat: async (signal) =>
      (
        await call<{
          items: {
            id: number
            player_id: string | null
            alias: string
            message: string
            created_at: string
          }[]
        }>("/api/v1/mm/party/chat", { signal })
      ).items.map((m) => ({
        id: String(m.id),
        nick: m.alias,
        message: m.message,
        created_at: m.created_at,
        player_id: m.player_id,
      })),
    sendPartyChat: async (message) => {
      await send("/api/v1/mm/party/chat", { message })
    },
    reportMessage: async (messageId, reason, note) => {
      await send(
        `/api/v1/mm/party/chat/${encodeURIComponent(messageId)}/report`,
        { reason, note: note.trim() || undefined }
      )
    },
    // Usa la búsqueda de jugadores que ya existe; el backend filtra a quién se puede invitar.
    // Búsqueda de jugadores que ya existe; mm_party_invite valida si se lo puede invitar.
    searchPlayers: async (q, signal) =>
      (
        await call<{
          items: {
            id: string
            alias: string
            elo: number | null
            level: number | null
          }[]
        }>(`/api/v1/players?q=${encodeURIComponent(q)}&per=10`, { signal })
      ).items.map((p) => ({
        player_id: p.id,
        nick: p.alias,
        elo: p.elo ?? 0,
        level: p.level ?? 1,
      })),
    commend: (lobby_id, player_id) =>
      send("/api/v1/mm/commends", { lobby_id, player_id }),
    setSound: (sound_id) =>
      send("/api/v1/mm/sounds/selected", { sound_id }, "PUT"),
    setAutoAccept: (enabled) =>
      send("/api/v1/mm/auto-accept", { enabled }, "PUT"),
    setPreveto: (mode, map) => send("/api/v1/mm/preveto", { mode, map }, "PUT"),
    uploadMySound: (file) => {
      const body = new FormData()
      body.set("file", file)
      return call("/api/v1/mm/sounds/mine", { method: "POST", body })
    },
    deleteMySound: () => call("/api/v1/mm/sounds/mine", { method: "DELETE" }),
    adminSounds: (signal) =>
      call<{ items: MmSound[] }>("/api/v1/admin/mm/sounds", { signal }).then(
        (r) => r.items
      ),
    uploadSound: (name, file) => {
      const body = new FormData()
      body.set("name", name)
      body.set("file", file)
      return call("/api/v1/admin/mm/sounds", { method: "POST", body })
    },
    deleteSound: (id) =>
      call(`/api/v1/admin/mm/sounds/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
    addFriend: (player_id) => send("/api/v1/mm/friends", { player_id }),
    answerFriend: (id, accept) =>
      post(
        `/api/v1/mm/friends/${encodeURIComponent(id)}/${accept ? "accept" : "reject"}`
      ),
    removeFriend: (id) =>
      call(`/api/v1/mm/friends/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
    block: (player_id) => send("/api/v1/mm/blocks", { player_id }),
    unblock: (id) =>
      call(`/api/v1/mm/blocks/${encodeURIComponent(id)}`, { method: "DELETE" }),
    setSuperBlock: (id, enabled) =>
      send(
        `/api/v1/mm/blocks/${encodeURIComponent(id)}/super`,
        { enabled },
        "PUT"
      ),
    invite: (player_id) => send("/api/v1/mm/party/invites", { player_id }),
    respondInvite: (id, accept) =>
      post(
        `/api/v1/mm/party/invites/${encodeURIComponent(id)}/${accept ? "accept" : "decline"}`
      ),
    leaveParty: () => call("/api/v1/mm/party", { method: "DELETE" }),
    kickFromParty: (id) =>
      call(`/api/v1/mm/party/members/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
    promoteInParty: (player_id) =>
      send("/api/v1/mm/party/leader", { player_id }),
    adminServers: (game, signal) =>
      call(`/api/v1/admin/mm/servers${game ? `?game=${game}` : ""}`, {
        signal,
      }),
    passwordHistory: (id, signal) =>
      call(`/api/v1/admin/mm/servers/${encodeURIComponent(id)}/passwords`, {
        signal,
      }),
    rotatePassword: (id) =>
      post(`/api/v1/admin/mm/servers/${encodeURIComponent(id)}/password`),
    adminConfig: (signal) => call("/api/v1/admin/mm/config", { signal }),
    saveConfig: (config) => send("/api/v1/admin/mm/config", config, "PATCH"),
    adminMaps: (mode, signal) =>
      call(`/api/v1/admin/mm/maps/${encodeURIComponent(mode)}`, { signal }),
    saveMaps: (mode, maps) =>
      send(
        `/api/v1/admin/mm/maps/${encodeURIComponent(mode)}`,
        { maps },
        "PUT"
      ),
    adminReports: (game, signal) =>
      call(`/api/v1/admin/mm/reports?game=${game}`, { signal }),
    resolveReport: (id, action, days) =>
      send(`/api/v1/admin/mm/reports/${encodeURIComponent(id)}/resolve`, {
        action,
        days,
      }),
    adminBans: (game, signal) =>
      call(`/api/v1/admin/mm/bans?game=${game}`, { signal }),
    unban: (user, game) =>
      call(`/api/v1/admin/mm/bans/${encodeURIComponent(user)}?game=${game}`, {
        method: "DELETE",
      }),
    adminPenalties: (game, signal) =>
      call(`/api/v1/admin/mm/penalties?game=${game}`, { signal }),
    liftPenalty: (user, reason, game) =>
      send(`/api/v1/admin/mm/penalties/${encodeURIComponent(user)}/lift`, {
        reason,
        game,
      }),
    adminStats: (days, game, signal) =>
      call(
        `/api/v1/admin/mm/stats?days=${days}${game ? `&game=${game}` : ""}`,
        {
          signal,
        }
      ),
    adminAcceptTimes: (f, signal) => {
      const q = new URLSearchParams({
        days: String(f.days),
        sort: f.sort,
        order: f.order,
        page: String(f.page),
        per: String(MM_ACCEPTS_PER),
      })
      if (f.signals !== undefined) q.set("signals", String(f.signals))
      if (f.q) q.set("q", f.q)
      if (f.game) q.set("game", f.game)
      return call(`/api/v1/admin/mm/accept-times?${q}`, { signal })
    },
    setServerEnabled: (id, mm_enabled) =>
      // `mm_enabled` es un campo más del PATCH de servidores que ya existe.
      send(
        `/api/v1/admin/servers/${encodeURIComponent(id)}`,
        { mm_enabled },
        "PATCH"
      ),
    adminLobbies: (game, signal) =>
      call(`/api/v1/admin/mm/lobbies${game ? `?game=${game}` : ""}`, {
        signal,
      }),
    adminLobby: (id, signal) =>
      call<MmLobby>(`/api/v1/admin/mm/lobbies/${encodeURIComponent(id)}`, {
        signal,
      }).then((l) => ({
        ...l,
        // La base los saca: son del que mira como jugador.
        reported: l.reported ?? [],
        commended: l.commended ?? null,
        elo_stake: l.elo_stake ?? null,
      })),
    cancelLobby: (id) =>
      post(`/api/v1/admin/mm/lobbies/${encodeURIComponent(id)}/cancel`),
    subscribe: openSocket,
  }
}

export type MmSocketFactory = MmSource["subscribe"]

export const MmSourceContext = createContext<MmSource | null>(null)

export function useMmSource(): MmSource {
  const source = useContext(MmSourceContext)
  if (!source) throw new Error("Falta MmSourceContext")
  return source
}
