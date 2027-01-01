import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"

import { SERVER_TABS } from "@/features/admin/servers/lib/search"
import { AdminServersPage } from "@/features/admin/servers/pages/AdminServersPage"

export const Route = createFileRoute("/_app/admin/servers")({
  validateSearch: z.object({
    tab: z.enum(SERVER_TABS).optional().catch(undefined),
  }),
  component: AdminServersRoute,
})

function AdminServersRoute() {
  const { tab } = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <AdminServersPage
      tab={tab ?? "servers"}
      onTab={(t) =>
        void navigate({
          search: { tab: t === "servers" ? undefined : t },
          resetScroll: false,
        })
      }
    />
  )
}
