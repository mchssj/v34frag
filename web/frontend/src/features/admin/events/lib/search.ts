import { z } from "zod"

const MARKS = ["pending", "games", "historic", "testing", "rejected"] as const
export type Mark = (typeof MARKS)[number]

export const adminEventsSearch = z.object({
  status: z
    .enum(["registration", "in_progress", "finished", "cancelled"])
    .optional()
    .catch(undefined),
  mark: z.enum(MARKS).optional().catch(undefined),
  // `?approval=pending` (el link que se comparte a mano) vale como el filtro Pendientes.
  approval: z.enum(["pending", "rejected"]).optional().catch(undefined),
  q: z.string().max(60).optional().catch(undefined),
  page: z.number().int().min(1).optional().catch(undefined),
})
export type AdminEventsSearch = z.infer<typeof adminEventsSearch>

export const MANAGE_TABS = [
  "summary",
  "draft",
  "regs",
  "seed",
  "matches",
  "config",
] as const
export type ManageTab = (typeof MANAGE_TABS)[number]
export const adminEventSearch = z.object({
  tab: z.enum(MANAGE_TABS).optional().catch(undefined),
})
