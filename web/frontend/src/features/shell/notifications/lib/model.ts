import {
  format,
  formatDistanceStrict,
  isSameDay,
  parseISO,
  subDays,
} from "date-fns"
import { es } from "date-fns/locale"

import type { Schemas } from "@/api/client"
import type { AppPath } from "../../lib/nav"
import { templateOf, type MedalLook } from "@/features/medals/templates"
import { REASON_TEXT } from "@/features/matchmaking/labels"
import { gameLabel } from "@/features/shell/lib/game"
import { COMMENT_REPORT_REASON } from "@/features/player/components/CommentReportDialog"
import { MEDIA_REASON } from "@/features/player/components/MediaReportDialog"
import {
  awardOf,
  tierOf,
  type PinAward,
  type PinMetal,
  type PinStyle,
  type PinTier,
} from "@/features/pins/pinSvg"
import { eloRecomputeError } from "@/lib/eloRecompute"

// Notificaciones de la API (contrato notificaciones.md, sección 12). La base guarda `type` y `data`
// con los nombres del momento; el texto, el icono y el link se arman acá.

export type Notification = Schemas["Notification"]
export type NotificationCategory = Notification["category"]
export type NotificationTab = "all" | "unread" | "requests"

export type NotificationKind =
  | "invite"
  | "roster"
  | "team"
  | "tournament"
  | "veto"
  | "pcw"
  | "elo"
  | "medal"
  | "account"
  | "news"
  | "admin"
  | "friend"

export type NotificationLink = {
  to: AppPath
  params?: Record<string, string>
  search?: Record<string, string>
}

export type Described = {
  kind: NotificationKind
  title: string
  body: string
  link?: NotificationLink
  /** La medalla dibujada en lugar del ícono (replanteo 79). */
  medal?: MedalLook & { title: string }
  /** El pin o el premio de torneo dibujado en lugar del ícono (replanteo 123). */
  pin?: {
    tier?: PinTier
    award?: PinAward
    metal?: PinMetal
    style?: PinStyle
    event: string
    year: number
  }
}

/** Pendiente de aceptar o rechazar desde la lista. */
export const isPending = (n: Notification) =>
  n.actionable && n.resolution === null
/** Se destacan con el color primario: lo que espera una respuesta o un turno. */
export const isUrgent = (n: Notification) =>
  isPending(n) || n.type === "veto_turn"

export function filterByTab(items: Notification[], tab: NotificationTab) {
  if (tab === "unread") return items.filter((n) => !n.read)
  if (tab === "requests") return items.filter((n) => n.actionable)
  return items
}

/** "hace 5 minutos", "hace 3 horas", "ayer", "hace 4 días". */
export function timeAgo(iso: string, now = new Date()) {
  const date = parseISO(iso)
  if (isSameDay(date, subDays(now, 1))) return "ayer"
  return formatDistanceStrict(date, now, { addSuffix: true, locale: es })
}

// ---------- lectura de `data` ----------

type Data = Record<string, unknown>
const obj = (v: unknown): Data =>
  v && typeof v === "object" ? (v as Data) : {}
/** (replanteo 186) " en CS:GO" si el aviso es de otro juego que v34; los de v34 no lo dicen, como siempre. */
const inGame = (d: Record<string, unknown>) =>
  typeof d.game === "string" && d.game !== "v34"
    ? ` en ${gameLabel(d.game)}`
    : ""
const str = (v: unknown, fallback = "") =>
  typeof v === "string" && v.trim() ? v : fallback
const num = (v: unknown) => (typeof v === "number" ? v : null)

/** El dibujo de una medalla que viene en el aviso, si es de una plantilla conocida. */
function medalOf(v: unknown): (MedalLook & { title: string }) | undefined {
  const m = obj(v)
  if (!templateOf(str(m.template))) return undefined
  const text = (x: unknown) => (typeof x === "string" ? x : null)
  return {
    template: str(m.template),
    title: str(m.title),
    number: text(m.number),
    label: text(m.label),
    band: text(m.band),
    metal: text(m.metal),
    accent: text(m.accent),
  }
}
/** Nombre de un equipo, bando, torneo o temporada: `{ name }` o el texto directo. */
const nameOf = (v: unknown, fallback = "") =>
  typeof v === "string" ? str(v, fallback) : str(obj(v).name, fallback)
const idOf = (v: unknown) => str(obj(v).id)
const signed = (n: number) =>
  n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : "0"
/** El juego de un aviso de juego habilitado o deshabilitado (replanteo 189). */
const gameName = (d: Record<string, unknown>) =>
  (str(d.game) && gameLabel(str(d.game))) || str(d.name) || "un juego"

const day = (iso: unknown) => {
  const v = str(iso)
  return v ? format(parseISO(v), "EEE d 'de' MMM, HH:mm", { locale: es }) : ""
}

const ROLE: Record<string, string> = {
  player: "Activo",
  sub: "Suplente",
  coach: "Coach",
}
const BOOKING_ATTENTION: Record<string, string> = {
  wait_expired: "Se terminó la espera: decide qué hacer",
  server_lost: "El servidor de la partida no responde",
  server_abort: "El servidor no pudo tomar la partida",
  between_long: "Más de 30 minutos entre mapas",
  too_long: "La partida pasó el tiempo máximo",
}
// "jugador" como en la barra lateral (QA 2026-12-04: el aviso decía "usuario").
const ACCOUNT_ROLE: Record<string, string> = {
  user: "jugador",
  organizer: "organizador",
  support: "parte del soporte",
  moderator: "moderador",
  admin: "admin",
}
const CATEGORY: Record<NotificationCategory, [NotificationKind, string]> = {
  team: ["team", "Equipos"],
  tournament: ["tournament", "Torneos"],
  pcw: ["pcw", "PCW"],
  elo: ["elo", "Mixes y ELO"],
  season: ["medal", "Temporadas"],
  account: ["account", "Cuenta"],
  news: ["news", "Novedades"],
  admin: ["admin", "Administración"],
  friends: ["friend", "Amigos"],
}

const KILL_LABEL: Record<number, string> = {
  3: "3 kills",
  4: "4 kills",
  5: "ace",
}

/** "2 rondas de 4 kills y un clutch 1v2": las jugadas de una partida, juntas por tipo. */
export function clipsSummary(kills: number[], clutches: number[]): string {
  const parts: string[] = []
  for (const k of [5, 4, 3]) {
    const n = kills.filter((x) => x === k).length
    if (n === 1)
      parts.push(k === 5 ? "un ace" : `una ronda de ${KILL_LABEL[k]}`)
    else if (n > 1)
      parts.push(k === 5 ? `${n} aces` : `${n} rondas de ${KILL_LABEL[k]}`)
  }
  for (const vs of [...new Set(clutches)].sort((a, b) => b - a)) {
    const n = clutches.filter((x) => x === vs).length
    parts.push(n === 1 ? `un clutch 1v${vs}` : `${n} clutches 1v${vs}`)
  }
  if (parts.length === 0)
    return "Mira cómo te fue en las estadísticas de la partida."
  const text =
    parts.length === 1
      ? parts[0]!
      : `${parts.slice(0, -1).join(", ")} y ${parts.at(-1)}`
  return text.charAt(0).toUpperCase() + text.slice(1) + "."
}

const matchLink = (id: string): NotificationLink | undefined =>
  id ? { to: "/match/$id", params: { id } } : undefined
const teamLink = (team: unknown): NotificationLink | undefined =>
  idOf(team) ? { to: "/teams/$id", params: { id: idOf(team) } } : undefined
const eventLink = (event: unknown): NotificationLink | undefined =>
  idOf(event) ? { to: "/events/$id", params: { id: idOf(event) } } : undefined
/** La pestaña Draft del torneo (replanteo 173). */
const draftLink = (event: unknown): NotificationLink | undefined =>
  idOf(event)
    ? {
        to: "/events/$id",
        params: { id: idOf(event) },
        search: { tab: "draft" },
      }
    : undefined
const count = (v: unknown) => (typeof v === "number" ? v : Number(v) || 0)
/** Fecha y hora cortas ("vie 5 dic, 18:00"); sin fecha, "cierre". */
const whenOf = (v: unknown) => {
  const t = typeof v === "string" ? new Date(v) : null
  return t && !Number.isNaN(t.getTime())
    ? t.toLocaleString("es", {
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "cierre"
}
/** El perfil de un jugador ({ id, alias }); el link va por el nick. */
const playerLink = (player: unknown): NotificationLink | undefined => {
  const nick = str(obj(player).alias)
  return nick ? { to: "/player/$nick", params: { nick } } : undefined
}
/** Los comentarios del perfil propio (replanteo 91). */
const wallLink = (profile: unknown): NotificationLink | undefined => {
  const nick = str(obj(profile).alias)
  return nick
    ? { to: "/player/$nick", params: { nick }, search: { tab: "comentarios" } }
    : undefined
}
/** Una tierlist (replanteo 137). */
const tierlistLink = (tierlist: unknown): NotificationLink | undefined =>
  idOf(tierlist)
    ? { to: "/tierlists/$id", params: { id: idOf(tierlist) } }
    : undefined
const adminEventLink = (event: unknown): NotificationLink | undefined =>
  idOf(event)
    ? { to: "/admin/events/$id", params: { id: idOf(event) } }
    : undefined

/** Texto, icono y link de una notificación. `me` es el alias propio (link al perfil público). */
export function describe(n: Notification, me?: string | null): Described {
  const d = n.data
  const actor = str(n.actor?.alias)
  const team = nameOf(d.team, "tu equipo")
  const player = str(obj(d.player).alias, "Un jugador")
  const profile: NotificationLink | undefined = me
    ? { to: "/player/$nick", params: { nick: me } }
    : { to: "/profile" }

  // Partidas de torneo y PCW: data.match con los dos bandos.
  const m = obj(d.match)
  const matchId = str(m.match_id, str(d.match_id))
  const vs = `${nameOf(m.team1, "Equipo 1")} vs ${nameOf(m.team2, "Equipo 2")}`
  const where = nameOf(m.event) || (m.kind === "pcw" ? "PCW" : "")
  const score = `${nameOf(m.team1, "Equipo 1")} ${num(d.score1) ?? 0}-${num(d.score2) ?? 0} ${nameOf(m.team2, "Equipo 2")}`
  const scoreNote = d.walkover
    ? "Ganó por W.O."
    : d.corrected
      ? "Resultado corregido."
      : where || "Partida terminada."
  const map = str(d.map, "un mapa")
  const season = nameOf(d.season, "la temporada")

  switch (n.type) {
    // ---------- equipos ----------
    case "team_invite":
      return {
        kind: "invite",
        title: `Invitación a ${team}`,
        body: actor
          ? `${actor} te invitó a unirte al plantel.`
          : "Te invitaron a unirte al plantel.",
      }
    case "team_join_request":
      return {
        kind: "roster",
        title: `${player} quiere entrar a ${team}`,
        body: "Pedido para unirse al plantel.",
        link: teamLink(d.team),
      }
    case "team_invite_answered":
      return {
        kind: "roster",
        title: `${player} ${d.accepted ? "aceptó" : "rechazó"} tu invitación`,
        body: team,
        link: teamLink(d.team),
      }
    case "team_join_answered":
      return {
        kind: "team",
        title: `${team} ${d.accepted ? "aceptó" : "rechazó"} tu pedido`,
        body: d.accepted
          ? "Ya eres parte del plantel."
          : "Puedes pedir entrar a otro equipo.",
        link: teamLink(d.team),
      }
    case "team_captain":
      return {
        kind: "team",
        title: `Ahora eres el líder de ${team}`,
        body: "Puedes invitar jugadores y vetar mapas.",
        link: teamLink(d.team),
      }
    case "team_removed":
      return {
        kind: "team",
        title: `Te sacaron de ${team}`,
        body: str(d.reason)
          ? `Motivo: ${str(d.reason)}`
          : "Ya no eres parte del plantel.",
      }
    case "team_staff_action": {
      // Acción de un moderador o un admin sobre el equipo; le llega siempre al líder.
      const who =
        d.by === "admin"
          ? "Un admin"
          : d.by === "support"
            ? "Alguien de soporte"
            : "Un moderador"
      const what: Record<string, string> = {
        renamed: `cambió el nombre del equipo a ${str(d.name, team)}`,
        logo_removed: `quitó el logo de ${team}`,
        member_removed: `sacó a ${player} de ${team}`,
        captain_changed: `pasó el liderazgo de ${team} a ${player}`,
        member_added: `sumó a ${player} a ${team}`,
        role_changed: `cambió el rol de ${player} en ${team}`,
        dissolved: `disolvió ${team}`,
      }
      return {
        kind: "team",
        title: `${who} ${what[str(d.action)] ?? `hizo un cambio en ${team}`}`,
        body: str(d.reason)
          ? `Motivo: ${str(d.reason)}`
          : "Sin motivo indicado.",
        link: d.action === "dissolved" ? undefined : teamLink(d.team),
      }
    }
    case "team_member_left":
      return {
        kind: "roster",
        title: `${player} dejó ${team}`,
        body: "Salió del plantel.",
        link: teamLink(d.team),
      }
    case "team_role_changed":
      return {
        kind: "team",
        title: `Ahora eres ${ROLE[str(d.role)] ?? "parte del plantel"} en ${team}`,
        body: str(d.reason)
          ? `Motivo: ${str(d.reason)}`
          : "Cambió tu rol en el plantel.",
        link: teamLink(d.team),
      }
    case "team_added":
      return {
        kind: "team",
        title: `Un admin te sumó a ${team}`,
        body: ROLE[str(d.role)] ? `Como ${ROLE[str(d.role)]}.` : "",
        link: teamLink(d.team),
      }
    case "team_deleted":
      return {
        kind: "team",
        title: `Se borró el equipo ${team}`,
        body: "El equipo ya no existe.",
      }
    case "team_request_answered":
      return {
        kind: "team",
        title: `${d.approved ? "Aprobaron" : "Rechazaron"} tu equipo ${str(d.name)}`,
        body: d.approved
          ? "Ya puedes armar el plantel."
          : "Puedes pedirlo de nuevo con otros datos.",
        link: { to: "/myteam" },
      }

    // ---------- torneos ----------
    case "event_registration":
      return {
        kind: "tournament",
        title: d.registered
          ? `${team} quedó inscrito en ${nameOf(d.event)}`
          : `${team} quedó fuera de ${nameOf(d.event)}`,
        // (replanteo 175) Un equipo de draft lo inscribe el draft al terminar, no el organizador.
        body: d.draft
          ? "Lo inscribió el draft: el equipo quedó armado."
          : "Lo hizo el organizador del torneo.",
        link: eventLink(d.event),
      }
    case "event_fixture":
      return {
        kind: "tournament",
        title: `Fixture listo en ${nameOf(d.event, "el torneo")}`,
        body: `Tu primer rival es ${nameOf(d.opponent, "a confirmar")}.`,
        link: matchLink(str(d.match_id)),
      }
    case "match_scheduled":
      return {
        kind: "tournament",
        title: `Nuevo horario: ${vs}`,
        body: day(m.starts_at) || "Sin horario.",
        link: matchLink(matchId),
      }
    case "match_soon":
      return {
        kind: "tournament",
        title: "Tu partida empieza en menos de una hora",
        body: `${vs}${where ? ` · ${where}` : ""}${day(m.starts_at) ? ` · ${day(m.starts_at)}` : ""}`,
        link: matchLink(matchId),
      }
    case "veto_turn":
      return {
        kind: "veto",
        title: "Te toca vetar",
        body: `${vs} · ${d.action === "pick" ? "elegir" : "banear"} un mapa`,
        link: matchLink(matchId),
      }
    case "veto_done": {
      const maps = (Array.isArray(d.maps) ? d.maps : [])
        .map((x) => str(obj(x).version, str(obj(x).map)))
        .filter(Boolean)
      return {
        kind: "veto",
        title: `Veto terminado: ${vs}`,
        body: maps.length ? maps.join(" · ") : "Ya están los mapas.",
        link: matchLink(matchId),
      }
    }
    case "veto_reset":
      return {
        kind: "veto",
        title: "Se reinició el veto",
        body: `${vs}: el organizador lo empieza de nuevo.`,
        link: matchLink(matchId),
      }
    case "match_result":
      return {
        kind: "tournament",
        title: `Resultado: ${score}`,
        body: scoreNote,
        link: matchLink(matchId),
      }
    case "event_progress":
      return {
        kind: "tournament",
        title:
          d.result === "champion"
            ? `¡${team} es campeón de ${nameOf(d.event)}!`
            : `${team} es subcampeón de ${nameOf(d.event)}`,
        body: "Felicitaciones al plantel.",
        link: eventLink(d.event),
      }
    // (replanteo 123) Pines y premios de torneo.
    case "event_pin": {
      const tier = str(d.tier, "champion") as PinTier
      return {
        kind: "tournament",
        title: `${tierOf(tier).name} en ${nameOf(d.event, "el torneo")}`,
        body: `${str(d.team, "Tu equipo")} recibió el pin. Ya está en tu vitrina.`,
        link: d.event_id
          ? { to: "/events/$id", params: { id: str(d.event_id) } }
          : profile,
        pin: {
          tier,
          metal: (str(d.metal) || undefined) as PinMetal | undefined,
          style: (str(d.style) || undefined) as PinStyle | undefined,
          event: nameOf(d.event, "Torneo"),
          year: Number(d.year) || new Date().getFullYear(),
        },
      }
    }
    case "event_award": {
      const award = str(d.award, "mvp") as PinAward
      return {
        kind: "tournament",
        title: `${awardOf(award).name} de ${nameOf(d.event, "el torneo")}`,
        body: "Ganaste un premio individual. Ya está en tu vitrina.",
        link: d.event_id
          ? { to: "/events/$id", params: { id: str(d.event_id) } }
          : profile,
        pin: {
          award,
          style: (str(d.style) || undefined) as PinStyle | undefined,
          event: nameOf(d.event, "Torneo"),
          year: Number(d.year) || new Date().getFullYear(),
        },
      }
    }
    // (replanteo 173) Torneo con draft de capitanes.
    case "draft_invite":
      return {
        kind: "tournament",
        title: `¿Juegas ${nameOf(d.event, "el torneo relámpago")}?`,
        body: `Estás invitado por estar en el ranking. Anótate antes del ${whenOf(d.closes_at)}.`,
        link: draftLink(d.event),
      }
    case "draft_dropped":
      return {
        kind: "tournament",
        // (replanteo 175) Al cierre, el baneado queda fuera (reason "ban").
        ...(d.reason === "ban"
          ? {
              title: `Quedaste fuera de ${nameOf(d.event, "el torneo")}`,
              body: "Tenías un baneo vigente al cierre de la inscripción.",
            }
          : {
              title: `Saliste del ranking: ya no estás en ${nameOf(d.event, "el torneo")}`,
              body: "Si vuelves a entrar antes del cierre, te llega la invitación de nuevo.",
            }),
        link: draftLink(d.event),
      }
    case "draft_short":
      return {
        kind: "tournament",
        title: `${nameOf(d.event, "Tu torneo")} cerró sin cupo`,
        body: `Se anotaron ${count(d.signed_up)}: hacen falta 10. Alarga la inscripción o cancélalo.`,
        link: draftLink(d.event),
      }
    case "draft_captain":
      return {
        kind: "tournament",
        title: `Eres capitán en ${nameOf(d.event, "el torneo")}`,
        body: `Acepta antes del ${whenOf(d.expires_at)} para armar tu equipo en el draft.`,
        link: draftLink(d.event),
      }
    case "draft_your_turn":
      return {
        kind: "tournament",
        title: `Te toca elegir en ${nameOf(d.event, "el draft")}`,
        body: `${d.pot === "pot2" ? "Bombo 2" : "Bombo 1"} · hasta el ${whenOf(d.ends_at)}. Si no eliges, se elige uno al azar.`,
        link: draftLink(d.event),
      }
    case "event_lineup":
      return {
        kind: "tournament",
        title: d.registered
          ? `Estás en la alineación de ${nameOf(d.team, "tu equipo")}`
          : `Te sacaron de la alineación de ${nameOf(d.team, "tu equipo")}`,
        body: d.registered
          ? `${d.role === "sub" ? "Como suplente" : "Como titular"} en ${nameOf(d.event, "el torneo")}.`
          : `Ya no juegas ${nameOf(d.event, "el torneo")} con ese equipo.`,
        link: eventLink(d.event),
      }
    case "draft_picked":
      return {
        kind: "tournament",
        title: `Juegas en ${nameOf(d.team, "un equipo")}`,
        body: d.auto
          ? `Te tocó al azar en el turno de ${str(d.captain, "su capitán")} (${nameOf(d.event, "el torneo")}).`
          : `${str(d.captain, "El capitán")} te eligió en ${nameOf(d.event, "el draft")}.`,
        link: draftLink(d.event),
      }
    case "draft_subs_open":
      return {
        kind: "tournament",
        title: `Fase de suplentes en ${nameOf(d.event, "el draft")}`,
        body: `Elige ${count(d.subs_max) === 1 ? "tu suplente" : `hasta ${count(d.subs_max)} suplentes`} antes del ${whenOf(d.ends_at)}: el primero que elige a alguien se lo queda.`,
        link: draftLink(d.event),
      }
    case "draft_sub_picked":
      return {
        kind: "tournament",
        title: `Eres suplente de ${nameOf(d.team, "un equipo")}`,
        body: `${str(d.captain, "El capitán")} te eligió en ${nameOf(d.event, "el draft")}.`,
        link: draftLink(d.event),
      }
    case "draft_sub_added":
      return {
        kind: "tournament",
        title: `Eres suplente de ${nameOf(d.team, "un equipo")}`,
        body: `Te sumó el organizador de ${nameOf(d.event, "el torneo")}.`,
        link: draftLink(d.event),
      }
    case "admin_team_name_report":
      return {
        kind: "admin",
        title: `Reportaron el nombre ${nameOf(d.team, "de un equipo")}`,
        body:
          d.reason === "offensive"
            ? "Motivo: es ofensivo."
            : d.reason === "impersonation"
              ? "Motivo: suplanta a otro equipo o persona."
              : "Motivo: otro.",
        link: { to: "/admin/teams", search: { filter: "reported" } },
      }
    case "event_cancelled":
      return {
        kind: "tournament",
        title: `Se canceló ${nameOf(d.event, "el torneo")}`,
        body: "El torneo no se juega.",
      }
    // (replanteo 80) Aprobación de lo que hace un organizador.
    case "event_reviewed":
      return {
        kind: "tournament",
        title: d.approved
          ? `Aprobaron tu torneo ${nameOf(d.event)}`
          : `Rechazaron tu torneo ${nameOf(d.event)}`,
        body: d.approved
          ? "Ya está publicado."
          : `${str(d.note, "Sin motivo.")} Corrígelo y vuelve a enviarlo.`,
        link: adminEventLink(d.event),
      }
    case "game_reviewed": {
      const pair = `${nameOf(d.team1, "Equipo 1")} vs ${nameOf(d.team2, "Equipo 2")}`
      return {
        kind: "tournament",
        title: `${d.approved ? "Aprobaron" : "Rechazaron"} el mix de ${map} en ${pair}`,
        body: d.approved
          ? "Ya se ven sus stats."
          : "Se desvinculó: el mapa quedó con su marcador como resultado a mano.",
        link: adminEventLink(d.event),
      }
    }
    // Reserva del servidor (replanteo 56): el texto de la partida llega en `title`.
    case "match_server_ready":
      return {
        kind: "tournament",
        title: `Hay servidor: ${str(d.title, vs)}`,
        body: `Entra a ${str(d.server, "el servidor")}: la conexión está en la partida.`,
        link: matchLink(matchId),
      }
    case "booking_attention":
      return {
        kind: "tournament",
        title:
          BOOKING_ATTENTION[str(d.reason)] ?? "La partida necesita atención",
        body: str(d.title, vs),
        link: matchLink(matchId),
      }

    // ---------- PCW ----------
    case "pcw_accepted":
      return {
        kind: "pcw",
        title: `${nameOf(d.rival, "Un rival")} aceptó tu PCW`,
        body: `${vs}. Hagan el veto en la sala.`,
        link: matchLink(matchId),
      }
    case "pcw_cancelled":
      // Llega con match_ref: team1 y team2 sueltos, sin `match`.
      return {
        kind: "pcw",
        title: "Se canceló la PCW",
        body: `${nameOf(d.team1, nameOf(m.team1, "Equipo 1"))} vs ${nameOf(d.team2, nameOf(m.team2, "Equipo 2"))}`,
        link: matchId ? matchLink(matchId) : undefined,
      }
    case "pcw_server_ready":
      return {
        kind: "pcw",
        title: `Hay servidor para tu PCW: ${str(d.title, vs)}`,
        body: `Entren a ${str(d.server, "el servidor")} en los próximos 15 minutos.`,
        // La sala tiene la conexión, el chat y quién entró: este aviso llega solo a los dos equipos.
        link: matchId ? { to: "/pcw", search: { sala: matchId } } : undefined,
      }
    case "pcw_abandoned":
      return {
        kind: "pcw",
        title: d.banned
          ? "Tu equipo abandonó la PCW"
          : "El rival abandonó la PCW",
        body: d.banned
          ? `${str(d.title, vs)}. No pueden crear ni aceptar PCW hasta el ${day(d.until) || "fin de la sanción"}.`
          : `${str(d.title, vs)}. No cuenta para ninguno de los dos.`,
        link: matchLink(matchId),
      }
    // (bitácora 2026-11-08-pcw-demo) Ofertas: el que publica elige entre las que le llegan.
    case "pcw_offer":
      return {
        kind: "pcw",
        title: `${nameOf(d.team, str(d.side, "Un equipo"))} mandó una oferta a tu anuncio`,
        body: d.proposed_at
          ? `Propone ${day(d.proposed_at) || "otra hora"}. Elegí la que más te sirva.`
          : "Elegí la que más te sirva en PCW.",
        link: { to: "/pcw" },
      }
    case "pcw_offer_chosen":
      return {
        kind: "pcw",
        title: `${nameOf(d.team, str(d.side, "El rival"))} eligió tu oferta`,
        body: 'Quedó en Mis PCW. Marquen "Estamos listos" cuando estén.',
        link: { to: "/pcw" },
      }
    case "pcw_offer_rejected":
      return {
        kind: "pcw",
        title: `${nameOf(d.team, str(d.side, "El equipo"))} eligió otra oferta`,
        body: "Hay más anuncios en el tablón.",
        link: { to: "/pcw" },
      }
    // (replanteo 35) Recordatorio de notify_due() y anuncio vencido.
    case "pcw_soon":
      return {
        kind: "pcw",
        title: "Tu PCW empieza en menos de una hora",
        body: `${vs}${day(m.starts_at) ? ` · ${day(m.starts_at)}` : ""}`,
        link: matchLink(matchId),
      }
    case "pcw_expired":
      return {
        kind: "pcw",
        title: "Tu anuncio de PCW venció",
        body: "Nadie lo aceptó a tiempo. Puedes publicarlo de nuevo.",
        link: { to: "/pcw" },
      }
    case "pcw_result":
      return {
        kind: "pcw",
        title: `Resultado de la PCW: ${score}`,
        body: d.corrected ? "Resultado corregido." : "Práctica terminada.",
        link: matchLink(matchId),
      }

    // ---------- mixes y ELO ----------
    case "level_changed": {
      const to = num(d.to) ?? 0
      const up = to > (num(d.from) ?? 0)
      return {
        kind: "elo",
        title: `${up ? "Subiste" : "Bajaste"} a nivel ${to}${inGame(d)}`,
        body: num(d.elo) !== null ? `${num(d.elo)} ELO` : "",
        link: profile,
      }
    }
    case "mix_review_resolved":
      return {
        kind: "elo",
        title: `${d.applied ? "Se aplicó" : "Se descartó"} el ELO del mix en ${map}${inGame(d)}`,
        body: "Era un mix interrumpido y lo revisó un admin.",
        link: matchLink(str(d.match_id)),
      }
    case "mix_deleted":
      return {
        kind: "elo",
        title: `Se borró el mix en ${map}`,
        body:
          d.elo_mode === "keep"
            ? "Tu ELO se mantuvo."
            : d.elo_mode === "revert"
              ? "Se revirtió el ELO que te dio."
              : "No movía ELO.",
      }
    // (replanteo 104) Solo le llega al que bloqueó.
    case "mm_block_ignored":
      return {
        kind: "elo",
        title: "No pudimos respetar tu bloqueo",
        body: `Para que los equipos quedaran parejos, en esta partida te tocó con ${str(obj(d.player).alias, "el jugador que bloqueaste")}.`,
        link: { to: "/play" },
      }
    case "elo_adjusted": {
      const set = num(d.set_elo)
      return {
        kind: "elo",
        title: d.removed
          ? `Se deshizo un ajuste de tu ELO${inGame(d)}`
          : set !== null
            ? `Un admin fijó tu ELO${inGame(d)} en ${set}`
            : `Un admin te ajustó el ELO${inGame(d)}: ${signed(num(d.delta) ?? 0)}`,
        body: str(d.reason),
        link: profile,
      }
    }
    case "clips_detected": {
      // (replanteo 83) Un solo aviso por partida, con todas las jugadas del jugador.
      const count = num(d.count) ?? 0
      const kills = (Array.isArray(d.kills) ? d.kills : []).filter(
        (k): k is number => typeof k === "number"
      )
      const clutches = (Array.isArray(d.clutches) ? d.clutches : []).filter(
        (k): k is number => typeof k === "number"
      )
      const id = str(d.match_id)
      return {
        kind: "elo",
        title:
          count === 1
            ? `Tienes una jugada destacada${str(d.map) ? ` en ${str(d.map)}` : ""}`
            : `Tienes ${count || "varias"} jugadas destacadas${str(d.map) ? ` en ${str(d.map)}` : ""}`,
        body: clipsSummary(kills, clutches),
        link: id
          ? { to: "/match/$id", params: { id }, search: { view: "stats" } }
          : undefined,
      }
    }
    case "clip_ready":
      return {
        kind: "elo",
        title: `Tu jugada de la ronda ${num(d.round) ?? "—"} ya tiene video`,
        body: num(d.clutch_vs)
          ? `Clutch 1v${num(d.clutch_vs)}`
          : `${num(d.kills) ?? 0} kills`,
        link: matchLink(str(d.match_id)),
      }

    // ---------- temporadas ----------
    case "season_ranked":
      return {
        kind: "medal",
        title: `Ya tienes puesto en ${season}${inGame(d)}`,
        body: `Llegaste a ${num(d.min_matches) ?? "los"} mixes en la temporada.`,
        link: { to: "/ranking" },
      }
    case "season_closed": {
      const medal = obj(d.medal)
      const drawn = medalOf(medal.design)
      const after = num(d.elo_after)
      const parts = [
        str(medal.name),
        after !== null &&
          after !== num(d.elo) &&
          `empiezas la próxima con ${after}`,
      ].filter(Boolean)
      return {
        kind: "medal",
        title:
          d.eligible && num(d.rank)
            ? `Cerró ${season}: terminaste ${num(d.rank)}.º`
            : `Cerró ${season}`,
        body: parts.length
          ? parts.join(" · ")
          : d.eligible
            ? "Gracias por jugar."
            : "No llegaste al mínimo de mixes para tener puesto.",
        link: profile,
        medal: drawn,
      }
    }
    case "medal_granted": {
      const drawn = medalOf(d.medal)
      return {
        kind: "medal",
        title: `Nueva medalla: ${str(d.title)}`,
        body: "Ya está en tu perfil.",
        link: profile,
        medal: drawn,
      }
    }

    // ---------- cuenta ----------
    case "steam_claimed":
      return {
        kind: "account",
        title: "Tu SteamID quedó vinculado",
        body: "Lo vinculaste con !claim desde el servidor.",
        link: { to: "/profile/link" },
      }
    case "steam_request_answered":
      return {
        kind: "account",
        title: `${d.approved ? "Aprobaron" : "Rechazaron"} tu pedido`,
        body: [
          `${d.kind === "remove" ? "Desvincular" : "Vincular"} un SteamID.`,
          str(d.reason),
        ]
          .filter(Boolean)
          .join(" "),
        link: { to: "/profile/link" },
      }
    case "alias_changed":
      return {
        kind: "account",
        title: `Tu alias ahora es ${str(d.alias)}`,
        body: "Lo cambió un admin.",
        link: { to: "/profile" },
      }
    case "avatar_removed":
      // (replanteo 117) Lo quitó alguien del staff; queda la imagen por defecto.
      return {
        kind: "account",
        title: "Te quitamos la foto de perfil",
        body: str(d.reason)
          ? `Motivo: ${str(d.reason)}. Puedes subir otra.`
          : "Puedes subir otra.",
        link: { to: "/profile" },
      }
    case "role_changed":
      return {
        kind: "account",
        title: `Ahora eres ${ACCOUNT_ROLE[str(d.role)] ?? "jugador"}`,
        body:
          d.role === "user"
            ? "Cambió tu rol en la web: ya no tienes los permisos del staff."
            : "Cambió tu rol en la web: tienes una sección nueva en Administración.",
      }
    // ---------- amigos (replanteo 85) ----------
    case "friend_request":
      return {
        kind: "friend",
        title: `${player} te envió una solicitud de amistad`,
        body: "Acéptala para ver su estado e invitarse a jugar.",
        link: playerLink(d.player),
      }
    case "friend_accepted":
      return {
        kind: "friend",
        title: `${player} aceptó tu solicitud`,
        body: "Ya son amigos.",
        link: playerLink(d.player),
      }
    // ---------- tu perfil (replanteo 91, en la categoría Amigos) ----------
    case "profile_comment":
      return {
        kind: "friend",
        title: `${player} comentó en tu perfil`,
        body: str(d.comment, "Mirá lo que te escribió."),
        link: wallLink(d.profile),
      }
    case "profile_like":
      return {
        kind: "friend",
        title: `A ${player} le gusta tu perfil`,
        body: "Te dio me gusta.",
        link: playerLink(d.player),
      }
    // ---------- tus tierlists (replanteo 137, en la categoría Amigos) ----------
    case "tierlist_comment":
      return {
        kind: "friend",
        title:
          `${player} comentó tu tierlist ${str(obj(d.tierlist).name)}`.trim(),
        body: str(d.comment, "Mirá lo que te escribió."),
        link: tierlistLink(d.tierlist),
      }
    case "tierlist_reply":
      return {
        kind: "friend",
        title: `${player} respondió tu comentario`,
        body: str(d.comment, "Mirá lo que te respondió."),
        link: tierlistLink(d.tierlist),
      }
    case "tierlist_like":
      return {
        kind: "friend",
        title: `A ${player} le gusta tu tierlist`,
        body: str(obj(d.tierlist).name, "Le dio me gusta."),
        link: tierlistLink(d.tierlist),
      }
    case "password_changed":
      return {
        kind: "account",
        title: "Se cambió tu contraseña",
        body: "Si no fuiste tú, avísale a un admin.",
        link: { to: "/profile/account" },
      }
    case "streamer_granted":
      return {
        kind: "account",
        title: "Ya puedes transmitir con el HUD",
        body: "Genera tu link para OBS en Mi perfil › Cuenta.",
        link: { to: "/profile/account" },
      }
    case "streamer_revoked":
      return {
        kind: "account",
        title: "Un admin te quitó el acceso al HUD",
        body: "Tu link de OBS dejó de andar.",
      }
    // (replanteo 113) La tienda: lo que hace un admin con tus puntos, tus artículos o tu portada.
    case "points_granted": {
      const amount = num(d.amount) ?? 0
      const what = d.currency === "vip" ? "monedas VIP" : "puntos"
      return {
        kind: "account",
        title:
          amount >= 0
            ? `Un admin te sumó ${amount} ${what}`
            : `Un admin te restó ${-amount} ${what}`,
        body: str(d.reason),
        link: { to: "/shop" },
      }
    }
    case "item_granted":
      return {
        kind: "account",
        title: `Te regalaron «${str(d.name, "un artículo")}»`,
        body: "Ya está en tu inventario: póntelo desde la Tienda.",
        link: { to: "/shop" },
      }
    case "item_revoked":
      return {
        kind: "account",
        title: `Un admin te quitó «${str(d.name, "un artículo")}»`,
        body: str(d.reason),
        link: { to: "/shop" },
      }
    case "cover_removed":
      return {
        kind: "account",
        title: "Te quitaron la portada",
        body: str(d.reason),
        link: { to: "/profile" },
      }
    // (bitácora 2026-11-13-avatar-y-fondo-propios) Un moderador o un admin sacó lo que subió. No se devuelve lo pagado.
    case "custom_removed":
      return {
        kind: "account",
        title:
          d.kind === "avatar"
            ? "Te sacaron tu avatar"
            : "Te sacaron tu fondo de miniperfil",
        body: str(d.reason),
        link: { to: "/shop" },
      }

    // ---------- novedades ----------
    case "event_new":
      return {
        kind: "news",
        title: `Nuevo torneo: ${nameOf(d.event)}`,
        body: str(d.starts_on)
          ? `Empieza el ${format(parseISO(str(d.starts_on)), "d 'de' MMMM", { locale: es })}.`
          : d.team_source === "draft"
            ? "Se arma con draft de capitanes: si estás en el ranking, te llega la invitación."
            : "Ya puedes inscribir a tu equipo.",
        link:
          d.team_source === "draft" ? draftLink(d.event) : eventLink(d.event),
      }
    // (replanteo 32 y 126) VIP y códigos: no tenían texto (QA 2026-12-04).
    case "vip_granted":
      return {
        kind: "account",
        title: d.lifetime ? "Ahora eres VIP para siempre" : "Ahora eres VIP",
        body:
          !d.lifetime && day(d.until)
            ? `Hasta el ${day(d.until)}.`
            : "Ya tienes los beneficios VIP.",
        link: { to: "/shop" },
      }
    case "vip_revoked":
      return {
        kind: "account",
        title: "Un admin te quitó el VIP",
        body: str(d.reason),
        link: { to: "/shop" },
      }
    case "vip_expiring":
      return {
        kind: "account",
        title: "Tu VIP está por vencer",
        body: day(d.ends_at)
          ? `Vence el ${day(d.ends_at)}.`
          : "Vence en unos días.",
        link: { to: "/shop" },
      }
    case "code_redeemed": {
      const amount = num(d.amount) ?? 0
      return {
        kind: "account",
        title: "Canjeaste un código",
        body:
          d.reward === "vip"
            ? `VIP por ${num(d.days) ?? 0} días${day(d.until) ? `, hasta el ${day(d.until)}` : ""}.`
            : d.reward === "points"
              ? `Te sumó ${amount} puntos.`
              : d.reward === "vip_coins"
                ? `Te sumó ${amount} monedas VIP.`
                : `Te dio «${str(d.name, "un artículo")}»: ya está en tu inventario.`,
        link: { to: "/shop" },
      }
    }
    case "season_ending": {
      const left = Math.max(
        0,
        (num(d.min_matches) ?? 0) - (num(d.matches) ?? 0)
      )
      const position = num(d.position)
      const ends = day(d.ends_at)
      return {
        kind: "news",
        title: `Termina la temporada ${season}`,
        body:
          position !== null
            ? `Vas ${position}.º en el ranking${ends ? `; cierra el ${ends}` : ""}.`
            : left > 0
              ? `Te ${left === 1 ? "falta 1 partida" : `faltan ${left} partidas`} para entrar al ranking${ends ? ` antes del ${ends}` : ""}.`
              : ends
                ? `Cierra el ${ends}.`
                : "Cierra en menos de 24 horas.",
        link: { to: "/ranking" },
      }
    }
    case "team_dissolved":
      return {
        kind: "team",
        title: `Se disolvió ${team}`,
        body: "El equipo ya no existe: puedes crear otro o pedir entrar a uno.",
        link: { to: "/myteam" },
      }
    case "season_started":
      return {
        kind: "news",
        title: `Empezó la temporada ${season}`,
        body: day(d.ends_at) ? `Termina el ${day(d.ends_at)}.` : "",
        link: { to: "/ranking" },
      }

    // (replanteo 189) Un juego habilitado o deshabilitado: a todos, uno de cada tipo por juego y por día.
    case "game_enabled":
      return {
        kind: "news",
        title: `Ya se puede jugar ${gameName(d)}`,
        body: "Elígelo arriba para buscar partida, ver su ranking y su tienda.",
        link: { to: "/play" },
      }
    case "game_disabled":
      return {
        kind: "news",
        title: `Se deshabilitó ${gameName(d)} por ahora`,
        body: "Su matchmaking y su tienda vuelven cuando se habilite. Lo que compraste se conserva.",
      }

    // ---------- administración ----------
    case "admin_steam_request":
      return {
        kind: "admin",
        title: `Pedido para ${d.kind === "remove" ? "desvincular" : "vincular"} un SteamID`,
        body: player,
        link: { to: "/admin/players" },
      }
    // (replanteo 58) El !claim de un SteamID nuevo se suma al instante: el aviso es para revisarlo después.
    case "admin_steam_linked":
      return {
        kind: "admin",
        title: `${player} sumó un SteamID con !claim`,
        body: `${str(d.steam_id)}${str(d.nick) ? ` (${str(d.nick)})` : ""}. Revísalo en Administración › Jugadores.`,
        link: { to: "/admin/players" },
      }
    // (replanteo 187) El recálculo del ELO de todos (en segundo plano) falló tres veces seguidas; se sigue reintentando.
    case "admin_elo_recompute_failed":
      return {
        kind: "admin",
        title: "El recálculo del ELO falló tres veces",
        body: `${eloRecomputeError(str(d.error))}. Se sigue reintentando cada minuto; mientras tanto, el ELO no refleja lo que lo pidió.`,
        link: { to: "/admin/servers", search: { tab: "elo" } },
      }
    case "admin_team_request":
      return {
        kind: "admin",
        title: `${str(obj(d.user).alias, "Un jugador")} pidió crear ${str(d.name)}`,
        body: str(d.tag) ? `Sigla ${str(d.tag)}` : "Equipo nuevo.",
        link: { to: "/admin/teams" },
      }
    case "admin_mix_review":
      return {
        kind: "admin",
        title: `Mix interrumpido en ${map}${inGame(d)}`,
        body: "Falta decidir el ELO.",
        link: matchLink(str(d.match_id)),
      }
    // (replanteo 176) Un aviso por cosa reportada, hasta que se resuelve su último reporte abierto.
    case "admin_player_report":
      return {
        kind: "admin",
        title: `Reportaron a ${str(obj(d.player).alias, "un jugador")}`,
        body: `Motivo: ${REASON_TEXT[str(d.reason) as keyof typeof REASON_TEXT] ?? "otro"}.`,
        link: { to: "/admin/bans", search: { status: "players" } },
      }
    case "admin_comment_report":
    case "admin_tierlist_report": {
      const what =
        n.type === "admin_comment_report"
          ? "un comentario"
          : d.target === "tierlist"
            ? "una tierlist"
            : "un comentario de una tierlist"
      const author = str(obj(d.author).alias)
      return {
        kind: "admin",
        title: `Denunciaron ${what}${author ? ` de ${author}` : ""}`,
        body: `Motivo: ${COMMENT_REPORT_REASON[str(d.reason) as keyof typeof COMMENT_REPORT_REASON] ?? "otro"}.`,
        link: {
          to: "/admin/bans",
          search: {
            status:
              n.type === "admin_comment_report" ? "comments" : "tierlists",
          },
        },
      }
    }
    case "admin_media_report": {
      const owner = str(obj(d.player).alias)
      return {
        kind: "admin",
        title: `Denunciaron ${d.kind === "avatar" ? "el avatar" : d.kind === "background" ? "el fondo" : "la portada"}${owner ? ` de ${owner}` : " de un jugador"}`,
        body: `Motivo: ${MEDIA_REASON[str(d.reason) as keyof typeof MEDIA_REASON] ?? "otro"}.`,
        link: { to: "/admin/bans", search: { status: "images" } },
      }
    }
    case "admin_demo_failed":
      return {
        kind: "admin",
        title: `No se subió la demo del mix en ${map}`,
        body: "Se puede reintentar desde Administración.",
        link: matchLink(str(d.match_id)),
      }
    case "admin_season_delayed":
      return {
        kind: "admin",
        title: "El cierre de la temporada espera",
        body: "Hay un mix en vivo: cierra cuando termine.",
      }
    case "match_no_result":
      return {
        kind: "admin",
        title: `Sigue sin resultado: ${vs}`,
        body: `${where || "Torneo"} · estaba prevista para ${day(m.starts_at) || "hace más de 3 horas"}.`,
        link: matchLink(matchId),
      }
    case "admin_event_review":
      return {
        kind: "admin",
        title: d.resubmitted
          ? `Volvieron a enviar ${d.historic ? "el torneo histórico" : "el torneo"} ${nameOf(d.event)}`
          : `${d.historic ? "Torneo histórico" : "Torneo"} por aprobar: ${nameOf(d.event)}`,
        body: `${actor || "Un organizador"} espera que lo apruebes o lo rechaces.`,
        link: adminEventLink(d.event),
      }
    case "admin_game_review": {
      const games = num(d.games) ?? 1
      return {
        kind: "admin",
        title: `${games === 1 ? "Un mix vinculado" : `${games} mixes vinculados`} por aprobar`,
        body: `${nameOf(d.team1, "Equipo 1")} vs ${nameOf(d.team2, "Equipo 2")}${nameOf(d.event) ? ` (${nameOf(d.event)})` : ""}.`,
        link: adminEventLink(d.event),
      }
    }
  }

  // Un tipo nuevo que esta versión de la web todavía no conoce.
  const [kind, label] = CATEGORY[n.category] ?? ["news", "Novedades"]
  return { kind, title: `Novedad en ${label}`, body: "" }
}
