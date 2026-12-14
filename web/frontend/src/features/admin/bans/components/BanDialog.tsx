import { useQuery } from "@tanstack/react-query"
import { steam2, steam64 } from "@/lib/steam"
import { cn } from "cn"
import { InfoIcon, TriangleAlertIcon } from "lucide-react"
import { useId, useState } from "react"
import { toast } from "sonner"

import { errorMessage } from "@/api/errors"
import { useMe } from "@/auth/queries"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { InfoTip } from "@/components/brand/InfoTip"
import {
  inScope,
  scopeLabel,
  useGame,
  type Game,
} from "@/features/shell/lib/game"
import { pickPlayerOptions, useCreatePlayer } from "../../players/api/queries"
import { usersOptions } from "../../users/api/queries"
import { useDebouncedValue } from "@/lib/useDebouncedValue"
import { useNow } from "@/features/matchmaking/useNow"
import {
  endOfDayIso,
  fmtDate,
  fmtDateTime,
  isoDatePlus,
} from "../../lib/format"
import {
  activeBansForOptions,
  banLimitsOptions,
  supportQuotaOptions,
  useCreateBan,
  useUpdateBan,
} from "../api/queries"
import type { Ban } from "../types"
import { AllGamesCheck } from "./AllGamesCheck"
import {
  BAN_MAX_HOURS,
  banExpiry,
  minutesText,
  supportBanLimit,
  supportQuotaText,
  validBanHours,
  validBanMinutes,
} from "../lib/bans"
import type { Duration } from "../lib/bans"
import {
  BAN_REASON_CODES,
  BAN_REASONS,
  type BanReasonCode,
} from "../lib/ban-reasons"

/** Al cambiar un baneo, "keep" deja el vencimiento como está. "minutes": el soporte (replanteo 117). */
type Choice = Duration | "keep" | "minutes"

export type BanTarget =
  | { kind: "player"; id: string; label: string }
  | { kind: "steam"; steamId: string }
  // Una cuenta sin ficha (nunca buscó partida): al banearla se le crea la ficha (2026-11-26, bitácora
  // 2026-11-26-banear-cuenta-sin-ficha). Solo admins: el listado de cuentas es de Administración.
  | { kind: "account"; userId: string; label: string }

const DURATIONS: { key: Choice; label: string }[] = [
  { key: "keep", label: "Como está" },
  { key: "hours", label: "Horas" },
  { key: "1", label: "1 día" },
  { key: "3", label: "3 días" },
  { key: "7", label: "1 semana" },
  { key: "30", label: "1 mes" },
  { key: "date", label: "Hasta una fecha" },
  { key: "perm", label: "Permanente" },
]

const targetLabel = (t: BanTarget) =>
  t.kind === "steam" ? steam2(t.steamId) : t.label

/**
 * Banear (con `fixed` o eligiendo a quién) o cambiar un baneo activo (`ban`). Un baneo vale en los servidores de un
 * juego o, con la casilla, en los de todos (replanteo 183); el moderador no ve "Permanente" ni puede reemplazar uno permanente (contrato).
 * Con `support` (replanteo 117) solo hay minutos: no banea a quien ya está baneado y tiene un límite de baneos
 * por jugador. Los dos topes los fija un admin y vienen de la API (replanteo 121).
 */
export function BanDialog({
  fixed,
  ban,
  canPermanent,
  support = false,
  accounts = false,
  game: fixedGame,
  onClose,
  onSaved,
}: {
  fixed?: BanTarget
  ban?: Ban
  canPermanent: boolean
  /** La cuenta es de soporte: banea por minutos. */
  support?: boolean
  /** Buscar también cuentas sin ficha (solo admins). */
  accounts?: boolean
  /** El juego donde se banea; por defecto, el elegido arriba. */
  game?: Game
  onClose: () => void
  /** Con el baneo como quedó (el nuevo o el cambiado). */
  onSaved?: (b: Ban) => void
}) {
  const id = useId()
  const create = useCreateBan()
  const createPlayer = useCreatePlayer()
  const update = useUpdateBan()
  const me = useMe()
  const mutation = ban ? update : create
  const selectedGame = useGame()
  const game = fixedGame ?? selectedGame
  const [allGames, setAllGames] = useState(false)
  const scope = allGames ? null : game
  const [target, setTarget] = useState<BanTarget | null>(fixed ?? null)
  const [q, setQ] = useState("")
  const debounced = useDebouncedValue(q.trim(), 250)
  const players = useQuery(
    pickPlayerOptions(steam64(debounced) ? "" : debounced)
  )
  const noFicha = useQuery({
    ...usersOptions(debounced, "noplayer", 1),
    enabled: accounts && !ban && !fixed && !!debounced && !steam64(debounced),
  })
  // Motivo (replanteo 170): dropdown + descripción libre opcional. En bans viejos reason_code es null;
  // conservamos el texto viejo como descripción para que al guardar sin elegir motivo no se borre.
  const [reasonCode, setReasonCode] = useState<BanReasonCode | "">(
    ban?.reason_code ?? ""
  )
  const [description, setDescription] = useState(
    ban?.description ?? (ban && !ban.reason_code ? ban.reason : "")
  )
  const trimmedDesc = description.trim()
  const chosen = reasonCode ? BAN_REASONS[reasonCode] : null
  const otherNeedsDesc = reasonCode === "other" && !trimmedDesc
  const hasMotivo = !!reasonCode || !!trimmedDesc
  const isSupport = support || me.data?.role === "support"
  const escalate = !!chosen && isSupport && chosen.supportEscalate
  const reasonHint = escalate ? null : (chosen?.recommended ?? null)
  const [dur, setDur] = useState<Choice>(
    ban ? "keep" : support ? "minutes" : "7"
  )
  const [hours, setHours] = useState("1")
  const hoursN = Number(hours)
  const [minutes, setMinutes] = useState("30")
  const minutesN = Number(minutes)
  const [date, setDate] = useState(
    ban?.expires_at ? ban.expires_at.slice(0, 10) : isoDatePlus(7)
  )

  // Baneo activo que el nuevo reemplazaría.
  const existing = useQuery(
    activeBansForOptions(
      !ban && target && target.kind !== "account"
        ? target.kind === "player"
          ? { kind: "player", id: target.id }
          : { kind: "steam", steamId: target.steamId }
        : null
    )
  )
  const actives = existing.data?.items.filter((b) =>
    target?.kind === "player"
      ? b.player?.id === target.id
      : target?.kind === "steam"
        ? b.steam_id === target.steamId
        : false
  )
  const replaces = actives?.find((b) => b.game === scope)
  // Uno de todos los juegos no lo reemplaza uno de un solo juego: los dos quedan activos.
  const covered = scope === null ? undefined : actives?.find((b) => !b.game)
  const blockedByPerm = !!replaces?.permanent && !canPermanent

  // Los límites del soporte (replanteo 121): mientras no llegan, no se puede guardar.
  const limits = useQuery(banLimitsOptions(support))
  const maxMinutes = limits.data?.max_minutes ?? 0

  // El soporte: si ya está baneado (por quien sea) o no le quedan baneos de soporte, no se puede.
  const quota = useQuery(
    supportQuotaOptions(
      support && !ban && target && target.kind !== "account"
        ? target.kind === "player"
          ? { kind: "player", id: target.id }
          : { kind: "steam", steamId: target.steamId }
        : null,
      scope
    )
  )
  const supportBlocked =
    support &&
    !ban &&
    (!quota.data || quota.data.banned || quota.data.remaining <= 0)
  // Al cambiar uno suyo, no pasa del máximo de minutos desde que lo puso.
  const supportLimit =
    support && ban && maxMinutes ? supportBanLimit(ban, maxMinutes) : null

  // (replanteo 175) Quien no es admin banea hasta un año: la base rechaza más.
  const maxDate = canPermanent ? undefined : isoDatePlus(364)
  const dateFuture =
    dur !== "date" || (!!date && new Date(endOfDayIso(date)) > new Date())
  const dateInRange = dur !== "date" || !maxDate || !date || date <= maxDate
  const dateOk = dateFuture && dateInRange
  const hoursOk = dur !== "hours" || validBanHours(hoursN)
  // Con el reloj del servidor, el mismo contra el que la base controla el máximo de minutos.
  const now = useNow(dur === "minutes", 15_000)
  const minutesUntil = () => new Date(now + minutesN * 60_000).toISOString()
  const minutesOk =
    dur !== "minutes" ||
    (validBanMinutes(minutesN, support ? maxMinutes : 1440) &&
      (!support || !ban || !!supportLimit) &&
      (!supportLimit ||
        new Date(minutesUntil()).getTime() <= supportLimit.getTime() + 30_000))
  // Vencimiento elegido: undefined = como está (solo al cambiar), null = permanente.
  const expiry = (): string | null | undefined =>
    dur === "keep"
      ? ban?.permanent
        ? null
        : ban?.expires_at
      : dur === "minutes"
        ? minutesUntil()
        : banExpiry(dur, date, new Date(), hoursN)
  // (replanteo 183) Uno de todos los juegos levanta además los de cada juego que no duren más que él.
  const newExpiry = scope === null && !ban ? expiry() : undefined
  const alsoLifts =
    scope === null && newExpiry !== undefined
      ? (actives ?? []).filter(
          (b) =>
            b.game !== null &&
            !b.permanent &&
            !!b.expires_at &&
            (newExpiry === null ||
              new Date(b.expires_at).getTime() <= new Date(newExpiry).getTime())
        )
      : []
  // Al cambiar un baneo (`ban`) no se elige a quién: el destino es el del baneo.
  const ready =
    (!!ban || !!target) &&
    hasMotivo &&
    !otherNeedsDesc &&
    dateOk &&
    hoursOk &&
    minutesOk &&
    !blockedByPerm &&
    !supportBlocked &&
    !mutation.isPending &&
    !createPlayer.isPending

  /** Motivo y descripción para create (reason_code se omite si viene vacío). */
  function reasonFields(): {
    reason_code?: BanReasonCode
    description?: string
  } {
    return {
      ...(reasonCode ? { reason_code: reasonCode } : {}),
      ...(trimmedDesc ? { description: trimmedDesc } : {}),
    }
  }

  /** Para patch: envía "" explícito cuando el admin borró la descripción de un ban existente. */
  function patchReasonFields(): {
    reason_code?: BanReasonCode
    description?: string
  } {
    const code =
      reasonCode && reasonCode !== ban?.reason_code ? reasonCode : undefined
    const prevDesc =
      ban?.description ?? (ban && !ban.reason_code ? ban.reason : "")
    const desc = trimmedDesc === prevDesc.trim() ? undefined : trimmedDesc
    return {
      ...(code ? { reason_code: code } : {}),
      ...(desc !== undefined ? { description: desc } : {}),
    }
  }

  function submit() {
    if (!ban && !target) return
    const expires = expiry() ?? null
    const timing =
      dur === "minutes"
        ? { minutes: minutesN }
        : support && dur === "keep"
          ? {}
          : expires === null
            ? { permanent: true as const }
            : { expires_at: expires }
    const done = (msg: string, saved: Ban) => {
      toast.success(msg)
      onSaved?.(saved)
      onClose()
    }
    if (ban) {
      update.mutate(
        { id: ban.id, body: { ...patchReasonFields(), ...timing } },
        { onSuccess: (saved) => done("Baneo actualizado.", saved) }
      )
      return
    }
    if (!target) return
    const banWith = (who: { player_id: string } | { steam_id: string }) =>
      create.mutate(
        { ...reasonFields(), ...timing, ...who, game: scope },
        {
          onSuccess: (saved) =>
            done(
              `${targetLabel(target)} baneado en ${inScope(saved.game)}.`,
              saved
            ),
        }
      )
    if (target.kind === "account") {
      // Sin ficha: primero se le crea (con su alias) y después se banea la ficha.
      createPlayer.mutate(
        { nick: target.label, user_id: target.userId },
        { onSuccess: (p) => banWith({ player_id: p.id }) }
      )
      return
    }
    banWith(
      target.kind === "player"
        ? { player_id: target.id }
        : { steam_id: target.steamId }
    )
  }

  const typedSteam = steam64(debounced)
  const durations = support
    ? [
        ...(ban ? [{ key: "keep" as const, label: "Como está" }] : []),
        { key: "minutes" as const, label: "Minutos" },
      ]
    : DURATIONS.filter(
        (d) => (d.key !== "perm" || canPermanent) && (d.key !== "keep" || !!ban)
      )
  const shown = hoursOk && dateOk && minutesOk ? expiry() : undefined

  return (
    <Dialog open onOpenChange={(o) => !o && !mutation.isPending && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-32px)] gap-4 overflow-y-auto sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>
            {ban
              ? `Cambiar el baneo de ${ban.player?.alias ?? ban.nick ?? steam2(ban.steam_id ?? "")}`
              : fixed
                ? `Banear a ${targetLabel(fixed)}`
                : "Banear"}
          </DialogTitle>
        </DialogHeader>

        {!ban && !fixed && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-1">
              <Label htmlFor={`${id}-q`}>Jugador o SteamID</Label>
              <InfoTip label="Para qué sirve: Jugador o SteamID">
                El baneo es para la ficha del jugador: vale para todos sus
                SteamID. Con un SteamID que no está en ninguna ficha, se crea
                una nueva.
              </InfoTip>
            </div>
            <Input
              id={`${id}-q`}
              value={q}
              placeholder="Nick de la ficha, STEAM_0 o SteamID64"
              onChange={(e) => setQ(e.target.value)}
            />
            <div
              role="radiogroup"
              aria-label="A quién banear"
              className="flex flex-col gap-1.5"
            >
              {typedSteam && (
                <Option
                  on={target?.kind === "steam" && target.steamId === typedSteam}
                  label={steam2(typedSteam)}
                  info="SteamID (si tiene ficha, se banea la ficha)"
                  onClick={() =>
                    setTarget({ kind: "steam", steamId: typedSteam })
                  }
                />
              )}
              {debounced &&
                !typedSteam &&
                // Las fichas sin SteamID también (replanteo 147): el baneo las saca del matchmaking.
                players.data?.items.map((p) => (
                  <Option
                    key={p.id}
                    on={target?.kind === "player" && target.id === p.id}
                    label={p.alias}
                    info={
                      p.has_steam
                        ? "Banea la ficha y todos sus SteamID"
                        : "Ficha sin SteamID: no puede buscar partida y, cuando vincule uno, tampoco entrar a los servidores"
                    }
                    onClick={() =>
                      setTarget({ kind: "player", id: p.id, label: p.alias })
                    }
                  />
                ))}
              {debounced &&
                !typedSteam &&
                noFicha.data?.items.map((u) => (
                  <Option
                    key={`cuenta-${u.id}`}
                    on={target?.kind === "account" && target.userId === u.id}
                    label={u.alias}
                    info="Cuenta sin ficha (nunca buscó partida): se le crea la ficha y queda baneada"
                    onClick={() =>
                      setTarget({
                        kind: "account",
                        userId: u.id,
                        label: u.alias,
                      })
                    }
                  />
                ))}
            </div>
          </div>
        )}
        {(ban || fixed) && (
          <div className="flex flex-col gap-0.5 rounded-lg bg-muted px-3 py-2.5">
            <span className="font-semibold">
              {ban
                ? (ban.player?.alias ?? ban.nick ?? steam2(ban.steam_id ?? ""))
                : fixed && targetLabel(fixed)}
            </span>
            <span className="text-xs text-muted-foreground">
              {(ban ? ban.player : fixed?.kind === "player")
                ? "Vale para todos sus SteamID y los que sume después."
                : fixed?.kind === "account"
                  ? "Cuenta sin ficha: se le crea la ficha y queda baneada."
                  : "SteamID sin ficha."}
            </span>
          </div>
        )}

        {ban ? (
          <p className="text-[13px] text-muted-foreground">
            Vale en:{" "}
            <span className="font-medium text-foreground">
              {scopeLabel(ban.game)}
            </span>
            . El juego no se cambia: levántalo y pon otro.
          </p>
        ) : (
          <AllGamesCheck
            game={game}
            checked={allGames}
            onChange={setAllGames}
          />
        )}

        {support && !ban && target && quota.data && (
          <Alert
            variant={
              quota.data.banned || quota.data.remaining <= 0
                ? "destructive"
                : "default"
            }
          >
            {quota.data.banned || quota.data.remaining <= 0 ? (
              <TriangleAlertIcon aria-hidden />
            ) : (
              <InfoIcon aria-hidden />
            )}
            <AlertDescription>
              {quota.data.banned
                ? quota.data.permanent
                  ? "Tiene un baneo permanente."
                  : `Ya está baneado hasta el ${fmtDateTime(quota.data.banned_until)}. Si hace falta más, pásale el caso a un moderador.`
                : supportQuotaText(quota.data)}
            </AlertDescription>
          </Alert>
        )}

        {replaces && !support && (
          <Alert variant={blockedByPerm ? "destructive" : "warning"}>
            <TriangleAlertIcon aria-hidden />
            <AlertDescription>
              {blockedByPerm
                ? "Tiene un baneo permanente: solo un admin puede reemplazarlo."
                : `Ya tiene un baneo activo en ${inScope(replaces.game)} (${replaces.permanent ? "permanente" : `hasta el ${fmtDateTime(replaces.expires_at)}`}). Este lo reemplaza y el anterior queda levantado.`}
            </AlertDescription>
          </Alert>
        )}

        {alsoLifts.length > 0 && !support && (
          <Alert variant="warning">
            <TriangleAlertIcon aria-hidden />
            <AlertDescription>
              {alsoLifts
                .map(
                  (b) =>
                    `Ya tiene un baneo activo en ${inScope(b.game)} (hasta el ${fmtDateTime(b.expires_at)}).`
                )
                .join(" ")}{" "}
              Este dura más y vale en todos los juegos: lo reemplaza y el
              anterior queda levantado.
            </AlertDescription>
          </Alert>
        )}

        {covered && !replaces && !support && (
          <Alert>
            <InfoIcon aria-hidden />
            <AlertDescription>
              Ya está baneado en todos los juegos (
              {covered.permanent
                ? "permanente"
                : `hasta el ${fmtDateTime(covered.expires_at)}`}
              ). Este se suma y vale solo en {scopeLabel(game)}.
            </AlertDescription>
          </Alert>
        )}

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1">
            <Label htmlFor={`${id}-rc`}>Motivo</Label>
            <InfoTip label="Para qué sirve: Motivo">
              Lo ve el jugador en la web y en el servidor, y es público en la
              lista de baneos. Elige el de las reglas de moderación.
            </InfoTip>
          </div>
          <Select
            value={reasonCode}
            onValueChange={(v) => setReasonCode(v as BanReasonCode)}
          >
            <SelectTrigger id={`${id}-rc`}>
              <SelectValue placeholder="Elige un motivo" />
            </SelectTrigger>
            <SelectContent>
              {BAN_REASON_CODES.map((c) => (
                <SelectItem key={c} value={c}>
                  {BAN_REASONS[c].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {(escalate || reasonHint) && (
            <Alert variant={escalate ? "warning" : "default"}>
              {escalate ? (
                <TriangleAlertIcon aria-hidden />
              ) : (
                <InfoIcon aria-hidden />
              )}
              <AlertDescription>
                {escalate
                  ? "Pásale el caso a un moderador, con la prueba."
                  : `Recomendado: ${reasonHint}.`}{" "}
                <a
                  href="/help/soporte/reglas-de-moderacion"
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  Ver reglas de moderación
                </a>
                .
              </AlertDescription>
            </Alert>
          )}
          {ban && !ban.reason_code && !reasonCode && (
            <p className="text-xs text-muted-foreground">
              Este baneo se puso antes de que existiera la lista de motivos.
              Puedes elegirle uno: su texto queda como descripción.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1">
              <Label htmlFor={`${id}-r`}>
                Descripción{" "}
                <span className="font-normal text-muted-foreground">
                  {reasonCode === "other"
                    ? "(obligatoria)"
                    : "(opcional, recomendada)"}
                </span>
              </Label>
              <InfoTip label="Para qué sirve: Descripción">
                Lo que pasó en este caso. Es pública: va en la lista de baneos
                después del motivo, así que sin datos personales.
              </InfoTip>
            </span>
            <span className="font-mono text-sm text-muted-foreground">
              {description.length}/200
            </span>
          </div>
          <Textarea
            id={`${id}-r`}
            rows={2}
            maxLength={200}
            value={description}
            placeholder="Qué pasó. Se muestra en la lista pública y al intentar entrar al servidor."
            onChange={(e) => setDescription(e.target.value)}
          />
          {otherNeedsDesc && (
            <p className="text-xs text-destructive">
              Con "Otros" la descripción es obligatoria.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <span
            id={`${id}-d`}
            className="flex items-center gap-1 text-sm font-medium"
          >
            Duración
            <InfoTip label="Para qué sirve: Duración">
              {support
                ? "El soporte banea por minutos, hasta el máximo que fija un admin."
                : canPermanent
                  ? "Hasta cuándo dura. Permanente solo lo puede cambiar o levantar un admin."
                  : "Hasta cuándo dura: como mucho un año. Para más, o permanente, pídeselo a un admin."}
            </InfoTip>
          </span>
          <div
            role="radiogroup"
            aria-labelledby={`${id}-d`}
            className="flex flex-wrap gap-1.5"
          >
            {durations.map((d) => (
              <button
                key={d.key}
                type="button"
                role="radio"
                aria-checked={dur === d.key}
                onClick={() => setDur(d.key)}
                className={cn(
                  "h-9 rounded-lg border px-3 text-[13px] transition-colors",
                  dur === d.key
                    ? "border-primary bg-primary/10 font-semibold"
                    : "hover:bg-muted"
                )}
              >
                {d.label}
              </button>
            ))}
          </div>
          {dur === "hours" && (
            <label className="flex items-center gap-2 text-sm">
              <Input
                type="number"
                inputMode="numeric"
                min={1}
                max={BAN_MAX_HOURS}
                step={1}
                aria-label="Cuántas horas"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                className="w-24"
              />
              {hoursN === 1 ? "hora" : "horas"}
            </label>
          )}
          {dur === "minutes" && (
            <label className="flex items-center gap-2 text-sm">
              <Input
                type="number"
                inputMode="numeric"
                min={1}
                max={maxMinutes || undefined}
                step={1}
                aria-label="Cuántos minutos"
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
                className="w-24"
              />
              {minutesN === 1 ? "minuto" : "minutos"}
            </label>
          )}
          {dur === "date" && (
            <Input
              type="date"
              aria-label="Vence el"
              max={maxDate}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-fit"
            />
          )}
          <span
            className={cn(
              "text-xs",
              dateOk && hoursOk && minutesOk
                ? "text-muted-foreground"
                : "text-destructive"
            )}
          >
            {!dateFuture
              ? "La fecha tiene que ser futura."
              : !dateInRange
                ? "Puedes banear hasta un año. Para más, o permanente, pídeselo a un admin."
                : !hoursOk
                  ? `Pon un número entero de horas, de 1 a ${BAN_MAX_HOURS}.`
                  : !minutesOk
                    ? !maxMinutes
                      ? "Cargando los límites del soporte…"
                      : supportLimit && validBanMinutes(minutesN, maxMinutes)
                        ? `Un baneo de soporte dura hasta ${minutesText(maxMinutes)} desde que lo pusiste: como mucho, hasta el ${fmtDateTime(supportLimit.toISOString())}.`
                        : `Pon un número entero de minutos, de 1 a ${maxMinutes}.`
                    : shown === null
                      ? "No vence. Solo un admin lo puede cambiar o levantar."
                      : `Vence el ${(dur === "date" ? fmtDate : fmtDateTime)(shown)}.`}
          </span>
        </div>

        <Alert>
          <InfoIcon aria-hidden />
          <AlertDescription>
            En {inScope(ban ? ban.game : scope)}: lo saca de la cola del
            matchmaking y no puede volver a buscar partida ni entrar a los
            servidores. Si está jugando, el servidor lo echa en 5 minutos como
            mucho
            {support ? (
              ". Si hace falta más tiempo, pásale el caso a un moderador."
            ) : (
              <>
                {" "}
                (o en el acto con <span className="font-mono">!ban</span> ahí).
              </>
            )}{" "}
            No se le avisa por Discord.
          </AlertDescription>
        </Alert>

        {(mutation.isError || createPlayer.isError) && (
          <p role="alert" className="text-sm text-destructive">
            {errorMessage(mutation.error ?? createPlayer.error)}
          </p>
        )}

        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={mutation.isPending}
          >
            Cancelar
          </Button>
          <Button
            disabled={!ready}
            onClick={submit}
            className="bg-destructive text-white hover:bg-destructive/90"
          >
            {ban ? "Guardar cambios" : "Banear"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Option({
  on,
  label,
  info,
  onClick,
}: {
  on: boolean
  label: string
  info: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onClick}
      className={cn(
        "flex min-h-11 items-center justify-between gap-2 rounded-lg border px-3 text-left",
        on ? "border-primary bg-primary/10" : "hover:bg-muted"
      )}
    >
      <span className="font-medium break-all">{label}</span>
      <span className="text-xs text-muted-foreground">{info}</span>
    </button>
  )
}
