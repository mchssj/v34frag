import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { cn } from "cn"
import {
  CheckIcon,
  FlagIcon,
  PauseIcon,
  PencilIcon,
  PlayIcon,
  UserPlusIcon,
  XIcon,
} from "lucide-react"
import { useEffect, useState, type ComponentProps, type ReactNode } from "react"
import { toast } from "sonner"

import { errorMessage } from "@/api/errors"
import { PlayerAvatar } from "@/components/brand/PlayerAvatar"
import { StatTile } from "@/components/brand/StatTile"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ConfirmDialog } from "@/components/brand/ConfirmDialog"
import { NumInput } from "@/components/brand/NumInput"
import { InfoTip } from "@/components/brand/InfoTip"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import {
  draftEntriesOptions,
  draftPreviewOptions,
  draftStateOptions,
  useDraftAddSub,
  useDraftCaptainAnswer,
  useDraftCloseSignup,
  useDraftConfigure,
  useDraftControl,
  useDraftExtend,
  useDraftInviteCaptains,
  useDraftPick,
  useDraftPlacement,
  useDraftSignup,
  useRenameDraftTeam,
  useReportTeamName,
  type DraftCategory,
  type DraftPreview,
  type DraftState,
} from "../api/draft"
import type { EventDetail } from "../types"
import { EmptyBox } from "./ui"

// Torneo con draft de capitanes (replanteo 173). En público los bombos se llaman "bombo 1" y "bombo 2";
// "intermedios" y "malos" solo los ve quien gestiona el torneo, en la vista previa.

const PUBLIC_POT: Record<DraftCategory, string> = {
  captain: "Capitanes",
  pot1: "Bombo 1",
  pot2: "Bombo 2",
  free: "Libres",
}
const PRIVATE_POT: Record<DraftCategory, string> = {
  captain: "Capitanes",
  pot1: "Intermedios (bombo 1)",
  pot2: "Malos (bombo 2)",
  free: "Libres",
}

/** Qué es cada categoría de la vista previa (la "i" de cada sección). */
const CATEGORY_INFO: Record<DraftCategory, string> = {
  captain:
    "Los primeros del puntaje (50 % ELO de la temporada, 50 % rating de los últimos mixes), uno por equipo. Arman su equipo eligiendo en serpiente: el de menor puntaje elige primero. Si uno rechaza o no responde a tiempo, sube el siguiente.",
  pot1: "Los que siguen a los capitanes en el puntaje. En las rondas 1 y 2 cada capitán elige uno de este bombo. En público se llama «Bombo 1».",
  pot2: "Los que siguen a los intermedios. En las rondas 3 y 4 cada capitán elige uno de este bombo. En público se llama «Bombo 2».",
  free: "Los anotados que no entran en los bombos. No se eligen en el draft: al final, cada capitán puede tomar de acá sus suplentes, y el organizador puede sumar a uno a un equipo si falta alguien el día del torneo.",
}

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString("es", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  })

/** Segundos que faltan hasta `until`, con la hora del servidor para no depender del reloj del equipo. */
function useCountdown(until: string | null | undefined, d: DraftState) {
  const offset = d.clock_offset
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!until) return
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [until])
  if (!until) return null
  return Math.max(
    0,
    Math.ceil((new Date(until).getTime() - (now + offset)) / 1000)
  )
}

function clock(s: number | null) {
  if (s == null) return "—"
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = s % 60
  if (h >= 24) return `${Math.floor(h / 24)} d ${h % 24} h`
  return h
    ? `${h} h ${String(m).padStart(2, "0")} min`
    : `${m}:${String(ss).padStart(2, "0")}`
}

/** Un botón que pide confirmación antes de una acción que no se deshace. */
function ConfirmButton({
  title,
  description,
  confirmLabel,
  danger,
  ok,
  run,
  children,
  ...button
}: Omit<ComponentProps<typeof Button>, "onClick"> & {
  title: string
  description: ReactNode
  confirmLabel: string
  danger?: boolean
  ok: string
  run: () => Promise<unknown>
}) {
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<unknown>(null)
  return (
    <>
      <Button
        {...button}
        onClick={() => {
          setError(null)
          setOpen(true)
        }}
      >
        {children}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={title}
        description={description}
        confirmLabel={confirmLabel}
        cancelLabel="Volver"
        danger={danger}
        pending={pending}
        error={error}
        onConfirm={async () => {
          if (pending) return
          setPending(true)
          try {
            await run()
            toast.success(ok, { id: ok })
            setOpen(false)
          } catch (e) {
            setError(e)
          } finally {
            setPending(false)
          }
        }}
      />
    </>
  )
}

function useAct() {
  return async (p: Promise<unknown>, ok?: string) => {
    try {
      await p
      // Con id: si un doble clic esperó la misma acción, sale un solo aviso.
      if (ok) toast.success(ok, { id: ok })
    } catch (e) {
      const msg = errorMessage(e)
      toast.error(msg, { id: msg })
    }
  }
}

export function DraftTab({ event }: { event: EventDetail }) {
  const { data: d, error } = useQuery(draftStateOptions(event.id))
  if (error) return <EmptyBox>No se pudo cargar el draft.</EmptyBox>
  if (!d) return <Skeleton className="h-[320px] rounded-hero" />

  return (
    <div className="flex flex-col gap-5">
      {d.me?.captain?.status === "invited" && d.status === "captains" && (
        <CaptainInvite event={event} d={d} />
      )}
      {d.me?.captain?.status === "accepted" &&
        (d.status === "captains" || d.status === "ready") && (
          <Banner tone="primary" title="Aceptaste ser capitán">
            {d.status === "ready"
              ? "Todos los capitanes aceptaron. El draft empieza cuando lo inicie el organizador: te avisamos cuando te toque elegir."
              : "Esperamos a que respondan los demás capitanes. Cuando estén todos, el organizador inicia el draft y te avisamos cuando te toque elegir."}
          </Banner>
        )}
      {d.me?.captain?.status === "declined" &&
        (d.status === "captains" || d.status === "ready") && (
          <Banner tone="muted" title="Rechazaste ser capitán">
            Sigues anotado como jugador: algún capitán te puede elegir en el
            draft.
          </Banner>
        )}
      {d.manager && <ManageLink eventId={event.id} />}
      {d.status === "preparing" && <Preparing event={event} />}
      {(d.status === "signup" || d.status === "short") && (
        <Signup event={event} d={d} />
      )}
      {(d.status === "built" || d.status === "captains") && (
        <Building event={event} d={d} />
      )}
      {["ready", "picking", "paused", "subs", "closed"].includes(d.status) && (
        <Board event={event} d={d} />
      )}
    </div>
  )
}

/**
 * La gestión del draft, en Administración › Torneos: quiénes se invitarían, la vista previa con los cambios de
 * categoría, el cierre, los capitanes, los controles del draft y los suplentes que suma el organizador.
 */
export function DraftAdmin({ event }: { event: EventDetail }) {
  const { data: d, error } = useQuery(draftStateOptions(event.id))
  if (error) return <EmptyBox>No se pudo cargar el draft.</EmptyBox>
  if (!d) return <Skeleton className="h-[320px] rounded-hero" />
  // (replanteo 175) quien está anotado para jugar no gestiona el draft, aunque sea staff.
  if (!d.manager)
    return (
      <Banner tone="muted" title="Estás anotado en este draft">
        Como juegas, no lo gestionas: no ves las categorías ni la vista previa.
        Lo gestionan los admins y los moderadores que no juegan. Si te bajas del
        draft (antes del cierre), vuelves a gestionarlo.
      </Banner>
    )
  const editable =
    d.status !== "picking" &&
    d.status !== "paused" &&
    d.status !== "subs" &&
    d.status !== "closed"
  return (
    <div className="flex flex-col gap-5">
      {d.status === "preparing" && <Invitees event={event} d={d} />}
      {["signup", "short", "built", "captains"].includes(d.status) && (
        <>
          <AdminStatus d={d} />
          <ManagerPreview event={event} d={d} />
        </>
      )}
      {["ready", "picking", "paused", "subs", "closed"].includes(d.status) && (
        <Board event={event} d={d} admin />
      )}
      {editable && (
        // Con otra clave cuando cambia el draft (el cierre, otro gestor): el formulario vuelve a tomar los valores.
        <DraftConfigCard
          key={[
            d.status,
            d.mode,
            d.max_teams,
            d.signup_closes_at,
            d.turn_seconds,
            d.captain_hours,
            d.pot_size,
            d.subs_seconds,
            d.scheduled_at,
          ].join("|")}
          event={event}
          d={d}
        />
      )}
    </div>
  )
}

const toLocal = (iso: string | null | undefined) => {
  if (!iso) return ""
  const t = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}T${pad(t.getHours())}:${pad(t.getMinutes())}`
}

/** Configuración del draft: cada dato se cambia hasta el momento en que deja de tener sentido (lo decide la base). */
function DraftConfigCard({ event, d }: { event: EventDetail; d: DraftState }) {
  const save = useDraftConfigure(event.id)
  const act = useAct()
  const live0 = d.mode === "live"
  const [mode, setMode] = useState(d.mode)
  const [maxTeams, setMaxTeams] = useState(d.max_teams)
  const [closes, setCloses] = useState(toLocal(d.signup_closes_at))
  const [turn, setTurn] = useState(
    live0 ? d.turn_seconds : Math.round(d.turn_seconds / 3600)
  )
  const [capHours, setCapHours] = useState(d.captain_hours)
  const [pot, setPot] = useState(d.pot_size)
  const [subs, setSubs] = useState(
    live0 ? Math.round(d.subs_seconds / 60) : Math.round(d.subs_seconds / 3600)
  )
  const [sched, setSched] = useState(toLocal(d.scheduled_at))
  const live = mode === "live"
  const st = d.status
  const canPot = st === "preparing" || st === "signup" || st === "short"
  // El máximo de equipos, hasta que aceptan todos los capitanes (replanteo 175).
  const canTeams = canPot || st === "built" || st === "captains"
  const canClose = st === "preparing" || st === "signup"
  const canCap = canPot || st === "built"
  const turnS = live ? turn : turn * 3600
  const subsS = live ? subs * 60 : subs * 3600
  const body = {
    ...(mode !== d.mode ? { mode } : {}),
    ...(maxTeams !== d.max_teams ? { max_teams: maxTeams } : {}),
    ...(closes && closes !== toLocal(d.signup_closes_at)
      ? { signup_closes_at: new Date(closes).toISOString() }
      : {}),
    ...(turnS !== d.turn_seconds ? { turn_seconds: turnS } : {}),
    ...(capHours !== d.captain_hours ? { captain_hours: capHours } : {}),
    ...(pot !== d.pot_size ? { pot_size: pot } : {}),
    ...(subsS !== d.subs_seconds ? { subs_seconds: subsS } : {}),
    ...(sched && sched !== toLocal(d.scheduled_at)
      ? { scheduled_at: new Date(sched).toISOString() }
      : !sched && d.scheduled_at
        ? { scheduled_at: null }
        : {}),
  }
  const dirty = Object.keys(body).length > 0
  const field = (
    key: string,
    label: string,
    info: string,
    input: ReactNode
  ) => (
    <div key={key} className="flex flex-col gap-1.5">
      <span className="flex items-center gap-1">
        <Label htmlFor={`dc-${key}`} className="text-[13px]">
          {label}
        </Label>
        <InfoTip label={`Para qué sirve: ${label}`}>{info}</InfoTip>
      </span>
      {input}
    </div>
  )
  return (
    <Card variant="outline" className="flex flex-col gap-4 p-4">
      <h2 className="text-[15px] font-semibold">Configuración del draft</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {field(
          "mode",
          "Modo",
          "En vivo: todos eligen a la vez, con pocos segundos por turno. Por turnos: a cada capitán le llega un aviso y tiene horas para elegir.",
          <Select
            value={mode}
            onValueChange={(m) => {
              setMode(m as typeof mode)
              setTurn(m === "live" ? 80 : 4)
              setSubs(m === "live" ? 5 : 12)
            }}
          >
            <SelectTrigger id="dc-mode" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="live">En vivo</SelectItem>
              <SelectItem value="turns">Por turnos</SelectItem>
            </SelectContent>
          </Select>
        )}
        {field(
          "max",
          "Máximo de equipos",
          "Los equipos salen de anotados ÷ 5, hasta este número; si no es potencia de 2, la llave completa con byes. Se cambia hasta que aceptan todos los capitanes: después del cierre, rearma las categorías e invita (o retira) capitanes.",
          <NumInput
            id="dc-max"
            min={2}
            max={32}
            value={maxTeams}
            disabled={!canTeams}
            onChange={setMaxTeams}
          />
        )}
        {field(
          "closes",
          "Cierre de la inscripción",
          "Hasta cuándo se anotan los jugadores. Después del cierre se alarga con «Alargar».",
          <Input
            id="dc-closes"
            type="datetime-local"
            value={closes}
            disabled={!canClose}
            onChange={(e) => setCloses(e.target.value)}
          />
        )}
        {field(
          "cap",
          "Horas para aceptar ser capitán",
          "Cuánto tiempo tiene cada capitán para aceptar. Se cambia hasta enviar las invitaciones.",
          <NumInput
            id="dc-cap"
            min={1}
            max={72}
            value={capHours}
            disabled={!canCap}
            onChange={setCapHours}
          />
        )}
        {field(
          "turn",
          live ? "Segundos por turno" : "Horas por turno",
          "Cuánto tiempo tiene el capitán para elegir. Si se acaba, se elige uno al azar del bombo.",
          <NumInput
            id="dc-turn"
            min={live ? 20 : 1}
            max={live ? 600 : 48}
            value={turn}
            onChange={setTurn}
          />
        )}
        {field(
          "pot",
          "Por equipo en cada bombo",
          "El tamaño de cada bombo: equipos × este número. Cada capitán elige 2 de cada bombo. Se cambia hasta el cierre.",
          <NumInput
            id="dc-pot"
            min={2}
            max={5}
            value={pot}
            disabled={!canPot}
            onChange={setPot}
          />
        )}
        {field(
          "subs",
          live
            ? "Minutos de la fase de suplentes"
            : "Horas de la fase de suplentes",
          "Cuánto dura la fase de suplentes. El primero que elige a un jugador se lo queda.",
          <NumInput
            id="dc-subs"
            min={1}
            max={live ? 60 : 72}
            value={subs}
            onChange={setSubs}
          />
        )}
        {live &&
          field(
            "sched",
            "Hora del draft",
            "La hora anunciada del draft en vivo, en el futuro. Es informativa: lo empiezas tú con «Empezar el draft». Bórrala para quitarla.",
            <Input
              id="dc-sched"
              type="datetime-local"
              min={toLocal(new Date().toISOString())}
              value={sched}
              onChange={(e) => setSched(e.target.value)}
            />
          )}
      </div>
      <div className="flex justify-end">
        <Button
          size="md"
          disabled={!dirty || save.isPending}
          onClick={() => act(save.mutateAsync(body), "Configuración guardada")}
        >
          Guardar
        </Button>
      </div>
    </Card>
  )
}

const STATUS_TEXT: Record<DraftState["status"], string> = {
  preparing: "Sin abrir",
  signup: "Inscripción abierta",
  short: "Faltan anotados",
  built: "Inscripción cerrada: revisa capitanes y bombos",
  captains: "Esperando a los capitanes",
  ready: "Listo para empezar",
  picking: "Eligiendo",
  paused: "En pausa",
  subs: "Fase de suplentes",
  closed: "Cerrado",
}

function AdminStatus({ d }: { d: DraftState }) {
  const left = useCountdown(
    d.status === "signup" ? d.signup_closes_at : null,
    d
  )
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
      <StatTile
        label="Estado"
        value={STATUS_TEXT[d.status]}
        valueClassName="text-base"
      />
      <StatTile label="Anotados" value={d.signed_up} />
      <StatTile
        label={d.teams ? "Equipos" : "Equipos si cerrara ahora"}
        value={d.teams ?? (d.teams_if_closed_now || "—")}
      />
      <StatTile
        label={d.status === "signup" ? "Cierra en" : "Cerró"}
        value={
          d.status === "signup"
            ? clock(left)
            : d.status === "short"
              ? "Sin cupo"
              : fmtDate(d.snapshot_at ?? d.signup_closes_at)
        }
        valueClassName="text-base"
      />
    </div>
  )
}

// ---------- antes de abrir ----------

/** Quien gestiona el torneo lo hace desde Administración; acá ve lo mismo que un jugador. */
function ManageLink({ eventId }: { eventId: string }) {
  return (
    <p className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed px-4 py-2.5 text-sm text-muted-foreground">
      Ves el draft como un jugador. Cerrar la inscripción, mover jugadores de
      categoría, los capitanes y los controles del draft están en{" "}
      <Link
        to="/admin/events/$id"
        params={{ id: eventId }}
        search={{ tab: "draft" }}
        className="font-medium text-primary underline-offset-2 hover:underline"
      >
        Administración › Torneos
      </Link>
    </p>
  )
}

/** Sin abrir (testing o pendiente de aprobación). */
function Preparing({ event }: { event: EventDetail }) {
  return (
    <Banner
      tone="muted"
      title={
        event.testing
          ? "En fase de testing"
          : "La inscripción todavía no se abre"
      }
    >
      {event.testing
        ? "Mientras esté en testing no se invita a nadie."
        : "Se abre cuando el torneo esté aprobado. Ahí les llega la invitación a los jugadores del ranking."}
    </Banner>
  )
}

/** Sin abrir: a quiénes se invitaría (Administración). */
function Invitees({ event, d }: { event: EventDetail; d: DraftState }) {
  const list = d.invitees ?? []
  return (
    <>
      <Banner
        tone="muted"
        title={
          event.testing
            ? "En fase de testing"
            : "La inscripción todavía no se abre"
        }
      >
        {event.testing
          ? "Mientras esté en testing no se invita a nadie. Al sacarlo de testing (Configuración), se abre la inscripción y les llega la invitación a los jugadores del ranking."
          : "Se abre cuando el torneo esté aprobado. Ahí les llega la invitación a los jugadores del ranking."}
      </Banner>
      <Card variant="outline" className="p-4">
        <h2 className="mb-1 text-[15px] font-semibold">
          Se invitaría a {list.length}{" "}
          <span className="font-normal text-muted-foreground">
            · los del ranking de la temporada, por puesto
          </span>
        </h2>
        <p className="mb-3 text-xs text-muted-foreground">
          El número es su puesto en el ranking: los puestos que faltan son
          cuentas que no se invitan (sin cuenta vinculada o con un baneo). La
          lista cambia hasta que se abre la inscripción: después, quien entra al
          ranking antes del cierre también recibe la invitación.
        </p>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((p) => (
            <li
              key={p.player_id}
              className="flex items-center gap-2 rounded-lg border bg-muted/30 px-2.5 py-2 text-sm"
            >
              <span className="w-6 shrink-0 text-right text-xs text-muted-foreground">
                {p.rank ?? "—"}
              </span>
              <PlayerAvatar
                alias={p.nick}
                photo={p.photo_url}
                playerId={p.player_id}
                size="row"
              />
              <span className="truncate font-medium">{p.nick}</span>
              <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                ELO {p.elo} · {p.matches} mixes
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}

// ---------- inscripción ----------

/** Tope de equipos del draft: el máximo (en eliminación, la llave completa con byes; replanteo 175). */
const draftTop = (max: number) => Math.max(2, Math.min(max, 32))

function Signup({ event, d }: { event: EventDetail; d: DraftState }) {
  const left = useCountdown(d.signup_closes_at, d)
  const signup = useDraftSignup(event.id)
  const act = useAct()
  const me = d.me
  const max = d.max_teams
  // Cada 5 anotados más sale otro equipo, hasta el máximo.
  const top = draftTop(max)
  const now = d.teams_if_closed_now || 0
  const next = now >= top ? null : Math.max(2, now + 1)
  const needed = next ? Math.max(0, next * 5 - d.signed_up) : 0

  return (
    <>
      {d.status === "short" ? (
        <Banner tone="warn" title="La inscripción cerró sin cupo">
          Se anotaron {d.signed_up}: hacen falta al menos 10 para armar dos
          equipos. El organizador puede alargar el plazo o cancelar el torneo.
        </Banner>
      ) : me?.banned ? (
        // (replanteo 175) El baneo no toca la inscripción, pero al cierre deja afuera.
        <Banner
          tone="warn"
          title="Tienes un baneo vigente"
          action={
            me.entry === "accepted" ? (
              <Button
                variant="outline"
                size="md"
                disabled={signup.isPending}
                onClick={() =>
                  act(signup.mutateAsync(false), "Listo: no juegas")
                }
              >
                Me bajo
              </Button>
            ) : undefined
          }
        >
          {me.entry === "accepted"
            ? `Sigues anotado, pero si el baneo sigue al cierre (${fmtDate(d.signup_closes_at)}) quedas fuera del draft.`
            : "Mientras dure el baneo no te puedes anotar. Si termina antes del cierre, vuelve a esta página."}
        </Banner>
      ) : me?.eligible ? (
        <Banner
          tone="primary"
          title={
            me.entry === "accepted"
              ? "Estás anotado"
              : me.entry === "declined"
                ? "Dijiste que no juegas"
                : `¿Juegas ${event.name}?`
          }
          action={
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="md"
                disabled={signup.isPending || me.entry === "declined"}
                onClick={() =>
                  act(signup.mutateAsync(false), "Listo: no juegas")
                }
              >
                {me.entry === "accepted" ? "Me bajo" : "No juego"}
              </Button>
              {me.entry !== "accepted" && (
                <Button
                  size="md"
                  disabled={signup.isPending}
                  onClick={() => act(signup.mutateAsync(true), "Anotado")}
                >
                  Juego
                </Button>
              )}
            </div>
          }
        >
          {me.entry === "accepted"
            ? `La inscripción cierra el ${fmtDate(d.signup_closes_at)} (quedan ${clock(left)}). Hasta entonces te puedes bajar cuando quieras; después del cierre, estar anotado es un compromiso de jugar.`
            : me.entry === "declined"
              ? `Si cambias de idea, puedes anotarte hasta el ${fmtDate(d.signup_closes_at)} (quedan ${clock(left)}).`
              : `Estás en el ranking de la temporada. Anótate antes del ${fmtDate(d.signup_closes_at)} (quedan ${clock(left)}). Hasta entonces te puedes bajar cuando quieras; después del cierre, anotarte es un compromiso de jugar.`}
        </Banner>
      ) : me ? (
        <Banner tone="muted" title="Para jugar tienes que estar en el ranking">
          Juegan los del ranking de la temporada
          {me.min_matches ? ` (${me.min_matches} mixes)` : ""}. Llevas{" "}
          {me.matches}
          {me.min_matches && me.matches < me.min_matches
            ? `: te faltan ${me.min_matches - me.matches}. Si llegas antes del cierre, te llega la invitación.`
            : "."}
        </Banner>
      ) : (
        <Banner tone="muted" title="Inscripción abierta">
          Juegan los del ranking de la temporada. Inicia sesión para ver si
          estás invitado.
        </Banner>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatTile label="Anotados" value={d.signed_up} />
        <StatTile
          label="Equipos si cerrara ahora"
          value={d.teams_if_closed_now || "—"}
        />
        <StatTile
          label={next ? `Para llegar a ${next} equipos` : "Cupo"}
          value={next ? `faltan ${needed}` : `completo (${top} equipos)`}
        />
      </div>
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <EntriesCard eventId={event.id} />
        <HowItWorks d={d} />
      </div>
    </>
  )
}

function EntriesCard({ eventId }: { eventId: string }) {
  const { data } = useQuery(draftEntriesOptions(eventId))
  return (
    <Card variant="outline" className="p-4">
      <h2 className="mb-3 text-[15px] font-semibold">
        Anotados{" "}
        <span className="font-normal text-muted-foreground">
          · por orden de inscripción
        </span>
      </h2>
      {!data ? (
        <Skeleton className="h-24" />
      ) : data.items.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Todavía no se anotó nadie.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {data.items.map((e) => (
            <li
              key={e.player_id}
              className="flex items-center gap-2 rounded-lg border bg-muted/30 px-2.5 py-2 text-sm"
            >
              <PlayerAvatar
                alias={e.nick}
                photo={e.photo_url}
                playerId={e.player_id}
                size="row"
              />
              <span className="truncate font-medium">{e.nick}</span>
            </li>
          ))}
        </ul>
      )}
      {data && data.total > data.items.length && (
        <p className="mt-2 text-xs text-muted-foreground">
          y {data.total - data.items.length} más
        </p>
      )}
    </Card>
  )
}

function HowItWorks({ d }: { d: DraftState }) {
  return (
    <Card variant="outline" className="p-4">
      <h2 className="mb-2 text-[15px] font-semibold">
        Cómo se arman los equipos
      </h2>
      <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
        <li>
          Al cierre, los equipos salen de anotados ÷ 5, hasta{" "}
          {draftTop(d.max_teams)}. Los que no entran en un equipo quedan libres
          y pueden ser suplentes.
        </li>
        <li>Los mejores del puntaje (ELO + rating) son capitanes.</li>
        <li>Los demás van al bombo 1 o al bombo 2 según su puntaje.</li>
        <li>
          {d.mode === "live"
            ? "En vivo, cada capitán elige 2 de cada bombo, en serpiente y empezando por el más débil."
            : "Por turnos, cada capitán elige 2 de cada bombo, en serpiente y empezando por el más débil."}{" "}
          Te llega un aviso si te eligen.
        </li>
        {d.subs_max > 0 && (
          <li>
            Después, cada capitán elige{" "}
            {d.subs_max === 1 ? "un suplente" : `hasta ${d.subs_max} suplentes`}{" "}
            entre los libres: el primero que elige a alguien se lo queda.
          </li>
        )}
      </ol>
    </Card>
  )
}

// ---------- capitanes ----------

function CaptainInvite({ event, d }: { event: EventDetail; d: DraftState }) {
  const answer = useDraftCaptainAnswer(event.id)
  const act = useAct()
  const left = useCountdown(d.me?.captain?.expires_at, d)
  // (replanteo 175) Con un baneo vigente la base no lo deja aceptar: no se le ofrece.
  const banned = !!d.me?.banned
  return (
    <Banner
      tone={banned ? "warn" : "primary"}
      title={
        banned ? "Te eligieron capitán, pero tienes un baneo" : "Eres capitán"
      }
      action={
        <div className="flex gap-2">
          <ConfirmButton
            variant="outline"
            size="md"
            disabled={answer.isPending}
            title="¿Rechazar ser capitán?"
            description="Sube el siguiente del puntaje y no se puede deshacer: sigues anotado como jugador."
            confirmLabel="Rechazar"
            danger
            ok="Rechazaste ser capitán"
            run={() => answer.mutateAsync(false)}
          >
            Rechazar
          </ConfirmButton>
          {!banned && (
            <Button
              size="md"
              disabled={answer.isPending}
              onClick={() =>
                act(answer.mutateAsync(true), "Aceptaste ser capitán")
              }
            >
              Aceptar
            </Button>
          )}
        </div>
      }
    >
      {banned ? (
        <>
          Con un baneo vigente no puedes aceptar ser capitán. Si sigue cuando
          vence el plazo ({clock(left)}), sube el siguiente del puntaje.
        </>
      ) : (
        <>
          Estás entre los {d.teams} mejores del puntaje de los {d.signed_up}{" "}
          anotados. Si aceptas, armas tu equipo en el draft. Si rechazas, sigues
          anotado como jugador. Quedan {clock(left)}.
        </>
      )}
    </Banner>
  )
}

function Building({ event, d }: { event: EventDetail; d: DraftState }) {
  return (
    <Banner
      tone="muted"
      title={
        d.status === "built"
          ? "Inscripción cerrada"
          : "Esperando a los capitanes"
      }
    >
      Se anotaron {d.signed_up}: salen {d.teams} equipos.{" "}
      {d.status === "built"
        ? "El organizador está revisando los capitanes y los bombos."
        : `Los capitanes tienen ${d.captain_hours} h para aceptar. Si alguno rechaza, sube el siguiente del puntaje.`}{" "}
      {event.name} se arma cuando acepten todos.
    </Banner>
  )
}

// ---------- vista previa del organizador ----------

function ManagerPreview({ event, d }: { event: EventDetail; d: DraftState }) {
  const { data: p } = useQuery(draftPreviewOptions(event.id, d.manager))
  const close = useDraftCloseSignup(event.id)
  const extend = useDraftExtend(event.id)
  const invite = useDraftInviteCaptains(event.id)
  const act = useAct()
  const [until, setUntil] = useState("")

  if (!p) return <Skeleton className="h-[240px]" />
  const by = (c: DraftCategory) => p.players.filter((x) => x.category === c)
  const editable = !p.live

  return (
    <Card variant="outline" className="flex flex-col gap-4 p-4">
      <div className="flex flex-wrap items-end gap-3">
        {/* Con un ancho mínimo, los botones bajan de renglón en vez de aplastar el texto (QA 2026-12-06). */}
        <div className="min-w-[min(100%,18rem)] flex-1">
          <h2 className="text-[17px] font-semibold">
            Vista previa{" "}
            <Badge variant="outline" className="ml-1 align-middle">
              solo quien gestiona
            </Badge>
          </h2>
          <p className="text-sm text-muted-foreground">
            {d.status === "short"
              ? `Cerró con ${p.signed_up} anotados: hacen falta al menos 10 para armar dos equipos. Alarga el cierre o cancela el torneo.`
              : p.live
                ? `Con los ${p.signed_up} anotados de ahora ${p.teams ? `salen ${p.teams} equipos` : "no sale ningún equipo (hacen falta 10)"}. Se actualiza con cada anotado y queda fija al cierre. Para mover a alguien de categoría, cierra la inscripción (Cerrar ahora): desde ahí se puede hasta que aceptan todos los capitanes.`
                : `Foto del cierre: ${p.signed_up} anotados, ${p.teams} equipos, hasta ${p.pot_each} por equipo en cada bombo. Puedes mover a cualquiera de categoría: queda fijo y el resto se reacomoda por puntaje.`}
          </p>
        </div>
        {(d.status === "signup" || d.status === "short") && (
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex flex-col gap-1">
              <Label htmlFor="draft-until" className="text-xs">
                Nuevo cierre
              </Label>
              <Input
                id="draft-until"
                type="datetime-local"
                value={until}
                onChange={(e) => setUntil(e.target.value)}
                className="h-9 w-[210px]"
              />
            </div>
            <Button
              variant="outline"
              size="lg"
              disabled={!until || extend.isPending}
              onClick={() =>
                act(
                  extend.mutateAsync(new Date(until).toISOString()),
                  "Inscripción alargada"
                )
              }
            >
              Alargar
            </Button>
            {d.status === "signup" && (
              <ConfirmButton
                size="lg"
                disabled={close.isPending}
                title="¿Cerrar la inscripción ahora?"
                description={`Con los ${d.signed_up} anotados se arman los equipos y nadie más se anota. No se vuelve a abrir.`}
                confirmLabel="Cerrar ahora"
                ok="Inscripción cerrada"
                run={() => close.mutateAsync(undefined)}
              >
                Cerrar ahora
              </ConfirmButton>
            )}
          </div>
        )}
        {d.status === "built" && (
          <ConfirmButton
            size="md"
            disabled={invite.isPending}
            title="¿Enviar las invitaciones a los capitanes?"
            description="A cada capitán le llega el aviso. Desde ahí, las categorías solo se mueven hasta que aceptan todos."
            confirmLabel="Enviar"
            ok="Avisos de capitán enviados"
            run={() => invite.mutateAsync(undefined)}
          >
            Enviar invitaciones a los capitanes
          </ConfirmButton>
        )}
      </div>

      <PreviewTable
        title="Capitanes"
        info={CATEGORY_INFO.captain}
        note="Eligen en este orden: el de menor puntaje primero."
        rows={by("captain").toSorted((a, b) => a.score - b.score)}
        eventId={event.id}
        editable={editable}
        captains
      />
      <div className="grid gap-4 xl:grid-cols-3">
        {(["pot1", "pot2", "free"] as const).map((c) => (
          <PreviewTable
            key={c}
            title={PRIVATE_POT[c]}
            info={CATEGORY_INFO[c]}
            rows={by(c)}
            eventId={event.id}
            editable={editable}
            compact
          />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        En público los bombos se llaman "bombo 1" y "bombo 2". "Intermedios" y
        "malos" solo los ve quien gestiona el torneo (los admins y los
        moderadores que no juegan).
      </p>
      {!!p.log?.length && (
        <details className="text-sm">
          <summary className="cursor-pointer text-muted-foreground">
            Cambios a mano ({p.log.length})
          </summary>
          <ul className="mt-2 space-y-1">
            {p.log.map((l, i) => (
              <li key={i} className="text-muted-foreground">
                {fmtDate(l.at)} · {l.by ?? "—"}{" "}
                {l.to && l.from === l.to ? (
                  <>
                    fijó a <b className="text-foreground">{l.nick}</b> en{" "}
                    {PRIVATE_POT[l.to]}
                  </>
                ) : (
                  <>
                    movió a <b className="text-foreground">{l.nick}</b> de{" "}
                    {l.from ? PRIVATE_POT[l.from] : "—"} a{" "}
                    {l.to ? PRIVATE_POT[l.to] : "la del puntaje"}
                  </>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  )
}

type PreviewRow = DraftPreview["players"][number]

function PreviewTable({
  title,
  info,
  note,
  rows,
  eventId,
  editable,
  captains,
  compact,
}: {
  title: string
  info?: string
  note?: string
  rows: PreviewRow[]
  eventId: string
  editable: boolean
  captains?: boolean
  compact?: boolean
}) {
  return (
    <section className="min-w-0 rounded-xl border p-3">
      <h3 className="flex items-center gap-1 text-sm font-semibold">
        {title}
        <span className="font-normal text-muted-foreground">
          · {rows.length}
        </span>
        {info && <InfoTip label={`Qué es: ${title}`}>{info}</InfoTip>}
      </h3>
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
      {/* En el celular la tabla se desplaza, con sombra al borde (antes "Mover" y "Mixes" quedaban cortados). */}
      <div className="mt-2 overflow-x-auto scroll-hint">
        <table className="w-full min-w-[420px] text-sm">
          <thead>
            <tr className="text-left text-xs text-muted-foreground">
              <th className="py-1 pr-2 font-normal">#</th>
              <th className="py-1 pr-2 font-normal">Jugador</th>
              <th className="py-1 pr-2 font-normal">Punt.</th>
              {!compact && <th className="py-1 pr-2 font-normal">ELO</th>}
              <th className="py-1 pr-2 font-normal">Rating</th>
              {!compact && <th className="py-1 pr-2 font-normal">Mixes</th>}
              {editable && <th className="py-1" />}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.player_id} className="border-t">
                <td className="py-1.5 pr-2 text-muted-foreground">{r.place}</td>
                <td className="py-1.5 pr-2">
                  <span className="font-medium">{r.nick}</span>
                  {r.manual && (
                    <span className="block text-[11px] text-primary">
                      A mano
                    </span>
                  )}
                  {r.banned && (
                    <span className="block text-[11px] text-destructive">
                      Baneado: no acepta ser capitán ni se elige
                    </span>
                  )}
                  {captains &&
                    r.captain_status &&
                    r.captain_status !== "accepted" && (
                      <span className="block text-[11px] text-muted-foreground">
                        {r.captain_status === "invited"
                          ? "Sin responder"
                          : r.captain_status === "declined"
                            ? "Rechazó"
                            : "No respondió"}
                      </span>
                    )}
                  {captains && r.captain_status === "accepted" && (
                    <span className="block text-[11px] text-emerald-600 dark:text-emerald-400">
                      Aceptó
                    </span>
                  )}
                </td>
                <td className="py-1.5 pr-2">{r.score}</td>
                {!compact && (
                  <td className="py-1.5 pr-2 text-muted-foreground">{r.elo}</td>
                )}
                <td className="py-1.5 pr-2 text-muted-foreground">
                  {r.rating ?? "—"}
                </td>
                {!compact && (
                  <td className="py-1.5 pr-2 text-muted-foreground">
                    {r.mixes}
                  </td>
                )}
                {editable && (
                  <td className="py-1.5 text-right">
                    <MoveMenu eventId={eventId} row={r} />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function MoveMenu({ eventId, row }: { eventId: string; row: PreviewRow }) {
  const place = useDraftPlacement(eventId)
  const act = useAct()
  const move = (category: DraftCategory | null) =>
    act(
      place.mutateAsync({ playerId: row.player_id, category }),
      category
        ? `${row.nick} a ${PRIVATE_POT[category].toLowerCase()}`
        : `${row.nick} vuelve a la del puntaje`
    )
  if (row.captain_status === "accepted") return null
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="xs"
          disabled={place.isPending}
          aria-label={`Mover a ${row.nick}`}
        >
          Mover
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Mover a {row.nick}</DropdownMenuLabel>
        {(["captain", "pot1", "pot2", "free"] as const)
          .filter((c) => c !== row.category)
          .map((c) => (
            <DropdownMenuItem key={c} onSelect={() => move(c)}>
              {PRIVATE_POT[c]}
            </DropdownMenuItem>
          ))}
        {row.manual && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => move(null)}>
              Volver al del puntaje
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// ---------- el draft ----------

type Captain = NonNullable<DraftState["captains"]>[number]
type PoolRow = NonNullable<DraftState["pool"]>[number]

function Board({
  event,
  d,
  admin = false,
}: {
  event: EventDetail
  d: DraftState
  /** En Administración: los controles del organizador. */
  admin?: boolean
}) {
  const pick = useDraftPick(event.id)
  const control = useDraftControl(event.id)
  const act = useAct()
  const caps = (d.captains ?? []).filter((c) => c.status === "accepted")
  const pool = d.pool ?? []
  const myCap = d.me?.captain?.status === "accepted" ? d.me.captain : null
  const isMyTurn =
    d.status === "picking" &&
    !!d.current &&
    d.current.player_id === d.me?.player_id
  const turnLeft = useCountdown(
    d.status === "picking" ? d.turn_ends_at : null,
    d
  )
  const subsLeft = useCountdown(d.status === "subs" ? d.subs_ends_at : null, d)
  const mySubs = myCap
    ? pool.filter((p) => p.team_id === myCap.team_id && p.sub).length
    : 0
  const canSub = d.status === "subs" && !!myCap && mySubs < d.subs_max

  const free = pool.filter((p) => p.pot !== "captain" && !p.team_id)

  return (
    <>
      <TurnBanner
        d={d}
        isMyTurn={isMyTurn}
        turnLeft={turnLeft}
        subsLeft={subsLeft}
        canSub={canSub}
        cancelled={event.status === "cancelled"}
      />
      {admin && d.status !== "closed" && (
        <div className="flex flex-wrap gap-2">
          {d.status === "ready" && (
            <Button
              size="md"
              disabled={control.isPending}
              onClick={() =>
                act(control.mutateAsync("start"), "El draft empezó")
              }
            >
              <PlayIcon aria-hidden /> Empezar el draft
            </Button>
          )}
          {d.status === "picking" && (
            <Button
              variant="outline"
              size="md"
              disabled={control.isPending}
              onClick={() => act(control.mutateAsync("pause"))}
            >
              <PauseIcon aria-hidden /> Pausar
            </Button>
          )}
          {d.status === "paused" && (
            <Button
              size="md"
              disabled={control.isPending}
              onClick={() => act(control.mutateAsync("resume"))}
            >
              <PlayIcon aria-hidden /> Reanudar
            </Button>
          )}
          {d.status === "subs" && (
            <ConfirmButton
              variant="outline"
              size="md"
              disabled={control.isPending}
              title="¿Cerrar la fase de suplentes?"
              description="Nadie más elige suplentes y los equipos quedan inscritos en el torneo. No se puede deshacer."
              confirmLabel="Cerrar"
              ok="Draft cerrado: equipos inscritos"
              run={() => control.mutateAsync("close")}
            >
              <FlagIcon aria-hidden /> Cerrar la fase de suplentes
            </ConfirmButton>
          )}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {caps
          .toSorted((a, b) => (a.pick_order ?? 0) - (b.pick_order ?? 0))
          .map((c) => (
            <TeamColumn
              key={c.player_id}
              event={event}
              d={d}
              cap={c}
              members={pool.filter((p) => p.team_id === c.team?.id)}
              current={
                d.current?.player_id === c.player_id &&
                (d.status === "picking" || d.status === "paused")
              }
              mine={c.player_id === d.me?.player_id}
              freeList={free}
              admin={admin}
            />
          ))}
      </div>

      {d.status !== "closed" && d.status !== "subs" && (
        <div className="grid gap-4 lg:grid-cols-2">
          {(["pot1", "pot2"] as const).map((pot) => (
            <PotList
              key={pot}
              title={PUBLIC_POT[pot]}
              active={
                d.pot === pot &&
                (d.status === "picking" || d.status === "paused")
              }
              rows={pool.filter((p) => p.pot === pot)}
              teamName={(id) => caps.find((c) => c.team?.id === id)?.team?.name}
              canPick={isMyTurn && d.pot === pot}
              busy={pick.isPending}
              onPick={(p) =>
                act(
                  pick.mutateAsync({ playerId: p.player_id, sub: false }),
                  `Elegiste a ${p.nick}`
                )
              }
            />
          ))}
        </div>
      )}
      {(d.status === "subs" ||
        d.status === "closed" ||
        d.status === "ready") && (
        <PotList
          title={
            d.status === "ready" ? "Libres (pueden ser suplentes)" : "Libres"
          }
          active={d.status === "subs"}
          rows={
            d.status === "ready" ? pool.filter((p) => p.pot === "free") : free
          }
          teamName={() => undefined}
          canPick={canSub}
          busy={pick.isPending}
          onPick={(p) =>
            act(
              pick.mutateAsync({ playerId: p.player_id, sub: true }),
              `${p.nick} es tu suplente`
            )
          }
        />
      )}
      {d.picks.length > 0 && <History d={d} caps={caps} />}
    </>
  )
}

function TurnBanner({
  d,
  isMyTurn,
  turnLeft,
  subsLeft,
  canSub,
  cancelled,
}: {
  d: DraftState
  isMyTurn: boolean
  turnLeft: number | null
  subsLeft: number | null
  canSub: boolean
  /** El torneo se canceló: el draft se cerró sin inscribir a nadie. */
  cancelled: boolean
}) {
  if (d.status === "ready")
    return (
      <Banner tone="muted" title="Todo listo">
        Los {d.teams} capitanes aceptaron.{" "}
        {d.scheduled_at
          ? `El draft es el ${fmtDate(d.scheduled_at)}`
          : "El organizador inicia el draft"}
        {d.mode === "live"
          ? `, en vivo, con ${d.turn_seconds} s por turno.`
          : ", por turnos: a cada capitán le avisa cuando le toca."}
      </Banner>
    )
  if (d.status === "paused")
    return (
      <Banner tone="warn" title="Draft en pausa">
        El organizador lo reanuda. El turno sigue con lo que le quedaba.
      </Banner>
    )
  if (d.status === "picking")
    return (
      <Banner
        tone={isMyTurn ? "primary" : "muted"}
        title={
          isMyTurn
            ? `Te toca elegir del ${PUBLIC_POT[d.pot ?? "pot1"].toLowerCase()}`
            : `Elige ${d.current?.nick ?? "…"}`
        }
        action={
          <span className="font-mono text-[34px] font-bold tabular-nums">
            {clock(turnLeft)}
          </span>
        }
      >
        Turno {d.turn} de {d.total_turns} · ronda {d.round} ·{" "}
        {PUBLIC_POT[d.pot ?? "pot1"]}. Si el reloj llega a cero, se elige uno al
        azar del bombo.
      </Banner>
    )
  if (d.status === "subs")
    return (
      <Banner
        tone={canSub ? "primary" : "muted"}
        title={
          canSub
            ? `Fase de suplentes: elige ${d.subs_max === 1 ? "1" : `hasta ${d.subs_max}`}`
            : "Fase de suplentes"
        }
        action={
          <span className="font-mono text-[34px] font-bold tabular-nums">
            {clock(subsLeft)}
          </span>
        }
      >
        Sin turnos: el primero que elige a un jugador se lo queda. El equipo que
        no elige antes de que termine juega sin suplente.
      </Banner>
    )
  return (
    <Banner tone="muted" title="Draft cerrado">
      {cancelled
        ? "El torneo se canceló: el draft terminó sin inscribir equipos."
        : "Los equipos quedaron inscritos y el torneo sigue como cualquier otro."}
    </Banner>
  )
}

function TeamColumn({
  event,
  d,
  cap,
  members,
  current,
  mine,
  freeList,
  admin,
}: {
  event: EventDetail
  d: DraftState
  cap: Captain
  members: PoolRow[]
  current: boolean
  mine: boolean
  freeList: PoolRow[]
  admin: boolean
}) {
  const [dialog, setDialog] = useState<"rename" | "report" | "sub" | null>(null)
  const team = cap.team
  const picks = members.filter((m) => !m.sub)
  const subs = members.filter((m) => m.sub)
  const slots = Math.max(0, 4 - picks.length)
  // Nadie reporta el nombre del equipo en el que juega (la base lo rechaza).
  const own = mine || members.some((m) => m.player_id === d.me?.player_id)
  return (
    <Card
      variant="outline"
      className={cn(
        "flex flex-col gap-2 p-3",
        current && "ring-2 ring-primary"
      )}
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold">
            {team?.name ?? `Equipo ${cap.nick}`}
          </div>
          <div className="text-xs text-muted-foreground">
            Capitán {cap.nick}
            {mine && " · tu equipo"}
            {current && " · eligiendo"}
          </div>
        </div>
        {team && mine && event.status === "registration" && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Cambiar el nombre"
            onClick={() => setDialog("rename")}
          >
            <PencilIcon aria-hidden />
          </Button>
        )}
        {team && !own && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Reportar el nombre ${team.name}`}
            onClick={() => setDialog("report")}
          >
            <FlagIcon aria-hidden />
          </Button>
        )}
      </div>
      <Member
        nick={cap.nick}
        role="Capitán"
        photo={cap.photo_url}
        id={cap.player_id}
      />
      {picks.map((m) => (
        <Member
          key={m.player_id}
          nick={m.nick}
          role={PUBLIC_POT[m.pot]}
          photo={m.photo_url}
          id={m.player_id}
        />
      ))}
      {Array.from({ length: slots }, (_, i) => (
        <div
          key={i}
          className="rounded-lg border border-dashed px-2.5 py-2 text-xs text-muted-foreground"
        >
          Por elegir
        </div>
      ))}
      {d.subs_max > 0 &&
        (subs.length ? (
          subs.map((m) => (
            <Member
              key={m.player_id}
              nick={m.nick}
              role="Suplente"
              photo={m.photo_url}
              id={m.player_id}
            />
          ))
        ) : (
          <div className="rounded-lg border border-dashed px-2.5 py-2 text-xs text-muted-foreground">
            Suplente: sin elegir
          </div>
        ))}
      {admin &&
        d.status === "closed" &&
        subs.length < d.subs_max &&
        event.status === "registration" &&
        team && (
          <Button variant="outline" size="sm" onClick={() => setDialog("sub")}>
            <UserPlusIcon aria-hidden /> Sumar un libre
          </Button>
        )}
      {dialog === "rename" && team && (
        <RenameDialog
          eventId={event.id}
          team={team}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "report" && team && (
        <ReportNameDialog team={team} onClose={() => setDialog(null)} />
      )}
      {dialog === "sub" && team && (
        <AddSubDialog
          eventId={event.id}
          team={team}
          free={freeList}
          onClose={() => setDialog(null)}
        />
      )}
    </Card>
  )
}

function Member({
  nick,
  role,
  photo,
  id,
}: {
  nick: string
  role: string
  photo: string | null
  id: string
}) {
  return (
    <div className="flex items-center gap-2 rounded-lg bg-muted/40 px-2.5 py-1.5 text-sm">
      <PlayerAvatar alias={nick} photo={photo} playerId={id} size="row" />
      <span className="truncate font-medium">{nick}</span>
      <span className="ml-auto shrink-0 text-xs text-muted-foreground">
        {role}
      </span>
    </div>
  )
}

function PotList({
  title,
  active,
  rows,
  teamName,
  canPick,
  busy,
  onPick,
}: {
  title: string
  active: boolean
  rows: PoolRow[]
  teamName: (teamId: string) => string | undefined
  canPick: boolean
  busy: boolean
  onPick: (p: PoolRow) => void
}) {
  return (
    <Card
      variant="outline"
      className={cn("p-4", active && "border-primary/60")}
    >
      <h2 className="mb-3 text-[15px] font-semibold">
        {title}{" "}
        <span className="font-normal text-muted-foreground">
          · {rows.filter((r) => !r.team_id).length} sin elegir
        </span>
      </h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No queda nadie.</p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {rows.map((p) => {
            const taken = p.team_id
              ? (teamName(p.team_id) ?? "otro equipo")
              : null
            return (
              <li
                key={p.player_id}
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm",
                  (taken || p.banned) && "opacity-50"
                )}
              >
                <PlayerAvatar
                  alias={p.nick}
                  photo={p.photo_url}
                  playerId={p.player_id}
                  size="row"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{p.nick}</div>
                  <div className="truncate text-xs text-muted-foreground">
                    Puntaje {p.score} · ELO {p.elo}
                    {p.rating != null && ` · rating ${p.rating}`}
                  </div>
                  {/* El equipo debajo, no al costado: al costado partía los números en 4 a 6 renglones. */}
                  {taken && (
                    <div className="truncate text-xs text-muted-foreground">
                      En {taken}
                    </div>
                  )}
                  {/* (replanteo 175) Un baneado no se elige: la base lo rechaza y el turno vencido lo saltea. */}
                  {!taken && p.banned && (
                    <div className="truncate text-xs text-destructive">
                      Baneado: no se elige
                    </div>
                  )}
                </div>
                {taken || p.banned
                  ? null
                  : canPick && (
                      <Button
                        size="sm"
                        className="ml-auto"
                        disabled={busy}
                        onClick={() => onPick(p)}
                      >
                        Elegir
                      </Button>
                    )}
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}

function History({ d, caps }: { d: DraftState; caps: Captain[] }) {
  const name = (teamId: string | null) =>
    caps.find((c) => c.team?.id === teamId)?.team?.name ?? "—"
  return (
    <Card variant="outline" className="p-4">
      <h2 className="mb-2 text-[15px] font-semibold">Historial</h2>
      <ol className="space-y-1 text-sm">
        {d.picks.toReversed().map((p) => (
          <li key={`${p.player_id}`} className="text-muted-foreground">
            {p.sub ? "Suplente" : `Turno ${p.turn}`} ·{" "}
            {p.added_by_organizer ? (
              <>
                La organización sumó a{" "}
                <b className="text-foreground">{p.nick}</b> a{" "}
                <b className="text-foreground">{name(p.team_id)}</b>
              </>
            ) : (
              <>
                <b className="text-foreground">{name(p.team_id)}</b> eligió a{" "}
                <b className="text-foreground">{p.nick}</b>
                {p.auto && " (al azar, por el reloj)"}
              </>
            )}
          </li>
        ))}
      </ol>
    </Card>
  )
}

// ---------- diálogos ----------

type TeamMini = NonNullable<Captain["team"]>

function RenameDialog({
  eventId,
  team,
  onClose,
}: {
  eventId: string
  team: TeamMini
  onClose: () => void
}) {
  const rename = useRenameDraftTeam(eventId)
  const [name, setName] = useState(team.name)
  const [tag, setTag] = useState(team.tag ?? "")
  const act = useAct()
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cambiar el nombre del equipo</DialogTitle>
          <DialogDescription>
            Lo puedes cambiar cuantas veces quieras hasta que empiece el torneo.
            Tiene que ser distinto del de los equipos activos.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="dn">Nombre</Label>
            <Input
              id="dn"
              value={name}
              maxLength={40}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="dt">Sigla</Label>
            <Input
              id="dt"
              value={tag}
              maxLength={6}
              onChange={(e) => setTag(e.target.value.toUpperCase())}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={rename.isPending || name.trim().length < 2 || !tag.trim()}
            onClick={() =>
              act(
                rename.mutateAsync({
                  teamId: team.id,
                  name: name.trim(),
                  tag: tag.trim(),
                }),
                "Nombre cambiado"
              ).then(() => !rename.isError && onClose())
            }
          >
            Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function ReportNameDialog({
  team,
  onClose,
}: {
  team: { id: string; name: string }
  onClose: () => void
}) {
  const report = useReportTeamName()
  const [reason, setReason] = useState<"offensive" | "impersonation" | "other">(
    "offensive"
  )
  const [note, setNote] = useState("")
  async function send() {
    try {
      await report.mutateAsync({ teamId: team.id, reason, note: note.trim() })
      toast.success("Reporte enviado: lo revisa un moderador")
      onClose()
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reportar el nombre "{team.name}"</DialogTitle>
          <DialogDescription>
            Lo revisa un moderador. El equipo no ve quién lo reportó.
          </DialogDescription>
        </DialogHeader>
        <RadioGroup
          value={reason}
          onValueChange={(v) => setReason(v as typeof reason)}
          className="gap-2"
        >
          {(
            [
              ["offensive", "Es ofensivo"],
              ["impersonation", "Suplanta a otro equipo o persona"],
              ["other", "Otro motivo"],
            ] as const
          ).map(([v, l]) => (
            <Label key={v} className="flex items-center gap-2 font-normal">
              <RadioGroupItem value={v} /> {l}
            </Label>
          ))}
        </RadioGroup>
        <div className="grid gap-1.5">
          <Label htmlFor="rn" className="text-xs text-muted-foreground">
            Nota (opcional, hasta 300 caracteres)
          </Label>
          <Textarea
            id="rn"
            maxLength={300}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button disabled={report.isPending} onClick={send}>
            Enviar reporte
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function AddSubDialog({
  eventId,
  team,
  free,
  onClose,
}: {
  eventId: string
  team: TeamMini
  free: PoolRow[]
  onClose: () => void
}) {
  const add = useDraftAddSub(eventId)
  const act = useAct()
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Sumar un suplente a {team.name}</DialogTitle>
          <DialogDescription>
            Queda fijo en el equipo, con el premio y el pin si gana.
          </DialogDescription>
        </DialogHeader>
        <ul className="grid max-h-[50vh] gap-2 overflow-y-auto">
          {free.map((p) => (
            <li
              key={p.player_id}
              className="flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm"
            >
              <span className="font-medium">{p.nick}</span>
              <span className="text-xs text-muted-foreground">
                Puntaje {p.score}
              </span>
              {p.banned ? (
                <span className="ml-auto text-xs text-destructive">
                  Baneado: no se suma
                </span>
              ) : (
                <Button
                  size="sm"
                  className="ml-auto"
                  disabled={add.isPending}
                  onClick={() =>
                    act(
                      add.mutateAsync({
                        teamId: team.id,
                        playerId: p.player_id,
                      }),
                      `${p.nick} sumado de suplente`
                    ).then(onClose)
                  }
                >
                  Sumar
                </Button>
              )}
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  )
}

function Banner({
  tone,
  title,
  action,
  children,
}: {
  tone: "primary" | "muted" | "warn"
  title: ReactNode
  action?: ReactNode
  children?: ReactNode
}) {
  return (
    <section
      className={cn(
        "flex flex-wrap items-center gap-4 rounded-xl border px-5 py-4",
        tone === "primary" && "border-primary/40 bg-primary/10",
        tone === "warn" && "border-amber-500/40 bg-amber-500/10",
        tone === "muted" && "bg-muted/30"
      )}
    >
      <div className="min-w-[min(100%,320px)] flex-1">
        <div className="flex items-center gap-2 text-[17px] font-semibold">
          {tone === "primary" ? (
            <CheckIcon aria-hidden className="size-4 text-primary" />
          ) : tone === "warn" ? (
            <XIcon aria-hidden className="size-4 text-amber-600" />
          ) : null}
          {title}
        </div>
        {children && (
          <p className="mt-1 text-sm text-pretty text-muted-foreground">
            {children}
          </p>
        )}
      </div>
      {action}
    </section>
  )
}
