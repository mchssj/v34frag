import { z } from "zod"

export const adminTeamsSearch = z.object({
  tab: z.enum(["moderate", "pcw_bans", "config"]).optional().catch(undefined),
  filter: z
    .enum([
      "blocked",
      "incomplete",
      "no_leader",
      "in_event",
      "reported",
      "draft",
    ])
    .optional()
    .catch(undefined),
  q: z.string().max(60).optional().catch(undefined),
  page: z.number().int().min(1).optional().catch(undefined),
  team: z.string().optional().catch(undefined),
})
export type AdminTeamsSearch = z.infer<typeof adminTeamsSearch>
