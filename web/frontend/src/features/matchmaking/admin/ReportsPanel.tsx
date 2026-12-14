import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { cn } from "cn"
import { useState } from "react"
import { toast } from "sonner"

import { errorMessage } from "@/api/errors"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { KIND_LABEL } from "@/components/brand/KindBadge"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { fmtDateTime, GAME_LABEL, modeFullLabel, REASON_TEXT } from "../labels"
import { adminReportsOptions, useMmAdminMutation } from "../queries"
import { useMmSource } from "../source"
import type { MmAdminReport, MmGame, ReportStatus } from "../types"

// Administración › Baneos › Jugadores (replanteo 176; antes en Matchmaking › Reportes): moderadores y admins
// resuelven los reportes de jugadores. Las exclusiones y las sanciones de la cola están en Baneos › Matchmaking.
const kindText = (k: NonNullable<MmAdminReport["match_kind"]>) =>
  k === "mm" ? "Matchmaking" : KIND_LABEL[k]

const STATUS_TEXT: Record<ReportStatus, string> = {
  pending: "Pendiente",
  dismissed: "Descartado",
  warned: "Advertido",
  banned: "Excluido",
}

export function ReportsPanel({ game }: { game: MmGame }) {
  const source = useMmSource()
  const [filter, setFilter] = useState<"pending" | "all">("pending")
  const { data } = useQuery(adminReportsOptions(source, game))
  const list = data?.filter((r) => filter === "all" || r.status === "pending")

  return (
    <div className="flex flex-col gap-4">
      <Card variant="outline" className="flex flex-col gap-3 p-4">
        <CardHeader>
          <CardTitle className="text-[15px] font-semibold">
            Reportes de jugadores
          </CardTitle>
          <CardDescription className="text-[13px] leading-relaxed">
            Los mandan los jugadores desde la página de una partida (hasta 72 h
            después), desde la sala del matchmaking o desde el chat del grupo.
            Excluir saca al jugador solo del matchmaking de {GAME_LABEL[game]}.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex gap-1">
            {(["pending", "all"] as const).map((f) => (
              <Button
                key={f}
                size="sm"
                variant={filter === f ? "secondary" : "ghost"}
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
              >
                {f === "pending" ? "Pendientes" : "Todos"}
              </Button>
            ))}
          </div>
          {!list && <Skeleton className="h-24 w-full" />}
          {list?.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No hay reportes {filter === "pending" ? "pendientes" : ""}.
            </p>
          )}
          {!!list?.length && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Reportado</TableHead>
                  <TableHead>Motivo</TableHead>
                  <TableHead>Lo reportó</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acción</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((r) => (
                  <ReportRow key={r.id} report={r} />
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <p className="text-[13px] text-muted-foreground">
        Las sanciones de la cola y las exclusiones del matchmaking se ven y se
        levantan en la pestaña{" "}
        <Link
          to="/admin/bans"
          search={{ status: "mm" }}
          className="font-medium text-foreground underline underline-offset-4"
        >
          Baneos › Matchmaking
        </Link>
        .
      </p>
    </div>
  )
}

function ReportRow({ report: r }: { report: MmAdminReport }) {
  const source = useMmSource()
  const [days, setDays] = useState("3")
  const resolve = useMmAdminMutation(
    ({ action, d }: { action: "dismiss" | "warn" | "ban"; d?: number }) =>
      source.resolveReport(r.id, action, d)
  )
  // mutateAsync: al resolverse, la fila sale de "Pendientes" y se desmonta; los callbacks de mutate ya no correrían.
  const run = (action: "dismiss" | "warn" | "ban") =>
    resolve
      .mutateAsync({ action, d: action === "ban" ? Number(days) : undefined })
      .then(
        () => toast.success(`Reporte de ${r.reported} resuelto`),
        (e: unknown) => toast.error(errorMessage(e))
      )
  const validDays = Number(days) >= 1 && Number(days) <= 90

  return (
    <TableRow>
      <TableCell className="text-sm whitespace-nowrap text-muted-foreground">
        {fmtDateTime(r.created_at)}
      </TableCell>
      <TableCell className="font-medium">{r.reported}</TableCell>
      <TableCell>
        <div className="flex flex-col">
          <span>{REASON_TEXT[r.reason]}</span>
          {r.note && (
            <span className="max-w-64 text-xs text-muted-foreground">
              “{r.note}”
            </span>
          )}
          {/* (replanteo 93) Desde el chat del grupo: el mensaje denunciado. */}
          {r.message && (
            <span className="max-w-64 text-xs">
              Mensaje: <q className="text-muted-foreground">{r.message}</q>
            </span>
          )}
        </div>
      </TableCell>
      <TableCell className="text-sm">
        {r.reporter} ·{" "}
        {r.match_id ? (
          <Link
            to="/match/$id"
            params={{ id: r.match_id }}
            className="underline underline-offset-4"
          >
            {r.match_kind ? kindText(r.match_kind) : "Partida"}
            {r.mode ? ` ${modeFullLabel(r.mode)}` : ""}
          </Link>
        ) : r.lobby_id ? (
          <span className="font-mono">{r.mode && modeFullLabel(r.mode)}</span>
        ) : (
          <span className="text-muted-foreground">chat del grupo</span>
        )}
      </TableCell>
      <TableCell>
        <span
          className={cn(
            "text-sm",
            r.status === "pending"
              ? "text-sidebar-primary"
              : "text-muted-foreground"
          )}
        >
          {STATUS_TEXT[r.status]}
        </span>
      </TableCell>
      <TableCell className="text-right">
        {r.status === "pending" ? (
          <div className="inline-flex items-center gap-1">
            <Button
              size="sm"
              variant="ghost"
              disabled={resolve.isPending}
              onClick={() => run("dismiss")}
            >
              Descartar
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={resolve.isPending}
              onClick={() => run("warn")}
            >
              Advertir
            </Button>
            <Input
              aria-label={`Días de exclusión de ${r.reported}`}
              type="number"
              min={1}
              max={90}
              value={days}
              onChange={(e) => setDays(e.target.value)}
              className="h-7 w-14 font-mono"
            />
            <Button
              size="sm"
              variant="destructive"
              disabled={resolve.isPending || !validDays}
              onClick={() => run("ban")}
            >
              Excluir {days} d
            </Button>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        )}
      </TableCell>
    </TableRow>
  )
}
