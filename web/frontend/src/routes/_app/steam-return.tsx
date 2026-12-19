import { createFileRoute } from "@tanstack/react-router"

import { SteamReturnPage } from "@/features/steam/SteamReturnPage"

// A donde vuelve Steam (docs/bitacora/2026-12-18-steam-oficial-csgo). Los datos se leen de la dirección tal como llegan.
export const Route = createFileRoute("/_app/steam-return")({
  component: SteamReturnPage,
})
