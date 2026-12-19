import { useQuery, useQueryClient } from "@tanstack/react-query"
import { TagIcon } from "lucide-react"
import { useEffect, type ReactNode } from "react"

import { useNow } from "@/features/matchmaking/useNow"

import { csgoCatalogOptions, csgoKeys, type GameItem } from "./csgo"
import { timeLeft } from "./deals"

// Ofertas de la tienda de CS:GO (replanteo 193, bitácora 2026-12-19-csgo-ofertas): 15 artículos al azar que cambian cada 2
// días. Las sortea la base; acá solo se muestran, de mayor a menor descuento.

const COUNT = 15

/** La franja de arriba de la tienda. `card` dibuja cada artículo, con la misma tarjeta del catálogo. */
export function CsgoDeals({
  user,
  card,
}: {
  user: string | null
  card: (i: GameItem) => ReactNode
}) {
  const qc = useQueryClient()
  const { data } = useQuery(
    csgoCatalogOptions(user, { deals: true, sort: "discount", per: COUNT })
  )
  const ends = data?.items[0]?.deal?.ends_at
  // Al terminar la tanda se vuelve a pedir todo: cambian también los precios de las listas de abajo.
  useEffect(() => {
    if (!ends) return
    const left = Date.parse(ends) - Date.now()
    const t = setTimeout(
      () => void qc.invalidateQueries({ queryKey: csgoKeys.all }),
      Math.max(left, 0) + 2_000
    )
    return () => clearTimeout(t)
  }, [ends, qc])
  if (!data?.items.length || !ends) return null
  return (
    <section aria-label="Ofertas" className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold">
          <TagIcon aria-hidden className="size-3.5 text-primary" /> Ofertas
        </h3>
        <EndsIn ends={ends} />
      </div>
      {/* En filas, las 15 a la vista (Daniel, 2026-12-19); en el celular, de a dos. */}
      <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(200px,1fr))]">
        {data.items.map(card)}
      </ul>
    </section>
  )
}

/** Aparte, para que el reloj no vuelva a dibujar las tarjetas. */
function EndsIn({ ends }: { ends: string }) {
  const now = useNow(true)
  return (
    <p className="text-xs text-muted-foreground">
      Cambian {timeLeft(Date.parse(ends) - now)}
    </p>
  )
}
