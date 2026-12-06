import { z } from "zod"

// "mm": las sanciones del matchmaking (cola y exclusiones), que no son baneos de los servidores.
// "comments": las denuncias de comentarios de los perfiles (replanteo 94).
// "players": los reportes de jugadores (replanteo 176), para moderadores y admins.
// "images": las denuncias del avatar, el fondo y la portada (replanteo 119, bitácora 2026-11-13-avatar-y-fondo-propios).
// "conn": los bloqueos de KACR por reconexión (replanteo 162), para soporte, moderadores y admins.
// "support": lo que hizo el soporte (replanteo 117), para moderadores y admins.
export const STATUS_TABS = [
  "active",
  "expired",
  "lifted",
  "all",
  "mm",
  "players",
  "comments",
  "tierlists",
  "images",
  "ips",
  "conn",
  "support",
] as const

/** Filtros de la URL de `/admin/bans` (todos opcionales; sin estado = Activos). */
export const banSearchSchema = z.object({
  status: z.enum(STATUS_TABS).optional().catch(undefined),
  source: z
    .enum(["web", "server", "import", "evasion", "anticheat"])
    .optional()
    .catch(undefined),
  server: z.uuid().optional().catch(undefined),
  q: z.string().max(60).optional().catch(undefined),
  sort: z.enum(["recent", "soon"]).optional().catch(undefined),
  page: z.number().int().min(1).optional().catch(undefined),
  ban: z.uuid().optional().catch(undefined),
})
