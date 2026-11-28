import { createFileRoute } from "@tanstack/react-router"

import { AnticheatPage } from "@/features/anticheat/AnticheatPage"

// La descarga de CMLeague Anticheat (docs/bitacora/2026-11-27-anticheat-sin-eac). _app ya exige sesión.
export const Route = createFileRoute("/_app/anticheat/")({
  component: AnticheatPage,
})
