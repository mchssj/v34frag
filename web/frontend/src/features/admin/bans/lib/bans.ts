import type { Tone } from "../../lib/format"
import type { Ban, BanStatus } from "../types"
import { endOfDayIso } from "../../lib/format"
import { BAN_REASONS } from "./ban-reasons"

// Reglas de la sección Baneos que no dependen de React.

export const BAN_STATUS: Record<BanStatus, { label: string; tone: Tone }> = {
  active: { label: "Activo", tone: "danger" },
  expired: { label: "Vencido", tone: "neutral" },
  lifted: { label: "Levantado", tone: "neutral" },
}

/** Nombre a mostrar: el alias de la ficha, el último nick del SteamID o el SteamID. */
export const banLabel = (b: Ban) =>
  b.player?.alias ?? b.nick ?? b.steam_id ?? "—"

/**
 * El motivo que ve cualquiera en el perfil: solo el de la lista. La descripción y el texto libre de los baneos viejos se
 * escribieron para el staff.
 */
export function publicBanReason(
  b: Pick<Ban, "reason_code" | "source">
): string {
  if (b.reason_code) return BAN_REASONS[b.reason_code].label
  if (b.source === "anticheat") return BAN_REASONS.cheats.label
  if (b.source === "evasion") return BAN_REASONS.ban_evasion.label
  return BAN_REASONS.other.label
}

const AC_NAME = "CMLeague Anticheat"

/** Origen para la lista: chip y, debajo, quién lo puso. */
export function banOrigin(b: Ban): { label: string; tone: Tone; by: string } {
  const who = b.created_by?.alias ?? "—"
  if (b.source === "server")
    return {
      label: `!ban · ${b.server?.name ?? "servidor"}`,
      tone: "primary",
      by: who,
    }
  if (b.source === "import")
    return { label: "Importado", tone: "warn", by: "Servidores viejos" }
  if (b.source === "anticheat")
    return { label: "Anticheat", tone: "warn", by: AC_NAME }
  if (b.source === "evasion")
    return { label: "Evasión", tone: "warn", by: AC_NAME }
  return { label: "Web", tone: "neutral", by: who }
}

/** Origen y autor en una frase, para "Qué pasó". */
export function banAuthor(b: Ban): string {
  const who = b.created_by?.alias ?? "—"
  if (b.source === "import")
    return "Importado de los banned_user.cfg de los servidores."
  if (b.source === "anticheat")
    return `Automático, por ${AC_NAME}: detectó un cheat conocido.`
  if (b.source === "evasion")
    return `Automático, por ${AC_NAME}: otra cuenta en una máquina baneada.`
  return b.source === "server"
    ? `Con !ban en ${b.server?.name ?? "el servidor"}, por ${who} (admin del juego).`
    : `Desde la web, por ${who}.`
}

export type BanStep = {
  title: string
  at: string | null
  text: string
  tone: "danger" | "win" | "muted"
  /** Baneo nuevo que reemplazó a este. */
  replacedBy?: string
}

/** "Qué pasó": cuándo se puso y cómo terminó (o cuándo termina). */
export function banSteps(b: Ban): BanStep[] {
  const steps: BanStep[] = [
    { title: "Baneado", at: b.created_at, text: banAuthor(b), tone: "danger" },
  ]
  const by = b.lifted?.by?.alias ?? "—"
  if (b.status === "lifted" && b.lifted?.replaced_by)
    steps.push({
      title: "Reemplazado",
      at: b.lifted.at,
      text: `${by} le puso un baneo nuevo y este quedó levantado.`,
      tone: "muted",
      replacedBy: b.lifted.replaced_by,
    })
  else if (b.status === "lifted")
    steps.push({
      title: "Levantado",
      at: b.lifted?.at ?? null,
      text: `Por ${by}${b.lifted?.reason ? `: ${b.lifted.reason}` : "."}`,
      tone: "win",
    })
  else if (b.status === "expired")
    steps.push({
      title: "Venció",
      at: b.expires_at,
      text: "Puede volver a entrar.",
      tone: "win",
    })
  else if (b.permanent)
    steps.push({
      title: "No vence",
      at: null,
      text: "Hasta que un admin lo levante.",
      tone: "muted",
    })
  else
    steps.push({
      title: "Vence",
      at: b.expires_at,
      text: "Después puede volver a entrar solo, sin que nadie haga nada.",
      tone: "muted",
    })
  return steps
}

/**
 * Cambiar o levantar: solo uno activo, y uno permanente solo si se pueden tocar los permanentes. El soporte
 * (`supportUserId`, replanteo 117), solo los que puso él.
 */
export const canEditBan = (
  b: Ban,
  canPermanent: boolean,
  supportUserId?: string
) =>
  b.status === "active" &&
  (canPermanent || !b.permanent) &&
  (!supportUserId || b.created_by?.id === supportUserId)

// Los límites del soporte (minutos, y baneos por jugador en tantos días) los fija un admin y vienen de la API
// (replanteo 121): acá no hay números fijos.

/** ¿Es un número entero de minutos válido para el soporte (de 1 al máximo que fijó un admin)? */
export const validBanMinutes = (m: number, max: number) =>
  Number.isInteger(m) && m >= 1 && m <= max

/** Hasta dónde puede llegar un baneo de soporte al cambiarlo: el máximo de minutos desde que se puso. */
export const supportBanLimit = (
  b: Pick<Ban, "created_at">,
  maxMinutes: number
) => new Date(new Date(b.created_at).getTime() + maxMinutes * 60_000)

/** "los últimos 7 días" / "el último día". */
export const windowText = (days: number) =>
  days === 1 ? "el último día" : `los últimos ${days} días`

/** "Le queda 1 de 3 en los últimos 7 días" / "Ya tiene 3" para el formulario del soporte. */
export function supportQuotaText(q: {
  remaining: number
  max: number
  window_days: number
}): string {
  const w = windowText(q.window_days)
  if (q.remaining <= 0)
    return q.max === 1
      ? `Ya tiene 1 baneo de soporte en ${w}: pásale el caso a un moderador.`
      : `Ya tiene ${q.max} baneos de soporte en ${w}: pásale el caso a un moderador.`
  return q.remaining === 1
    ? `Le queda 1 baneo de soporte de ${q.max} en ${w}.`
    : `Le quedan ${q.remaining} baneos de soporte de ${q.max} en ${w}.`
}

/** "120 minutos" / "1 minuto". */
export const minutesText = (m: number) =>
  m === 1 ? "1 minuto" : `${m} minutos`

/** El resumen de los límites del soporte, en una frase. */
export const supportLimitsText = (l: {
  max_minutes: number
  max_bans: number
  window_days: number
}) =>
  `hasta ${minutesText(l.max_minutes)} y ${l.max_bans === 1 ? "1 vez" : `${l.max_bans} veces`} por jugador en ${windowText(l.window_days)}`

/** Días ("7"), unas horas a elección, hasta una fecha o permanente. */
export type Duration = "hours" | "1" | "3" | "7" | "30" | "date" | "perm"

/** Horas que se pueden poner en un baneo por horas; para más, los días o una fecha. */
export const BAN_MAX_HOURS = 72

/** ¿Es un número entero de horas válido (1 a 72)? */
export const validBanHours = (h: number) =>
  Number.isInteger(h) && h >= 1 && h <= BAN_MAX_HOURS

/** Fecha de vencimiento del baneo (null = permanente). */
export function banExpiry(
  d: Duration,
  date: string,
  now = new Date(),
  hours = 1
): string | null {
  if (d === "perm") return null
  if (d === "date") return endOfDayIso(date)
  if (d === "hours")
    return new Date(now.getTime() + hours * 3_600_000).toISOString()
  return new Date(now.getTime() + Number(d) * 86_400_000).toISOString()
}

/** Cuánto le falta a un baneo activo: minutos u horas si vence en menos de un día. */
export function banRemaining(iso: string, now = new Date()): string {
  const ms = new Date(iso).getTime() - now.getTime()
  if (ms < 3_600_000) return `en ${Math.max(1, Math.ceil(ms / 60_000))} min`
  if (ms < 86_400_000) {
    const h = Math.round(ms / 3_600_000)
    return h === 1 ? "en 1 hora" : `en ${h} horas`
  }
  const days = Math.ceil(ms / 86_400_000)
  return days === 1 ? "mañana" : `en ${days} días`
}
