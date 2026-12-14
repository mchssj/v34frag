import { useQuery } from "@tanstack/react-query"
import { ArrowDownIcon, ArrowUpIcon } from "lucide-react"
import { useState, type ReactNode } from "react"

import { SearchBox } from "@/components/brand/SearchBox"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { fmtDateTime } from "../labels"
import { adminAcceptTimesOptions } from "../queries"
import { useMmSource } from "../source"
import {
  MM_ACCEPTS_PER,
  type MmAcceptFilter,
  type MmAcceptSignal,
  type MmAcceptSort,
} from "../types"
import { useGame } from "@/features/shell/lib/game"

// Administración › Matchmaking › Aceptaciones (replanteo 169, bitácora 2026-11-29-aceptar-a-mano): cuánto tarda cada
// jugador en tocar Aceptar, para ver quién usa una extensión o un programa que acepta solo. Una persona tarda distinto
// cada vez; un script, siempre lo mismo o muy poco. Las señales son avisos para mirar, no sancionan.

export const SIGNAL_TEXT: Record<
  MmAcceptSignal,
  { label: string; title: string }
> = {
  muy_rapido: {
    label: "Antes de tiempo",
    title: "Tocó Aceptar antes de 0,8 s: no se le contó",
  },
  rapido: {
    label: "Muy rápido",
    title: "La mitad de las veces acepta en menos de 1,5 s",
  },
  parejo: {
    label: "Siempre igual",
    title: "Tarda casi lo mismo cada vez (menos de 0,5 s de diferencia)",
  },
}

/** 2450 → "2,45 s". */
export const fmtMs = (ms: number | null) =>
  ms === null
    ? "—"
    : `${(ms / 1000).toLocaleString("es", { maximumFractionDigits: 2 })} s`

const COLUMNS: { key: MmAcceptSort; label: string; title?: string }[] = [
  { key: "accepts", label: "Aceptadas" },
  { key: "median_ms", label: "Mediana" },
  { key: "min_ms", label: "Más rápida" },
  {
    key: "spread_ms",
    label: "Dispersión",
    title: "Cuánto cambia de una vez a otra (desvío estándar)",
  },
  {
    key: "too_fast",
    label: "Antes de tiempo",
    title: "Veces que tocó Aceptar antes de 0,8 s",
  },
  { key: "last_at", label: "Última" },
]

export function AcceptTimesPanel() {
  const source = useMmSource()
  const [f, setF] = useState<MmAcceptFilter>({
    days: 30,
    sort: "median_ms",
    order: "asc",
    page: 1,
  })
  const set = (patch: Partial<MmAcceptFilter>) =>
    setF((x) => ({ ...x, page: 1, ...patch }))
  const game = useGame()
  const list = useQuery(adminAcceptTimesOptions(source, { ...f, game }))
  const pages = list.data
    ? Math.max(1, Math.ceil(list.data.total / MM_ACCEPTS_PER))
    : 1

  return (
    <Card variant="outline" className="flex flex-col gap-3 p-4">
      <CardHeader>
        <CardTitle className="text-[15px] font-semibold">
          Aceptaciones
        </CardTitle>
        <CardDescription className="text-[13px] leading-relaxed">
          Cuánto tarda cada jugador en tocar <strong>Aceptar</strong> desde que
          se arma la sala. Una persona tarda distinto cada vez, casi siempre más
          de 2 segundos; una extensión o un programa que acepta solo, muy poco o
          siempre lo mismo. Las que llegan antes de 0,8 s no cuentan. No entran
          el VIP que se acepta solo ni los reemplazos. Las señales son para
          mirar: no sancionan.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <SearchBox
            value={f.q}
            label="Buscar jugadores"
            placeholder="Nick o SteamID"
            onChange={(q) => set({ q })}
          />
          <div className="flex gap-1">
            {([7, 30, 90] as const).map((d) => (
              <Button
                key={d}
                size="sm"
                variant={f.days === d ? "secondary" : "ghost"}
                aria-pressed={f.days === d}
                onClick={() => set({ days: d })}
              >
                {d} días
              </Button>
            ))}
          </div>
          <Button
            size="sm"
            variant={f.signals ? "secondary" : "ghost"}
            aria-pressed={!!f.signals}
            onClick={() => set({ signals: f.signals ? undefined : true })}
          >
            Solo con señales
          </Button>
        </div>

        {list.isError ? (
          <p className="text-sm text-destructive">
            No se pudo cargar la lista.{" "}
            <button
              type="button"
              className="underline"
              onClick={() => void list.refetch()}
            >
              Reintentar
            </button>
          </p>
        ) : !list.data ? (
          <Skeleton className="h-40 w-full" />
        ) : list.data.items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {f.signals
              ? "Nadie tiene señales en este período."
              : "Nadie aceptó una partida en este período."}
          </p>
        ) : (
          <Table aria-label="Aceptaciones por jugador">
            <TableHeader>
              <TableRow>
                <TableHead>Jugador</TableHead>
                {COLUMNS.map((c) => (
                  <TableHead
                    key={c.key}
                    className="text-right"
                    aria-sort={
                      f.sort === c.key
                        ? f.order === "asc"
                          ? "ascending"
                          : "descending"
                        : undefined
                    }
                  >
                    <button
                      type="button"
                      title={c.title}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                      onClick={() =>
                        set(
                          f.sort === c.key
                            ? { order: f.order === "asc" ? "desc" : "asc" }
                            : {
                                sort: c.key,
                                order:
                                  c.key === "median_ms" ||
                                  c.key === "min_ms" ||
                                  c.key === "spread_ms"
                                    ? "asc"
                                    : "desc",
                              }
                        )
                      }
                    >
                      {c.label}
                      {f.sort === c.key &&
                        (f.order === "asc" ? (
                          <ArrowUpIcon className="size-3" aria-hidden />
                        ) : (
                          <ArrowDownIcon className="size-3" aria-hidden />
                        ))}
                    </button>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.data.items.map((r) => (
                <TableRow key={r.user_id}>
                  <TableCell>
                    <span className="flex flex-col gap-1">
                      {r.nick ? (
                        <a
                          href={`/player/${encodeURIComponent(r.nick)}`}
                          className="font-semibold break-all hover:underline"
                        >
                          {r.nick}
                        </a>
                      ) : (
                        <span className="text-muted-foreground">Sin nick</span>
                      )}
                      {r.signals.length > 0 && (
                        <span className="flex flex-wrap gap-1">
                          {r.signals.map((s) => (
                            <Badge
                              key={s}
                              variant="destructive"
                              title={SIGNAL_TEXT[s].title}
                            >
                              {SIGNAL_TEXT[s].label}
                            </Badge>
                          ))}
                        </span>
                      )}
                    </span>
                  </TableCell>
                  <Num>
                    {r.accepts}
                    {r.fast > 0 && (
                      <span className="block text-xs text-muted-foreground">
                        {r.fast} bajo 1,5 s
                      </span>
                    )}
                  </Num>
                  <Num>{fmtMs(r.median_ms)}</Num>
                  <Num>{fmtMs(r.min_ms)}</Num>
                  <Num>{fmtMs(r.spread_ms)}</Num>
                  <Num>{r.too_fast}</Num>
                  <TableCell className="text-right text-xs text-muted-foreground">
                    {fmtDateTime(r.last_at)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {pages > 1 && (
          <div className="flex items-center justify-center gap-2 text-sm">
            <Button
              size="sm"
              variant="outline"
              disabled={f.page <= 1}
              onClick={() => setF((x) => ({ ...x, page: x.page - 1 }))}
            >
              Anterior
            </Button>
            <span className="text-muted-foreground tabular-nums">
              {f.page} de {pages}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={f.page >= pages}
              onClick={() => setF((x) => ({ ...x, page: x.page + 1 }))}
            >
              Siguiente
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function Num({ children }: { children: ReactNode }) {
  return (
    <TableCell className="text-right font-mono tabular-nums">
      {children}
    </TableCell>
  )
}
