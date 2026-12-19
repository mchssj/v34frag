import { COUNTRIES } from "@/features/profile/lib/schemas"
import type {
  Country,
  LobbyStatus,
  MmPasswordEntry,
  MmPlayer,
  MmState,
  ReportReason,
} from "./types"

/** "0:07", "1:05", "12:30". */
export function fmtClock(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

/** Segundos que faltan hasta `deadline` (0 si ya pasó o no hay). */
export function secondsLeft(deadline: string | null, now: number) {
  if (!deadline) return 0
  return Math.max(0, Math.ceil((Date.parse(deadline) - now) / 1000))
}

export const LOBBY_TITLE: Record<LobbyStatus, string> = {
  accepting: "Partida encontrada",
  veto: "Veto de mapas",
  waiting_server: "Buscando servidor",
  assigned: "Preparando el servidor",
  connecting: "Conectate al servidor",
  live: "Partida en curso",
  finished: "Partida terminada",
  cancelled: "Partida cancelada",
}

export const LOBBY_HINT: Record<LobbyStatus, string> = {
  accepting: "Acepta antes de que termine el tiempo.",
  veto: "Los capitanes banean por turnos hasta que queda un mapa.",
  waiting_server: "Los 10 aceptaron. Estamos eligiendo un servidor libre.",
  assigned: "El servidor está cambiando de mapa y poniendo la contraseña.",
  connecting: "Entra con la contraseña. La partida empieza con !ready.",
  live: "Suerte. El resultado se carga solo al terminar.",
  finished: "El ELO se actualiza en unos segundos.",
  cancelled: "",
}

/** Link de Steam que conecta con la contraseña puesta. */
export const steamConnectUrl = (address: string, password: string) =>
  `steam://connect/${address}/${encodeURIComponent(password)}`

export const connectCommand = (address: string, password: string) =>
  `connect ${address}; password ${password}`

export const maskPassword = (p: string) => "•".repeat(Math.max(6, p.length))

export const PASSWORD_KIND: Record<MmPasswordEntry["kind"], string> = {
  mix: "Del mix",
  idle: "Al azar",
}

export function passwordSetBy(e: MmPasswordEntry) {
  if (e.set_by === "plugin") return "Servidor"
  if (e.set_by === "system") return "Sistema"
  return e.set_by
}

export function teamElo(players: MmPlayer[], team: 1 | 2) {
  const list = players.filter((p) => p.team === team)
  return list.length
    ? Math.round(list.reduce((s, p) => s + p.elo, 0) / list.length)
    : 0
}

export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })

export const teamName = (team: 1 | 2) => (team === 1 ? "Equipo A" : "Equipo B")
/** El nombre del bando en la sala: el de la PCW si lo tiene, si no "Equipo A/B". */
export const sideLabel = (
  lobby: { sides?: { 1: string; 2: string } },
  team: 1 | 2
) => lobby.sides?.[team] ?? teamName(team)

/** "Preveto VIP · 3 votos": un mapa que los VIP banearon antes del veto. */
export const prevetoLabel = (ban: { vip_votes?: number | null }) => {
  const n = ban.vip_votes ?? 0
  return `Preveto VIP · ${n} ${n === 1 ? "voto" : "votos"}`
}

export const REASON_TEXT: Record<ReportReason, string> = {
  afk: "AFK",
  toxic: "Tóxico",
  cheat: "Sospecha de trampa",
  abandon: "Abandono",
  other: "Otro",
}

/** "de_dust2" → "Dust2", "cs_office" → "Office". */
export function mapLabel(name: string) {
  const base = name.replace(/^[a-z]{2,4}_/, "").replace(/_/g, " ")
  return base.charAt(0).toUpperCase() + base.slice(1)
}

/** Si una región es un país con bandera (las regiones son texto libre). */
export const isCountry = (r: string | null): r is Country =>
  !!r && (COUNTRIES as readonly string[]).includes(r)

// Varios juegos (replanteo 178, csgo_port): los modos de CSSO y CS:GO llevan el juego delante ("csgo_5v5").
export const GAME_LABEL: Record<string, string> = {
  v34: "CS:S v34",
  csso: "CS:S Offensive",
  csgo: "CS:GO",
}

/** El juego de un modo: "csgo_5v5" → "csgo". Los de v34 no llevan el juego delante. */
export const gameOfMode = (mode: string): "v34" | "csso" | "csgo" => {
  const g = mode.split("_")[0]
  return g === "csgo" || g === "csso" ? g : "v34"
}

/**
 * El estado de ese juego: lo que frena a quien mira (replanteo 183: la exclusión, la sanción y por qué no puede entrar)
 * y quiénes buscan, los activos, las partidas en vivo y los servidores (replanteo 191). Los totales suman los juegos.
 */
export const stateOfGame = (s: MmState, game: string): MmState => {
  const g = s.by_game?.[game]
  const own = g
    ? { ...s, ban: g.ban, penalty: g.penalty, block_reason: g.block_reason }
    : s
  const q = s.queue_by_game?.[game]
  if (!q) return own
  const ofGame = (x: { mode: string }) => gameOfMode(x.mode) === game
  const { by_game: servers } = s.servers
  return {
    ...own,
    queue_size: q.size,
    active_players: q.active_players,
    live_matches: q.live_matches,
    servers: servers
      ? { ...(servers[game] ?? { free: 0, total: 0 }), by_game: servers }
      : s.servers,
    queue_activity: {
      levels: q.levels,
      modes: s.queue_activity.modes.filter(ofGame),
      players: s.queue_activity.players.filter(ofGame),
    },
  }
}

/**
 * Mi cola, solo si es de ese juego (Daniel, 2026-12-19): buscando en CS:GO, con v34 elegido no tiene que decir
 * "Buscando". La cuenta sigue en la cola: Jugar lo avisa con el nombre del juego.
 */
export const queueOfGame = (
  s: Pick<MmState, "queue"> | undefined,
  game: string
) => (s?.queue && gameOfMode(s.queue.mode) === game ? s.queue : null)

/** El modo sin el juego delante: "csgo_5v5" → "5v5". */
export const modeLabel = (mode: string) => mode.replace(/^[a-z0-9]+_/, "")

/** El modo con su juego, para listas con modos de varios juegos: "csgo_5v5" → "CS:GO 5v5". */
export const modeFullLabel = (mode: string) => {
  const g = mode.includes("_") ? GAME_LABEL[mode.split("_")[0]] : undefined
  return g ? `${g} ${modeLabel(mode)}` : mode
}
