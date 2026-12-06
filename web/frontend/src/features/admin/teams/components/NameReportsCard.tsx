import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { toast } from "sonner"

import { errorMessage } from "@/api/errors"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ago } from "../../lib/format"
import {
  nameReportsOptions,
  useResolveNameReport,
  type TeamNameReport,
} from "../api/queries"

const REASON: Record<TeamNameReport["reason"], string> = {
  offensive: "Ofensivo",
  impersonation: "Suplanta a otro",
  other: "Otro motivo",
}

/**
 * Reportes de nombres abiertos (replanteo 173). "Cambiar nombre" elige el equipo para renombrarlo desde su panel;
 * el reporte se da por resuelto al guardar el nombre nuevo o con "Ya lo cambié".
 */
export function NameReportsCard({
  onPick,
}: {
  onPick: (team: { id: string; name: string }) => void
}) {
  const [page, setPage] = useState(1)
  const list = useQuery(nameReportsOptions(page))
  const resolve = useResolveNameReport()
  const act = (r: TeamNameReport, action: "dismissed" | "renamed") =>
    resolve.mutate(
      { id: r.id, action },
      {
        onSuccess: () =>
          toast.success(
            action === "dismissed"
              ? `Reporte de «${r.name}» descartado.`
              : `Reporte de «${r.name}» resuelto.`
          ),
        onError: (e) => toast.error(errorMessage(e)),
      }
    )

  if (list.isPending) return <Skeleton className="h-24 rounded-xl" />
  if (list.isError || !list.data.items.length) return null
  const { items, total, per } = list.data
  return (
    <Card variant="outline" radius="xl" className="flex flex-col gap-3 p-4">
      <h2 className="text-[15px] font-semibold">
        Nombres reportados{" "}
        <span className="font-normal text-muted-foreground">· {total}</span>
      </h2>
      <ul className="flex flex-col divide-y">
        {items.map((r) => (
          <li
            key={r.id}
            className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2 text-sm"
          >
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-medium">
                «{r.name}»
                {r.team_kind === "draft" && (
                  <Badge variant="muted" size="sm" className="ml-2">
                    Draft
                  </Badge>
                )}
              </span>
              <span className="text-xs text-muted-foreground">
                {REASON[r.reason]}
                {r.note ? `: ${r.note}` : ""} · {r.reporter_alias ?? "alguien"}{" "}
                · {ago(r.created_at)}
                {r.name !== r.team_name
                  ? ` · hoy se llama «${r.team_name}»`
                  : ""}
              </span>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={resolve.isPending}
                onClick={() => act(r, "dismissed")}
              >
                Descartar
              </Button>
              {r.name !== r.team_name ? (
                <Button
                  size="sm"
                  disabled={resolve.isPending}
                  onClick={() => act(r, "renamed")}
                >
                  Ya lo cambié
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => onPick({ id: r.team_id, name: r.team_name })}
                >
                  Cambiar nombre
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
      {total > per && (
        <div className="flex items-center justify-end gap-2 text-xs text-muted-foreground">
          <Button
            size="sm"
            variant="ghost"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            Anteriores
          </Button>
          <span>
            {page} de {Math.ceil(total / per)}
          </span>
          <Button
            size="sm"
            variant="ghost"
            disabled={page * per >= total}
            onClick={() => setPage(page + 1)}
          >
            Siguientes
          </Button>
        </div>
      )}
    </Card>
  )
}
