// Freno de VPN (replanteo 165, docs/bitacora/2026-11-28-bloqueo-vpn).
export type VpnCategory = "vpn" | "datacenter" | "relevo"

/** Cómo se muestra cada categoría de las listas. */
export const VPN_LABEL: Record<VpnCategory, string> = {
  vpn: "VPN",
  datacenter: "Datacenter",
  relevo: "Relevo (WARP o iCloud)",
}
