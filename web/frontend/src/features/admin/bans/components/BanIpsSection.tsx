import { useQuery } from "@tanstack/react-query"
import { XIcon } from "lucide-react"
import { useEffect, useId, useState } from "react"
import { toast } from "sonner"

import { errorMessage } from "@/api/errors"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Chip, PanelSection, warnText } from "../../components/ui"
import { fmtDate } from "../../lib/format"
import { VPN_LABEL } from "../../lib/vpn"
import {
  RangeExceptionsList,
  keyOf,
  useRangeExceptions,
} from "./RangeExceptions"
import {
  banIpsOptions,
  ipCandidatesOptions,
  ipRangeAccountsOptions,
  useAddBanIp,
  useAddBanIpException,
  useLiftBanIp,
  useRemoveBanIpException,
} from "../api/queries"

// Baneo por IP (replanteos 149 y 150, docs/bitacora/2026-11-26-baneo-por-ip). Solo admins y en un baneo activo de una
// ficha. Un rango alcanza a todos los que usan ese proveedor: cada IP o rango tiene excepciones por ficha o cuenta.

/** Esta IP, y para IPv4 su /24 (x.y.z.*) y su /16 (x.y.*.*): las IPs dinámicas repiten los primeros números. */
export function ipOptions(ip: string): { value: string; label: string }[] {
  const p = ip.split(".")
  if (p.length !== 4) return [{ value: ip, label: "Esta IP" }]
  return [
    { value: ip, label: "Esta IP" },
    {
      value: `${p[0]}.${p[1]}.${p[2]}.0/24`,
      label: `${p[0]}.${p[1]}.${p[2]}.*`,
    },
    { value: `${p[0]}.${p[1]}.0.0/16`, label: `${p[0]}.${p[1]}.*.*` },
  ]
}

export function BanIpsSection({
  banId,
  playerId,
  playerAlias,
  banExpiresAt,
}: {
  banId: string
  playerId: string
  playerAlias: string
  /** Vencimiento del baneo (null = permanente): la IP puede durar lo mismo (replanteo 153). */
  banExpiresAt: string | null
}) {
  const id = useId()
  const [banPage, setBanPage] = useState(1)
  const [candidatePage, setCandidatePage] = useState(1)
  useEffect(() => {
    setBanPage(1)
    setCandidatePage(1)
  }, [banId, playerId])
  const current = useQuery(banIpsOptions(banId, banPage))
  const candidates = useQuery(ipCandidatesOptions(playerId, candidatePage))
  const add = useAddBanIp(banId)
  const lift = useLiftBanIp()
  const [preview, setPreview] = useState("")
  const [typed, setTyped] = useState("")
  const exc = useRangeExceptions(preview, playerId)
  const [openedAt] = useState(() => Date.now())
  // Si el baneo dura más de 30 días (o es permanente), se elige: 30 días o lo mismo que el baneo.
  const longBan =
    banExpiresAt === null ||
    new Date(banExpiresAt).getTime() > openedAt + 30 * 86_400_000
  const [full, setFull] = useState(false)
  const { affected } = exc
  const pick = (value: string) => {
    setPreview(value)
    setFull(false)
    exc.reset()
  }
  const banned = current.data?.items ?? []
  const banPages = current.data ? Math.max(1, Math.ceil(current.data.total / 50)) : 1
  const candidatePages = candidates.data ? Math.max(1, Math.ceil(candidates.data.total / 50)) : 1
  const incompleteAffected = !!affected.data && affected.data.total > affected.data.items.length

  const confirm = () => {
    const n = exc.count
    add.mutate(
      {
        ip: preview,
        except_players: exc.except_players,
        except_users: exc.except_users,
        full: longBan && full,
      },
      {
        onSuccess: () => {
          toast.success(
            n
              ? `${preview} baneada, con ${n} ${n === 1 ? "excepción" : "excepciones"}.`
              : `${preview} baneada.`
          )
          setPreview("")
          setTyped("")
        },
      }
    )
  }

  return (
    <PanelSection title="IPs y rangos">
      <span className="text-[13px] leading-relaxed text-muted-foreground">
        Desde estas IPs nadie puede buscar partida, aceptar una, crear una
        cuenta ni entrar a los servidores, salvo las excepciones. Duran 30 días
        o lo mismo que el baneo. Con una VPN o los datos del celular cambia de
        IP.
      </span>

      {current.isPending ? (
        <Skeleton className="h-10 rounded-lg" />
      ) : banned.length > 0 ? (
        <ul
          aria-label="IPs baneadas"
          tabIndex={0}
          className="flex max-h-[min(45dvh,28rem)] flex-col gap-1.5 overflow-y-auto overscroll-contain pr-1"
        >
          {banned.map((x) => (
            <BannedIp
              key={x.id}
              ip={x}
              playerId={playerId}
              lifting={lift.isPending}
              onLift={() =>
                lift.mutate(x.id, {
                  onSuccess: () => toast.success(`${x.ip} levantada.`),
                  onError: (e) => toast.error(errorMessage(e)),
                })
              }
            />
          ))}
        </ul>
      ) : (
        <span className="text-[13px] text-muted-foreground">
          Ninguna IP baneada con este baneo.
        </span>
      )}
      {banPages > 1 && (
        <PageNav page={banPage} pages={banPages} onChange={setBanPage} label="IPs baneadas" />
      )}

      <div className="flex flex-col gap-1.5">
        <span className="text-[13px] font-semibold">
          IPs que usó {playerAlias}
        </span>
        {candidates.isPending ? (
          <Skeleton className="h-16 rounded-lg" />
        ) : candidates.isError ? (
          <span className="text-[13px] text-destructive">
            {errorMessage(candidates.error)}
          </span>
        ) : candidates.data.items.length === 0 ? (
          <span className="text-[13px] text-muted-foreground">
            No hay IPs guardadas de esta ficha (ni de los servidores ni de la
            web).
          </span>
        ) : (
          <ul
            aria-label={`IPs utilizadas por ${playerAlias}`}
            tabIndex={0}
            className="flex max-h-[min(45dvh,28rem)] flex-col gap-1.5 overflow-y-auto overscroll-contain pr-1"
          >
            {candidates.data.items.map((c) => (
              <li
                key={c.ip}
                className="flex flex-col gap-1.5 rounded-lg border px-2.5 py-2"
              >
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[13px]">{c.ip}</span>
                  {c.sources.map((s) => (
                    <Chip key={s}>{s === "web" ? "Web" : "Servidor"}</Chip>
                  ))}
                  {c.banned && <Chip tone="danger">Baneada</Chip>}
                  {c.vpn && <Chip tone="warn">{VPN_LABEL[c.vpn]}</Chip>}
                  <span className="text-xs text-muted-foreground">
                    última vez el {fmtDate(c.last_seen_at)}
                  </span>
                </span>
                {c.others.length > 0 && (
                  <span className={`text-xs ${warnText}`}>
                    También la usaron:{" "}
                    {c.others
                      .map((o) => o.alias ?? "una cuenta sin alias")
                      .join(", ")}
                  </span>
                )}
                <span className="flex flex-wrap gap-1.5">
                  {ipOptions(c.ip).map((o) => (
                    <Button
                      key={o.value}
                      size="sm"
                      variant={preview === o.value ? "default" : "outline"}
                      onClick={() => pick(o.value)}
                    >
                      {o.label}
                    </Button>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        )}
        {candidatePages > 1 && (
          <PageNav page={candidatePage} pages={candidatePages} onChange={setCandidatePage} label="IPs utilizadas" />
        )}
      </div>

      <form
        className="flex flex-col gap-1.5"
        onSubmit={(e) => {
          e.preventDefault()
          if (typed.trim()) pick(typed.trim())
        }}
      >
        <Label htmlFor={`${id}-ip`}>Otra IP o rango</Label>
        <div className="flex gap-2">
          <Input
            id={`${id}-ip`}
            value={typed}
            maxLength={60}
            placeholder="181.45.10.0/24"
            className="font-mono"
            onChange={(e) => setTyped(e.target.value)}
          />
          <Button type="submit" variant="outline" className="h-9">
            Revisar
          </Button>
        </div>
        <span className="text-xs text-muted-foreground">
          Rangos de hasta /16 (x.y.*.*).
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
            hint="desmarca a quien creas que es otra cuenta del baneado."
          />
          {longBan && (
            <div
              role="radiogroup"
              aria-label="Duración de la IP"
              className="flex flex-wrap gap-1.5"
            >
              <Button
                size="sm"
                role="radio"
                aria-checked={!full}
                variant={full ? "outline" : "default"}
                onClick={() => setFull(false)}
              >
                30 días
              </Button>
              <Button
                size="sm"
                role="radio"
                aria-checked={full}
                variant={full ? "default" : "outline"}
                onClick={() => setFull(true)}
              >
                {banExpiresAt === null
                  ? "Permanente, como el baneo"
                  : `Hasta el ${fmtDate(banExpiresAt)}, como el baneo`}
              </Button>
            </div>
          )}
          {incompleteAffected && (
            <span role="alert" className="text-xs text-destructive">
              Hay más de 50 cuentas alcanzadas. No se puede confirmar el baneo hasta revisar la lista completa.
            </span>
          )}
          {add.isError && (
            <span role="alert" className="text-xs text-destructive">
              {errorMessage(add.error)}
            </span>
          )}
          <span className="flex gap-2">
            <Button
              size="sm"
              variant="destructive"
              disabled={add.isPending || affected.isPending || affected.isError || incompleteAffected}
              onClick={confirm}
            >
              Banear {preview}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setPreview("")
                add.reset()
              }}
            >
              Cancelar
            </Button>
          </span>
        </div>
      )}
    </PanelSection>
  )
}

function PageNav({ page, pages, onChange, label }: { page: number; pages: number; onChange: (page: number) => void; label: string }) {
  return (
    <nav aria-label={`Paginación de ${label}`} className="flex items-center justify-center gap-2 text-sm">
      <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => onChange(page - 1)}>Anterior</Button>
      <span className="text-muted-foreground tabular-nums">{page} de {pages}</span>
      <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => onChange(page + 1)}>Siguiente</Button>
    </nav>
  )
}

/** Una IP o rango baneado, con sus excepciones: sacar una y sumar otra entre los que usaron ese rango. */
export function BannedIp({
  ip,
  playerId,
  detail,
  lifting,
  onLift,
}: {
  ip: {
    id: string
    ip: string
    expires_at: string | null
    exceptions: { id: string; alias: string | null }[]
  }
  /** La ficha baneada (no se ofrece exceptuarla); null en un baneo del servidor sin ficha. */
  playerId: string | null
  /** Motivo, quién y desde dónde (los del servidor). */
  detail?: string
  lifting: boolean
  onLift: () => void
}) {
  const [adding, setAdding] = useState(false)
  const [candidatePage, setCandidatePage] = useState(1)
  const affected = useQuery({
    ...ipRangeAccountsOptions(ip.ip, candidatePage),
    enabled: adding,
  })
  const addExc = useAddBanIpException()
  const removeExc = useRemoveBanIpException()
  const exceptedNames = new Set(ip.exceptions.map((e) => e.alias))
  const candidates = (affected.data?.items ?? []).filter(
    (a) => a.player_id !== playerId && !exceptedNames.has(a.alias)
  )
  const candidatePages = affected.data
    ? Math.max(1, Math.ceil(affected.data.total / affected.data.per))
    : 1

  return (
    <li className="flex flex-col gap-1.5 rounded-lg border px-2.5 py-2">
      <span className="flex flex-wrap items-center gap-1.5">
        <span className="font-mono text-[13px]">{ip.ip}</span>
        <span className="text-xs text-muted-foreground">
          {ip.expires_at ? `hasta el ${fmtDate(ip.expires_at)}` : "permanente"}
        </span>
        <button
          type="button"
          aria-label={`Levantar ${ip.ip}`}
          disabled={lifting}
          onClick={onLift}
          className="ml-auto grid size-6 place-items-center rounded-full bg-muted"
        >
          <XIcon aria-hidden className="size-3" />
        </button>
      </span>
      {detail && (
        <span className="text-xs text-muted-foreground">{detail}</span>
      )}
      <span className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="text-muted-foreground">Excepciones:</span>
        {ip.exceptions.length === 0 && (
          <span className="text-muted-foreground">ninguna</span>
        )}
        {ip.exceptions.map((e) => (
          <span
            key={e.id}
            className="inline-flex h-6 items-center gap-1 rounded-full border pr-0.5 pl-2"
          >
            {e.alias ?? "Cuenta sin alias"}
            <button
              type="button"
              aria-label={`Sacar la excepción de ${e.alias ?? "la cuenta"}`}
              disabled={removeExc.isPending}
              onClick={() =>
                removeExc.mutate(e.id, {
                  onError: (err) => toast.error(errorMessage(err)),
                })
              }
              className="grid size-5 place-items-center rounded-full bg-muted"
            >
              <XIcon aria-hidden className="size-2.5" />
            </button>
          </span>
        ))}
        <Button
          size="sm"
          variant="ghost"
          className="h-6 px-2 text-xs"
          onClick={() => setAdding((a) => !a)}
        >
          {adding ? "Listo" : "Exceptuar a alguien"}
        </Button>
      </span>
      {adding &&
        (affected.isPending || affected.isPlaceholderData ? (
          <Skeleton className="h-6 rounded" />
        ) : affected.isError ? (
          <span role="alert" className="text-xs text-destructive">
            {errorMessage(affected.error)}
          </span>
        ) : candidates.length === 0 ? (
          <span className="text-xs text-muted-foreground">
            {affected.data?.total === 0
              ? "Nadie más usó esta IP o rango."
              : "No hay más cuentas para exceptuar en esta página."}
          </span>
        ) : (
          <span className="flex flex-wrap gap-1.5">
            {candidates.map((a) => (
              <Button
                key={keyOf(a)}
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                disabled={addExc.isPending}
                onClick={() =>
                  addExc.mutate(
                    a.player_id
                      ? { banIpId: ip.id, player_id: a.player_id }
                      : { banIpId: ip.id, user_id: a.user_id ?? undefined },
                    {
                      onSuccess: () =>
                        toast.success(
                          `${a.alias ?? "La cuenta"} exceptuado de ${ip.ip}.`
                        ),
                      onError: (err) => toast.error(errorMessage(err)),
                    }
                  )
                }
              >
                + {a.alias ?? "Cuenta sin alias"}
                {a.banned ? " (baneado)" : ""}
              </Button>
            ))}
          </span>
        ))}
      {adding && candidatePages > 1 && (
        <PageNav
          page={candidatePage}
          pages={candidatePages}
          onChange={setCandidatePage}
          label={`cuentas de ${ip.ip}`}
        />
      )}
    </li>
  )
}
