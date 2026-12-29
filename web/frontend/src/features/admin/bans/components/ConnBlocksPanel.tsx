import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { toast } from "sonner"

import { errorMessage } from "@/api/errors"
import { SearchBox } from "@/components/brand/SearchBox"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import type { Game } from "@/features/shell/lib/game"
import { fmtDateTime } from "../../lib/format"
import { EmptyState, QueryError } from "../../components/ui"
import {
  CONN_BLOCKS_PER,
  connBlocksOptions,
  useLiftConnBlock,
  type ConnBlockStatus,
} from "../api/queries"

// Administración › Baneos › Bloqueos por reconexión (replanteo 162, bitácora 2026-11-28-desbloqueo-kacr). KACR bloquea
// la IP 1 minuto a quien vuelve a conectar antes de 15 s. Soporte, moderadores y admins los levantan: el servidor hace
// removeip en menos de 5 s. El soporte ve la IP enmascarada (lo hace la base).

const ALL = "all"
const STATUS: { value: ConnBlockStatus; label: string }[] = [
  { value: "active", label: "Vigentes" },
  { value: "lifted", label: "Levantados" },
  { value: "expired", label: "Vencidos" },
  { value: "all", label: "Todos" },
]

export function ConnBlocksPanel({
  game,
  servers,
}: {
  game: Game
  /** Los del juego. */
  servers: { id: string; name: string }[]
}) {
  const [status, setStatus] = useState<ConnBlockStatus>("active")
  const [server, setServer] = useState<string | undefined>()
  const [q, setQ] = useState<string | undefined>()
  const [page, setPage] = useState(1)
  const list = useQuery(connBlocksOptions({ status, game, server, q, page }))
  const lift = useLiftConnBlock()
  const pages = list.data
    ? Math.max(1, Math.ceil(list.data.total / CONN_BLOCKS_PER))
    : 1

  return (
    <div className="flex flex-col gap-4">
      <p className="text-[13px] leading-relaxed text-muted-foreground">
        El anticheat bloquea la IP 1 minuto a quien vuelve a conectar antes de
        15 segundos (por ejemplo, con muchos <code>retry</code>). Al levantarlo,
        puede entrar enseguida: el servidor lo saca en menos de 5 segundos. En
        el juego es <code>!desbloquear</code>.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <SearchBox
          value={q}
          label="Buscar bloqueos"
          placeholder="Nick, IP o SteamID"
          onChange={(v) => {
            setQ(v)
            setPage(1)
          }}
        />
        <Select
          value={status}
          onValueChange={(v) => {
            setStatus(v as ConnBlockStatus)
            setPage(1)
          }}
        >
          <SelectTrigger aria-label="Estado" className="h-9 w-[150px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={server ?? ALL}
          onValueChange={(v) => {
            setServer(v === ALL ? undefined : v)
            setPage(1)
          }}
        >
          <SelectTrigger aria-label="Servidor" className="h-9 w-[200px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todos los servidores</SelectItem>
            {servers.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {list.isError ? (
        <QueryError error={list.error} onRetry={() => void list.refetch()} />
      ) : !list.data ? (
        <div className="flex flex-col gap-2" aria-busy>
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : list.data.items.length === 0 ? (
        <EmptyState>
          {status === "active"
            ? "No hay nadie bloqueado por reconexión ahora."
            : "Ningún bloqueo con esos filtros."}
        </EmptyState>
      ) : (
        <ul
          aria-label="Bloqueos por reconexión"
          tabIndex={0}
          className="flex max-h-[min(65dvh,40rem)] flex-col gap-2 overflow-y-auto overscroll-contain pr-1"
        >
          {list.data.items.map((b) => (
            <li
              key={b.id}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-3 py-2"
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-semibold break-all">
                  {b.nick ?? "Sin nick"}
                </span>
                <span className="text-xs text-muted-foreground">
                  <span className="font-mono">{b.ip}</span> · {b.server_name} ·{" "}
                  {fmtDateTime(b.blocked_at)}
                </span>
              </span>
              <span className="text-xs text-muted-foreground">
                {b.status === "active"
                  ? `hasta las ${fmtDateTime(b.expires_at)}`
                  : b.status === "lifted"
                    ? `levantado${b.lifted_by_name ? ` por ${b.lifted_by_name}` : ""}${b.lifted_via === "server" ? " en el juego" : ""}`
                    : "vencido"}
              </span>
              {b.status === "active" && (
                <Button
                  size="sm"
                  aria-label={`Levantar el bloqueo de ${b.nick ?? b.ip}`}
                  disabled={lift.isPending}
                  onClick={() =>
                    lift.mutate(b.id, {
                      onSuccess: () =>
                        toast.success(
                          `Listo: ${b.nick ?? "el jugador"} ya puede entrar.`
                        ),
                      onError: (err) => toast.error(errorMessage(err)),
                    })
                  }
                >
                  Levantar
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-center gap-2 text-sm">
          <Button
            size="sm"
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Anterior
          </Button>
          <span className="text-muted-foreground tabular-nums">
            {page} de {pages}
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={page >= pages}
            onClick={() => setPage((p) => p + 1)}
          >
            Siguiente
          </Button>
        </div>
      )}
    </div>
  )
}
