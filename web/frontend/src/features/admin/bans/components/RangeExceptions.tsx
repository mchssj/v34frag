import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"

import { errorMessage } from "@/api/errors"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Skeleton } from "@/components/ui/skeleton"
import { Chip, warnText } from "../../components/ui"
import { fmtDate } from "../../lib/format"
import { ipRangeAccountsOptions } from "../api/queries"

// A quién alcanza banear una IP o rango, con las casillas Exceptuar (replanteos 150 y 152). La usan el baneo de una
// ficha (IPs y rangos) y el baneo sin ficha (IPs sin ficha).

type Affected = {
  player_id: string | null
  user_id: string | null
  banned: boolean
}

/** Clave de un afectado: su ficha, o su cuenta si no tiene. */
export const keyOf = (a: {
  player_id: string | null
  user_id: string | null
}) => (a.player_id ? `p:${a.player_id}` : `u:${a.user_id}`)

/** range: la IP o rango a revisar ("" = ninguno). excludePlayer: la ficha baneada, que no se ofrece exceptuar. */
export function useRangeExceptions(
  range: string,
  excludePlayer: string | null
) {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [changed, setChanged] = useState<Map<string, boolean>>(new Map())
  const [collecting, setCollecting] = useState(false)
  const affected = useQuery(ipRangeAccountsOptions(range, page))
  const others = affected.data?.items.filter(
    (a) => !excludePlayer || a.player_id !== excludePlayer
  )
  const isExcepted = (a: Affected) => changed.get(keyOf(a)) ?? !a.banned
  const pages = affected.data
    ? Math.max(1, Math.ceil(affected.data.total / affected.data.per))
    : 1

  // Al confirmar se recorren todas las páginas para enviar el conjunto completo de excepciones.
  const collect = async () => {
    setCollecting(true)
    try {
      const first = await queryClient.fetchQuery(ipRangeAccountsOptions(range, 1))
      const all = [...first.items]
      const totalPages = Math.max(1, Math.ceil(first.total / first.per))
      for (let p = 2; p <= totalPages; p++) {
        const result = await queryClient.fetchQuery(ipRangeAccountsOptions(range, p))
        all.push(...result.items)
      }
      const chosen = all
        .filter((a) => !excludePlayer || a.player_id !== excludePlayer)
        .filter((a) => changed.get(keyOf(a)) ?? !a.banned)
      return {
        except_players: chosen.flatMap((a) => (a.player_id ? [a.player_id] : [])),
        except_users: chosen.flatMap((a) => !a.player_id && a.user_id ? [a.user_id] : []),
        count: chosen.length,
      }
    } finally {
      setCollecting(false)
    }
  }

  return {
    affected,
    others,
    page,
    pages,
    setPage,
    collecting,
    isExcepted,
    toggle: (k: string, on: boolean) => setChanged((m) => new Map(m).set(k, on)),
    collect,
    reset: () => {
      setChanged(new Map())
      setPage(1)
    },
  }
}

export function RangeExceptionsList({
  ctl,
  hint,
}: {
  ctl: ReturnType<typeof useRangeExceptions>
  /** Qué hacer con los que quedan alcanzados. */
  hint: string
}) {
  const { affected, others } = ctl
  if (affected.isPending || affected.isPlaceholderData)
    return <Skeleton className="h-8 rounded" />
  if (affected.isError)
    return (
      <span role="alert" className="text-[13px] text-destructive">
        {errorMessage(affected.error)}
      </span>
    )
  if (!others || others.length === 0)
    return (
      <>
        <span className="text-[13px] text-muted-foreground">
          No hay otras cuentas en esta página.
        </span>
        {ctl.pages > 1 && <PageNav ctl={ctl} total={affected.data?.total ?? 0} per={affected.data?.per ?? 50} />}
      </>
    )
  return (
    <>
      <span className={`text-[13px] ${warnText}`}>
        {ctl.pages > 1
          ? `${affected.data?.total} cuentas usaron`
          : others.length === 1
            ? "Otro jugador usó"
            : `Otros ${others.length} jugadores usaron`}{" "}
        esta IP o rango. Los marcados quedan como excepción y siguen buscando
        partida desde ahí; {hint}
      </span>
      <ul
        aria-label="Cuentas alcanzadas por el rango"
        tabIndex={0}
        className="flex max-h-[min(55dvh,32rem)] flex-col gap-1 overflow-y-auto overscroll-contain pr-1"
      >
        {others.map((a) => {
          const k = keyOf(a)
          return (
            <li key={k}>
              <label className="flex items-center gap-2 text-[13px]">
                <Checkbox
                  checked={ctl.isExcepted(a)}
                  disabled={ctl.collecting}
                  onCheckedChange={(on) => ctl.toggle(k, on === true)}
                  aria-label={"Exceptuar a " + (a.alias ?? "la cuenta")}
                />
                <span className="font-semibold">{a.alias ?? "Cuenta sin alias"}</span>
                {a.banned && <Chip tone="danger">Baneado</Chip>}
                <span className="text-xs text-muted-foreground">
                  {a.ips} {a.ips === 1 ? "IP" : "IPs"}, última vez el {fmtDate(a.last_seen_at)}
                </span>
              </label>
            </li>
          )
        })}
      </ul>
      {ctl.pages > 1 && <PageNav ctl={ctl} total={affected.data?.total ?? 0} per={affected.data?.per ?? 50} />}
      {ctl.collecting && <span role="status" className="text-xs text-muted-foreground">Revisando todas las páginas…</span>}
    </>
  )
}
function PageNav({
  ctl,
  total,
  per,
}: {
  ctl: ReturnType<typeof useRangeExceptions>
  total: number
  per: number
}) {
  const from = (ctl.page - 1) * per + 1
  const to = Math.min(ctl.page * per, total)
  return (
    <nav aria-label="Paginación de cuentas alcanzadas" className="flex items-center justify-center gap-2 text-sm">
      <Button size="sm" variant="outline" disabled={ctl.page <= 1 || ctl.collecting} onClick={() => ctl.setPage(ctl.page - 1)}>Anterior</Button>
      <span className="text-muted-foreground tabular-nums">{from}–{to} de {total}</span>
      <Button size="sm" variant="outline" disabled={ctl.page >= ctl.pages || ctl.collecting} onClick={() => ctl.setPage(ctl.page + 1)}>Siguiente</Button>
    </nav>
  )
}