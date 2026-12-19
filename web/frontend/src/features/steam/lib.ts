import { isApiError } from "@/api/errors"
import { inLauncher } from "@/lib/launcher"

/** CS:GO independiente en Steam: es gratis (App ID 4465480). */
export const CSGO_STORE_URL = "https://store.steampowered.com/app/4465480/"

/** Desde dónde se empezó a vincular: al volver de Steam se regresa ahí. */
export type SteamFrom = "play" | "link"
const KEY = "csstv.steam-from"

export function rememberFrom(from: SteamFrom) {
  try {
    sessionStorage.setItem(KEY, from)
  } catch {
    // Sin sessionStorage se vuelve a Vinculación.
  }
}
export function readFrom(): SteamFrom {
  try {
    return sessionStorage.getItem(KEY) === "play" ? "play" : "link"
  } catch {
    return "link"
  }
}

/** El launcher no sale de cmleague.lat: Steam se abre en el navegador y la ventana espera. */
export function openSteam(url: string) {
  if (inLauncher()) window.open(url, "_blank", "noopener")
  else window.location.assign(url)
}

/** Lo que trae Steam al volver, tal como llegó (la firma no admite cambios). Null: no es una vuelta de Steam. */
export function readReturn(search: string) {
  const all = new URLSearchParams(search)
  const state = all.get("state") ?? ""
  const openid: Record<string, string> = {}
  for (const [k, v] of all)
    if (/^openid\.[a-z0-9_.]{1,40}$/i.test(k)) openid[k] = v
  if (!/^[0-9a-f]{64}$/.test(state) || !openid["openid.mode"]) return null
  return { state, openid, cancelled: openid["openid.mode"] === "cancel" }
}

export type MissingSteam = { me: boolean; others: string[] }

/** Buscar partida de CS:GO sin Steam vinculado: a quién le falta. Null si el error es otro. */
export function missingSteam(e: unknown): MissingSteam | null {
  if (!isApiError(e, "STEAM_NOT_LINKED")) return null
  const list = e.data?.others
  const others = Array.isArray(list)
    ? list.filter((x): x is string => typeof x === "string")
    : []
  // Sin el detalle, se toma como que le falta a quien mira.
  return { me: e.data?.me === true || others.length === 0, others }
}

/** "A Ana le falta…" / "A Ana y Beto les falta…". */
export function othersText(others: string[]) {
  if (others.length === 0) return null
  const names =
    others.length === 1
      ? others[0]
      : `${others.slice(0, -1).join(", ")} y ${others.at(-1)}`
  return `A ${names} ${others.length === 1 ? "le" : "les"} falta vincular su cuenta de Steam.`
}
