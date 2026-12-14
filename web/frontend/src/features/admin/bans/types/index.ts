import type { Schemas } from "@/api/client"
import type { Game } from "@/features/shell/lib/game"

// Tipos del módulo (los de la API y los propios).

// Administración › Baneos: la lista única de todos los servidores (contrato admin.md).

export type Ban = Schemas["Ban"]

export type BanStatus = Ban["status"]

export type BanSource = Ban["source"]

export type BanCreate = Schemas["BanCreate"]

export type BanPatch = Schemas["BanPatch"]

/** Orden de la lista: los más recientes primero, o los que vencen antes (los permanentes al final). */
export type BanSort = "recent" | "soon"

export type BanFilters = {
  /** Los de ese juego y los de todos los juegos (replanteo 183). */
  game: Game
  source?: BanSource
  server?: string
  q?: string
  sort: BanSort
}

/** Cupo de baneos de soporte de una persona (replanteo 117). */
export type SupportQuota = Schemas["SupportQuota"]
export type BanLimits = Schemas["BanLimits"]
export type BanLimitsInput = Schemas["BanLimitsInput"]

/** Una acción del soporte (replanteo 117). */
export type SupportAction = Schemas["SupportAction"]

export type SupportActionKind = SupportAction["action"]

export type SupportActionFilters = {
  action?: SupportActionKind
  actor?: string
}

/** A quién alcanza un baneo: la ficha o, si no tiene, el SteamID. */
export type BanPerson =
  { kind: "player"; id: string } | { kind: "steam"; steamId: string }
