import { useQuery } from "@tanstack/react-query"
import { useId, useState } from "react"
import { toast } from "sonner"

import { errorMessage } from "@/api/errors"
import { QueryState } from "@/components/brand/QueryState"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { fmtDateTime } from "../../lib/format"
import {
  LOOSE_BAN_IPS_PER,
  looseBanIpsOptions,
  useAddLooseBanIp,
  useLiftBanIp,
} from "../api/queries"
import { gameLabel, scopeLabel, useGame } from "@/features/shell/lib/game"
import { AllGamesCheck } from "./AllGamesCheck"
import { BannedIp } from "./BanIpsSection"
import { RangeExceptionsList, useRangeExceptions } from "./RangeExceptions"

// Los baneos por IP sin ficha (replanteos 151 y 152): los !banip de los servidores y los que se ponen desde acá. Valen
// en los servidores y la web de un juego, o de todos (replanteo 183), con las mismas excepciones. Desde la web, hasta 30 días o permanente (replanteo 153).

const DURATIONS = [
  { minutes: 60, label: "1 hora" },
  { minutes: 1440, label: "1 día" },
  { minutes: 10080, label: "7 días" },
  { minutes: 43200, label: "30 días" },
  { minutes: 0, label: "Permanente" },
] as const

export function ServerIpBansPanel() {
  const game = useGame()
  // Al cambiar de juego vuelve a la primera página.
  const [at, setAt] = useState({ game, page: 1 })
  const page = at.game === game ? at.page : 1
  const setPage = (n: number) => setAt({ game, page: n })
  const query = useQuery(looseBanIpsOptions(game, page))
  const lift = useLiftBanIp()
  const [open, setOpen] = useState(false)
  const pages = query.data ? Math.max(1, Math.ceil(query.data.total / LOOSE_BAN_IPS_PER)) : 1

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start gap-3">
        <p className="flex-1 text-[13px] leading-relaxed text-muted-foreground">
          IPs y rangos baneados sin ficha: desde la web o con{" "}
          <code>!banip</code> en un servidor. Valen en los servidores y en la
          cola de {gameLabel(game)} (o de todos los juegos, si lo dice), y no
          dejan crear cuentas. Los de una ficha están en el detalle de su baneo.
        </p>
        {!open && (
          <Button variant="destructive" onClick={() => setOpen(true)}>
            Banear IP o rango
          </Button>
        )}
      </div>
      {open && <LooseBanForm onClose={() => setOpen(false)} />}
      <QueryState q={query}>
        {(data) =>
          query.isPlaceholderData ? (
            <Skeleton className="h-20 rounded-lg" />
          ) : data.items.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No hay IPs baneadas sin ficha.
            </p>
          ) : (
            <ul
              aria-label="IPs baneadas sin ficha"
              tabIndex={0}
              className="flex max-h-[min(60dvh,40rem)] flex-col gap-2 overflow-y-auto overscroll-contain pr-1"
            >
              {data.items.map((ip) => (
                <BannedIp
                  key={ip.id}
                  ip={ip}
                  playerId={null}
                  detail={[
                    ip.game === null && scopeLabel(null),
                    ip.reason && `Motivo: ${ip.reason}`,
                    ip.created_by_name && `por ${ip.created_by_name}`,
                    ip.server_name ? `en ${ip.server_name}` : "desde la web",
                    fmtDateTime(ip.created_at),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                  lifting={lift.isPending}
                  onLift={() =>
                    lift.mutate(ip.id, {
                      onSuccess: () => toast.success(`${ip.ip} levantada.`),
                      onError: (err) => toast.error(errorMessage(err)),
                    })
                  }
                />
              ))}
            </ul>
          )
        }
      </QueryState>
      {pages > 1 && (
        <div className="flex items-center justify-center gap-2 text-sm">
          <Button size="sm" variant="outline" disabled={page <= 1 || query.isPlaceholderData} onClick={() => setPage(page - 1)}>
            Anterior
          </Button>
          <span className="text-muted-foreground tabular-nums">{page} de {pages}</span>
          <Button size="sm" variant="outline" disabled={page >= pages || query.isPlaceholderData} onClick={() => setPage(page + 1)}>
            Siguiente
          </Button>
        </div>
      )}
    </div>
  )
}

/** IP o rango, motivo y duración; con "Revisar", a quién alcanza y las excepciones antes de banear. */
function LooseBanForm({ onClose }: { onClose: () => void }) {
  const id = useId()
  const [typed, setTyped] = useState("")
  const [reason, setReason] = useState("")
  const [minutes, setMinutes] = useState<number>(1440)
  const [preview, setPreview] = useState("")
  const game = useGame()
  const [allGames, setAllGames] = useState(false)
  const exc = useRangeExceptions(preview, null)
  const add = useAddLooseBanIp()

  const confirm = async () => {
    try {
      const { count, ...exceptions } = await exc.collect()
      add.mutate(
        {
          ip: preview,
          reason: reason.trim(),
          minutes,
          game: allGames ? null : game,
          ...exceptions,
        },
        {
          onSuccess: () => {
            toast.success(
              count
                ? `${preview} baneada, con ${count} ${count === 1 ? "excepción" : "excepciones"}.`
                : `${preview} baneada.`
            )
            onClose()
          },
        }
      )
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <div
      role="region"
      aria-label="Banear IP o rango"
      className="flex flex-col gap-3 rounded-lg border px-3 py-3"
    >
      <form
        className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
        onSubmit={(e) => {
          e.preventDefault()
          if (typed.trim()) {
            setPreview(typed.trim())
            exc.reset()
            add.reset()
          }
        }}
      >
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-ip`}>IP o rango</Label>
          <Input
            id={`${id}-ip`}
            value={typed}
            maxLength={60}
            placeholder="181.21.0.0/16"
            className="font-mono"
            onChange={(e) => setTyped(e.target.value)}
          />
          <span className="text-xs text-muted-foreground">
            Rangos de hasta /16 (x.y.*.*).
          </span>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-reason`}>Motivo</Label>
          <Input
            id={`${id}-reason`}
            value={reason}
            maxLength={200}
            placeholder="Cuentas nuevas de un cheater"
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-dur`}>Duración</Label>
          <Select
            value={String(minutes)}
            onValueChange={(v) => setMinutes(Number(v))}
          >
            <SelectTrigger id={`${id}-dur`} className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DURATIONS.map((d) => (
                <SelectItem key={d.minutes} value={String(d.minutes)}>
                  {d.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {minutes === 0 && (
            <span className="text-xs text-muted-foreground">
              Hasta que alguien lo levante.
            </span>
          )}
        </div>
        <div className="sm:col-span-3">
          <AllGamesCheck
            game={game}
            checked={allGames}
            onChange={setAllGames}
          />
        </div>
        <span className="flex gap-2 sm:col-span-3">
          <Button type="submit" variant="outline" disabled={!typed.trim()}>
            Revisar
          </Button>
          <Button type="button" variant="ghost" disabled={exc.collecting} onClick={onClose}>
            Cancelar
          </Button>
        </span>
      </form>

      {preview && (
        <div
          role="region"
          aria-label="A quién afecta"
          className="flex flex-col gap-2 rounded-lg bg-muted px-3 py-2.5"
        >
          <span className="text-[13px] font-semibold">
            Banear <span className="font-mono">{preview}</span>
          </span>
          <RangeExceptionsList
            ctl={exc}
            hint="desmarca a quien creas que es una cuenta de la persona que quieres frenar."
          />
          {add.isError && (
            <span role="alert" className="text-xs text-destructive">
              {errorMessage(add.error)}
            </span>
          )}
          <span>
            <Button
              size="sm"
              variant="destructive"
              disabled={
                add.isPending ||
                exc.affected.isPending ||
                exc.affected.isError ||
                exc.affected.isPlaceholderData ||
                exc.collecting ||
                !reason.trim()
              }
              onClick={confirm}
            >
              Banear {preview}
            </Button>
            {!reason.trim() && (
              <span className="ml-2 text-xs text-muted-foreground">
                Falta el motivo.
              </span>
            )}
          </span>
        </div>
      )}
    </div>
  )
}
