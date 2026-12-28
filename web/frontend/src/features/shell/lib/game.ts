import { useSyncExternalStore } from "react"

import { GAME_LABEL } from "@/features/matchmaking/labels"

/** Los juegos del menú de la barra de arriba (csgo_port). CSSO, cuando tenga servidores. */
export const GAMES = ["v34", "csgo"] as const
export type Game = (typeof GAMES)[number]

const KEY = "csstv.game"
const listeners = new Set<() => void>()
type GameChangeGuard = (next: Game, current: Game) => boolean
const gameChangeGuards = new Set<GameChangeGuard>()

// (replanteo 189) Los juegos deshabilitados, salvo para un admin (los pone useGameGuard). Elegido uno de estos, la web
// muestra CS:S v34, sin borrar la elección: vuelve sola cuando se habilita.
let blocked: readonly Game[] = []

function read(): Game {
  try {
    const v = localStorage.getItem(KEY)
    const g = (GAMES as readonly string[]).includes(v ?? "")
      ? (v as Game)
      : "v34"
    return blocked.includes(g) ? "v34" : g
  } catch {
    return "v34" // Sin localStorage (modo privado estricto): el de siempre.
  }
}

/** Registra una confirmación para no perder borradores al cambiar de juego. */
export function registerGameChangeGuard(guard: GameChangeGuard) {
  gameChangeGuards.add(guard)
  return () => {
    gameChangeGuards.delete(guard)
  }
}

/** Los juegos que no se pueden elegir (replanteo 189). */
export function setBlockedGames(games: readonly Game[]) {
  if (games.join() === blocked.join()) return
  blocked = games
  listeners.forEach((l) => l())
}

/** Si el juego se puede elegir arriba. */
export const isBlocked = (g: string) =>
  (blocked as readonly string[]).includes(g)

function subscribe(cb: () => void) {
  listeners.add(cb)
  const other = (e: StorageEvent) => e.key === KEY && cb() // Otra pestaña.
  window.addEventListener("storage", other)
  return () => {
    listeners.delete(cb)
    window.removeEventListener("storage", other)
  }
}

/** El juego elegido arriba: Jugar, Ranking y la Tienda arrancan en él. Se guarda en el navegador. */
export const useGame = (): Game =>
  useSyncExternalStore(subscribe, read, (): Game => "v34")

export function setGame(g: Game) {
  if (isBlocked(g)) return // (replanteo 189) Deshabilitado: no se elige (un aviso de ese juego no cambia la web).
  const current = read()
  if (current === g) return
  if ([...gameChangeGuards].some((guard) => !guard(g, current))) return
  try {
    localStorage.setItem(KEY, g)
  } catch {
    // Sin localStorage no se puede elegir: queda el de siempre.
  }
  listeners.forEach((l) => l())
}

/** Acepta cualquier código: una medalla o una partida puede ser de un juego que todavía no está en el menú (CSSO). */
export const gameLabel = (g: string) => GAME_LABEL[g] ?? g

/** El juego de una cosa (torneo, equipo, partida) para pedir lo suyo: uno que todavía no está en el menú (CSSO) usa v34. */
export const asGame = (g: string | null | undefined): Game =>
  (GAMES as readonly string[]).includes(g ?? "") ? (g as Game) : "v34"

/** El juego elegido arriba, fuera de un componente (los loaders de las rutas). */
export const currentGame = read

/** Con qué se reconoce a un jugador en ese juego (replanteo 190): en CS:GO, su cuenta de Steam; en v34, su SteamID. */
export const idLabel = (g: string | null | undefined) =>
  g === "csgo" ? "cuenta de Steam" : "SteamID"

/** Dónde vale un baneo: `null` es en todos los juegos (replanteo 183). */
export const scopeLabel = (g: string | null) =>
  g === null ? "Todos los juegos" : (GAME_LABEL[g] ?? g)

/** Lo mismo, dentro de una frase: "baneado en todos los juegos". */
export const inScope = (g: string | null) =>
  g === null ? "todos los juegos" : scopeLabel(g)

/** Los equipos de ese juego (replanteo 183). Uno sin juego, de una respuesta vieja, es de v34. */
export const teamsOf = <T extends { game?: string }>(
  teams: T[] | undefined,
  game: Game
) => (teams ?? []).filter((t) => (t.game ?? "v34") === game)

/** Lo que vale en un juego: lo suyo y lo de todos. */
export const inGame =
  (game: Game) =>
  <T extends { game: string | null } | null>(x: T): x is NonNullable<T> =>
    !!x && (x.game === null || x.game === game)
