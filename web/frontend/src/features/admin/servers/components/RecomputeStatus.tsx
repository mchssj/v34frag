import { useQuery } from "@tanstack/react-query"
import {
  AlertTriangleIcon,
  LoaderCircleIcon,
  RefreshCwIcon,
} from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

import { eloRecomputeError } from "@/lib/eloRecompute"

import { ago } from "../../lib/format"
import { recomputeOptions } from "../api/queries"

const seconds = (ms: number | null) =>
  ms === null
    ? ""
    : ` en ${(ms / 1000).toLocaleString("es", { maximumFractionDigits: 1 })} s`

/**
 * El recálculo del ELO de todos (replanteo 187): corre en segundo plano, una vez por minuto si alguien lo pidió (deshacer
 * ciertos ajustes, vincular un SteamID con ELO, un mix atrasado, una PCW o cambiar el SteamID principal). Mientras tanto
 * el ELO no refleja lo que lo pidió. Sin pedidos, una línea con el último.
 */
export function RecomputeStatus() {
  const { data } = useQuery(recomputeOptions)
  if (!data) return null
  if (data.state === "idle") {
    if (!data.last_finished_at) return null
    return (
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <RefreshCwIcon aria-hidden className="size-3.5" />
        Último recálculo del ELO de todos: {ago(data.last_finished_at)}
        {data.last_matches !== null
          ? ` (${data.last_matches} mixes${seconds(data.last_duration_ms)})`
          : ""}
        .
      </p>
    )
  }
  const why = data.reasons.length ? ` Por: ${data.reasons.join(", ")}.` : ""
  if (data.state === "pending" && data.error) {
    return (
      <Alert variant="destructive">
        <AlertTriangleIcon aria-hidden />
        <AlertTitle>El recálculo del ELO falló</AlertTitle>
        <AlertDescription>
          {`Intento ${data.attempts}, ${ago(data.error_at)}: ${eloRecomputeError(data.error)}. Se vuelve a intentar solo cada minuto; mientras tanto, el ELO de los jugadores no refleja lo que lo pidió.${why}`}
        </AlertDescription>
      </Alert>
    )
  }
  return (
    <Alert role="status">
      <LoaderCircleIcon aria-hidden className="animate-spin" />
      <AlertTitle>
        {data.state === "running"
          ? "Recalculando el ELO de todos…"
          : "Recálculo del ELO pedido"}
      </AlertTitle>
      <AlertDescription>
        {data.state === "running"
          ? `Empezó ${ago(data.started_at)}. Hasta que termine, el ELO de los jugadores no refleja lo que lo pidió (por ejemplo, un «fijar» deshecho sigue valiendo).${why}`
          : `Empieza en menos de un minuto y tarda alrededor de medio minuto. Hasta que termine, el ELO de los jugadores no refleja lo que lo pidió (por ejemplo, un «fijar» deshecho sigue valiendo).${why}`}
      </AlertDescription>
    </Alert>
  )
}
