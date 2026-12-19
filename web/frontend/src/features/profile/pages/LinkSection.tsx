import { zodResolver } from "@hookform/resolvers/zod"
import { steam2 } from "@/lib/steam"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { cn } from "cn"
import {
  ClockIcon,
  InfoIcon,
  MonitorIcon,
  PlusIcon,
  StarIcon,
  UnlinkIcon,
} from "lucide-react"
import { useEffect, useState, type ReactNode } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { errorMessage } from "@/api/errors"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { ErrorAlert } from "@/components/brand/ErrorAlert"
import {
  currentCode,
  expiryText,
  useSecondsLeft,
  type ClaimCode,
} from "@/features/onboarding/lib/claim"
import {
  mySteamRequestsOptions,
  steamStatusOptions,
  useCancelUnlink,
  useCreateClaimCode,
  useMakePrimary,
  useRequestUnlink,
} from "@/features/onboarding/api/queries"
import type { SteamStatus } from "@/features/onboarding/types"
import { useGame } from "@/features/shell/lib/game"
import { SteamAccountCard } from "@/features/steam/SteamAccountCard"
import { timeAgo } from "@/features/shell/notifications/lib/model"
import {
  claimOutcome,
  gameAccounts,
  type GameAccountRow,
  type SteamRequest,
} from "../lib/accounts"
import { ContactFields, PROFILE_CONTACTS } from "../components/ContactFields"
import { myProfileOptions, profileKeys, useUpdateProfile } from "../api/queries"
import {
  socialsSchema,
  type SocialsInput,
  type SocialsValues,
} from "../lib/schemas"
import { CardFooter, CardTitle, SectionCard } from "../components/ui"

/** Con qué se reconoce al jugador, según el juego elegido arriba (replanteo 190). */
export function LinkSection() {
  const game = useGame()
  if (game === "csgo")
    return (
      <>
        <SteamAccountCard />
        <AccountsCard />
      </>
    )
  return <ClientModSection />
}

function ClientModSection() {
  const steam = useQuery(steamStatusOptions)
  const requests = useQuery(mySteamRequestsOptions)
  if (!steam.data || !requests.data)
    return steam.isError || requests.isError ? (
      <ErrorAlert message={errorMessage(steam.error ?? requests.error)} />
    ) : (
      <Spinner className="size-6 text-muted-foreground" />
    )
  return (
    <>
      <GameAccountsCard initialStatus={steam.data} pending={requests.data} />
      <AccountsCard />
    </>
  )
}

/** Cuentas de juego: los SteamID de la cuenta, las solicitudes pendientes y el código de !claim. */
function GameAccountsCard({
  initialStatus,
  pending,
}: {
  initialStatus: SteamStatus
  pending: SteamRequest[]
}) {
  const queryClient = useQueryClient()
  const create = useCreateClaimCode()
  // Una sola confirmación de desvincular abierta a la vez.
  const [confirming, setConfirming] = useState<string | null>(null)
  const [code, setCode] = useState<ClaimCode | null>(() =>
    currentCode(initialStatus)
  )
  const seconds = useSecondsLeft(code?.expiresAt)
  const waiting = code !== null && seconds !== 0

  // Con un código vigente se consulta cada 5 s, para ver el !claim sin recargar.
  const status =
    useQuery({
      ...steamStatusOptions,
      refetchInterval: waiting ? 5000 : false,
    }).data ?? initialStatus

  useEffect(() => {
    if (!code || status.last_code?.code !== code.code) return
    if (status.last_code.status !== "used") return
    let cancelled = false
    // Un SteamID adicional queda como solicitud: se piden las pendientes antes de decidir.
    void queryClient
      .fetchQuery({ ...mySteamRequestsOptions, staleTime: 0 })
      .then((fresh) => {
        if (cancelled) return
        const outcome = claimOutcome(code.code, status, fresh)
        if (!outcome) return
        setCode(null)
        const show =
          outcome.tone === "error"
            ? toast.error
            : outcome.tone === "success"
              ? toast.success
              : toast
        show(outcome.title, { description: outcome.description ?? undefined })
        // La ficha y las partidas cambian al vincular.
        void queryClient.invalidateQueries({ queryKey: profileKeys.mine })
      })
    return () => {
      cancelled = true
    }
  }, [code, status, queryClient])

  const g = gameAccounts(status, pending)

  async function generate() {
    try {
      const c = await create.mutateAsync()
      setCode({ code: c.code, expiresAt: Date.parse(c.expires_at) })
    } catch {
      // Se muestra con ErrorAlert.
    }
  }

  async function copy() {
    if (!code) return
    try {
      await navigator.clipboard.writeText(`!claim ${code.code}`)
      toast("Comando copiado")
    } catch {
      toast.error(`No se pudo copiar. Escribe: !claim ${code.code}`)
    }
  }

  return (
    <SectionCard>
      <div className="flex items-start gap-3 p-5">
        <CardTitle
          className="flex-1"
          title="Cuentas de juego"
          description="Los SteamID64 con los que juegas en el servidor. Las partidas de todos suman a tu ficha."
        />
        <Badge
          variant="muted"
          shape="pill"
          size="md"
          className="font-mono"
          aria-label={`${g.linked} de ${g.max} cuentas vinculadas`}
        >
          {g.linked}/{g.max}
        </Badge>
      </div>

      {g.empty ? (
        <Row
          icon={
            <span className="grid size-9 shrink-0 place-items-center rounded-md bg-primary/14 text-primary">
              <UnlinkIcon className="size-4" aria-hidden />
            </span>
          }
          title={
            <span className="text-sm font-medium">
              Todavía no vinculaste ninguna cuenta
            </span>
          }
          meta="Tus partidas no suman a tu ficha y no puedes entrar a un equipo hasta que vincules al menos una."
        />
      ) : (
        <ul aria-label="Cuentas de juego">
          {g.rows.map((row) => (
            <li key={`${row.kind}-${row.steamId}`}>
              <AccountRow
                row={row}
                confirming={confirming === row.steamId}
                onConfirm={(open) => setConfirming(open ? row.steamId : null)}
              />
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-3 border-t bg-muted/40 p-5">
        {g.atLimit ? (
          <p className="flex items-center gap-2.5 text-[13px] text-pretty text-muted-foreground">
            <InfoIcon className="size-4 shrink-0" aria-hidden />
            Llegaste al límite de {g.max} cuentas. Desvincula una para enlazar
            otra.
          </p>
        ) : (
          <>
            <CardTitle
              title={g.addTitle}
              description={
                g.empty
                  ? "La sala de tu primera partida te muestra el código. Si ya estás en el servidor, también puedes generarlo aquí y escribirlo en el chat."
                  : "Juega una partida con la cuenta que quieres sumar y escribe el código en el chat. Se suma al instante."
              }
            />
            {code && waiting && (
              <div className="flex flex-wrap items-center gap-3 rounded-md border border-dashed bg-card p-3.5">
                <code className="font-mono text-xl font-bold tracking-[2px]">
                  !claim {code.code}
                </code>
                <span className="min-w-40 flex-1 text-xs text-muted-foreground">
                  Esperando que lo escribas en el chat
                  {seconds !== null &&
                    ` · ${expiryText(seconds).toLowerCase()}`}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-[30px] text-xs"
                  onClick={() => void copy()}
                >
                  Copiar
                </Button>
              </div>
            )}
            {create.error != null && (
              <ErrorAlert message={errorMessage(create.error)} />
            )}
            <Button
              className="w-fit text-[13px]"
              disabled={create.isPending}
              onClick={() => void generate()}
            >
              <PlusIcon aria-hidden />
              {code && waiting ? "Generar otro código" : "Generar código"}
            </Button>
          </>
        )}
      </div>
    </SectionCard>
  )
}

function Row({
  icon,
  title,
  meta,
  actions,
  children,
}: {
  icon: ReactNode
  title: ReactNode
  meta: ReactNode
  actions?: ReactNode
  /** Debajo, a todo el ancho (la confirmación de desvincular). */
  children?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center gap-3.5 border-t px-5 py-4">
      {icon}
      <span className="flex min-w-[180px] flex-1 flex-col gap-[3px]">
        {title}
        <span className="text-xs text-pretty text-muted-foreground">
          {meta}
        </span>
      </span>
      {actions}
      {children}
    </div>
  )
}

const ROW_BUTTON = "h-[30px] px-2.5 text-xs"
// Chips de la fila de un SteamID (Principal, en revisión, pendiente).
const ROW_BADGE = {
  shape: "pill",
  size: "sm",
  className: "px-[7px] [&>svg]:size-[11px]!",
} as const

function AccountRow({
  row,
  confirming,
  onConfirm,
}: {
  row: GameAccountRow
  /** La confirmación de desvincular de esta fila está abierta. */
  confirming: boolean
  onConfirm: (open: boolean) => void
}) {
  const makePrimary = useMakePrimary()
  const cancelUnlink = useCancelUnlink()
  const linked = row.kind === "linked"

  async function setPrimary(steamid: string) {
    try {
      await makePrimary.mutateAsync(steamid)
      // (replanteo 187) Si esa cuenta tenía ELO propio, se junta en segundo plano; el jugador no ve el estado.
      toast.success("Cuenta principal actualizada", {
        description:
          "Si esa cuenta tenía ELO propio, se junta con el tuyo en uno o dos minutos.",
      })
    } catch (e) {
      // Por ejemplo, si ya lo cambió en las últimas 24 horas.
      toast.error(errorMessage(e))
    }
  }

  async function cancel(steamid: string) {
    try {
      await cancelUnlink.mutateAsync(steamid)
      toast.success("Solicitud cancelada")
    } catch (e) {
      // Por ejemplo, si un admin ya la resolvió.
      toast.error(errorMessage(e))
    }
  }

  return (
    <Row
      icon={
        <span className="grid size-9 shrink-0 place-items-center rounded-md bg-muted">
          <MonitorIcon className="size-4" aria-hidden />
        </span>
      }
      title={
        <span className="flex flex-wrap items-center gap-2">
          <code className="font-mono text-sm font-medium">
            {steam2(row.steamId)}
          </code>
          {linked && row.primary && (
            <Badge variant="win" {...ROW_BADGE}>
              <StarIcon className="size-[11px]" aria-hidden />
              Principal
            </Badge>
          )}
          {linked && row.unlinkPending && (
            <Badge
              variant="primary"
              {...ROW_BADGE}
              className={cn(
                ROW_BADGE.className,
                "bg-sidebar-primary/15 text-sidebar-primary"
              )}
            >
              <ClockIcon className="size-[11px]" aria-hidden />
              Desvinculación en revisión
            </Badge>
          )}
          {!linked && (
            <Badge variant="warn" {...ROW_BADGE}>
              <ClockIcon className="size-[11px]" aria-hidden />
              Pendiente de aprobación
            </Badge>
          )}
        </span>
      }
      meta={
        linked
          ? row.since
          : `Pedida ${timeAgo(row.requestedAt)}${row.nick ? ` · como ${row.nick}` : ""}`
      }
      actions={
        linked &&
        !confirming &&
        (row.unlinkPending ? (
          <Button
            variant="outline"
            size="sm"
            className={ROW_BUTTON}
            disabled={cancelUnlink.isPending}
            onClick={() => void cancel(row.steamId)}
          >
            Cancelar solicitud
          </Button>
        ) : (
          <span className="flex gap-1.5">
            {!row.primary && (
              <Button
                variant="outline"
                size="sm"
                className={ROW_BUTTON}
                disabled={makePrimary.isPending}
                onClick={() => void setPrimary(row.steamId)}
              >
                Hacer principal
              </Button>
            )}
            {/* La ficha no puede quedar sin SteamID: el único no se desvincula. */}
            {row.canUnlink && (
              <Button
                variant="outline"
                size="sm"
                className={cn(
                  ROW_BUTTON,
                  "text-destructive hover:text-destructive"
                )}
                onClick={() => onConfirm(true)}
              >
                Desvincular
              </Button>
            )}
          </span>
        ))
      }
    >
      {linked && confirming && (
        <UnlinkConfirm steamId={row.steamId} onClose={() => onConfirm(false)} />
      )}
    </Row>
  )
}

/** Confirmación para pedir desvincular: lo aprueba un admin y el motivo es opcional. */
function UnlinkConfirm({
  steamId,
  onClose,
}: {
  steamId: string
  onClose: () => void
}) {
  const unlink = useRequestUnlink()
  const [reason, setReason] = useState("")
  const reasonId = `unlink-reason-${steamId}`

  async function send() {
    try {
      await unlink.mutateAsync({ steamid: steamId, reason })
      toast.success("Solicitud enviada")
      onClose()
    } catch {
      // Se muestra dentro de la caja.
    }
  }

  return (
    <div
      role="group"
      aria-label={`Desvincular ${steam2(steamId)}`}
      className="flex flex-[1_1_100%] flex-wrap items-center gap-3 rounded-md border border-destructive/30 bg-destructive/8 px-4 py-3"
    >
      <div className="flex min-w-[220px] flex-1 flex-col gap-2">
        <span className="flex flex-col gap-0.5">
          <span className="text-sm font-semibold">
            Un admin tiene que aprobar la desvinculación
          </span>
          <span className="text-[13px] text-pretty text-muted-foreground">
            Mientras se revisa, la cuenta sigue vinculada. Lo jugado queda en tu
            ficha.
          </span>
        </span>
        <label htmlFor={reasonId} className="sr-only">
          ¿Por qué? (opcional)
        </label>
        <Input
          id={reasonId}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={200}
          placeholder="¿Por qué? (opcional)"
          className="h-8 bg-background text-[13px] dark:bg-background"
        />
        {unlink.error != null && (
          <span role="alert" className="text-xs text-destructive">
            {errorMessage(unlink.error)}
          </span>
        )}
      </div>
      <span className="flex gap-2">
        <Button variant="outline" className="text-[13px]" onClick={onClose}>
          Cancelar
        </Button>
        <Button
          className="bg-destructive text-[13px] text-white hover:bg-destructive/90"
          disabled={unlink.isPending}
          onClick={() => void send()}
        >
          {unlink.isPending ? "Enviando…" : "Enviar solicitud"}
        </Button>
      </span>
    </div>
  )
}

function AccountsCard() {
  const details = useQuery(myProfileOptions).data?.details
  const update = useUpdateProfile()
  const form = useForm<SocialsInput, unknown, SocialsValues>({
    resolver: zodResolver(socialsSchema),
    values: {
      discord: details?.discord ?? "",
      steam: details?.steam ?? "",
      faceit: details?.faceit ?? "",
    },
  })

  const save = form.handleSubmit(async (v) => {
    try {
      // Un campo vacío borra el dato ("" lo borra en la API).
      await update.mutateAsync(v)
      toast("Cuentas guardadas")
    } catch {
      // Se muestra con ErrorAlert.
    }
  })

  return (
    <SectionCard>
      <form onSubmit={save} noValidate>
        <CardTitle
          className="px-5 pt-5 pb-4"
          title="Cuentas conectadas"
          description="Los capitanes las usan para invitarte a PCW y mixes. Si tu perfil es privado, se ocultan."
        />
        <ContactFields
          control={form.control}
          rows={PROFILE_CONTACTS}
          layout="inline"
        />
        {update.error != null && (
          <div className="px-5 pb-4">
            <ErrorAlert message={errorMessage(update.error)} />
          </div>
        )}
        <CardFooter>
          <Button
            type="submit"
            className="text-[13px]"
            disabled={update.isPending}
          >
            Guardar cuentas
          </Button>
        </CardFooter>
      </form>
    </SectionCard>
  )
}
