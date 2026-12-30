import { useQuery } from "@tanstack/react-query"
import { GAMES, gameLabel, useGame, type Game } from "@/features/shell/lib/game"
import { cn } from "cn"
import { pinsConfig } from "@/features/pins/config"
import { PinsFields } from "@/features/pins/PinsFields"
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react"

import type { Schemas } from "@/api/client"
import { errorMessage } from "@/api/errors"
import { ErrorAlert } from "@/components/brand/ErrorAlert"
import { InfoTip } from "@/components/brand/InfoTip"
import { NumInput } from "@/components/brand/NumInput"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { MAX_POOL, poolChoices, poolError } from "@/features/maps/lib/pool"
import {
  draftEligibleOptions,
  gameModesOptions,
  poolMapsOptions,
} from "../api/queries"
import { CURRENCY_LABEL, prizeOrNull } from "@/features/events/lib/model"
import {
  presetOf,
  SWISS_PRESETS,
  swissMatches,
  swissCupo,
  swissTeams,
  TEMPLATE_HINT,
  TEMPLATE_LABEL,
  type Bo,
  type EventConfig,
  type Template,
} from "../lib/model"

export type EventFormValues = Schemas["EventCreate"]
type Currency = "USD" | "ARS" | "other"

/** Con draft de capitanes solo se juega eliminación directa o doble (Daniel, 2026-12-04). */
const DRAFT_TEMPLATES: Template[] = ["single", "double"]

const TEMPLATES: Template[] = [
  "single",
  "double",
  "groups",
  "swiss",
  "groups_double",
]

/** Valores por defecto de cada plantilla (los mismos que completa event_config en la base). */
const DEFAULTS: Record<Template, EventConfig> = {
  single: { bo: 3, bo_semi: 3, bo_final: 3, third_place: false, bo_third: 3 },
  double: {
    bo: 3,
    bo_upper_final: 3,
    bo_lower_final: 3,
    bo_grand_final: 5,
    advantage: false,
  },
  groups: {
    groups: 2,
    advance: 2,
    bo_group: 1,
    double_rr: false,
    playoffs: { bo: 3, bo_final: 3, third_place: false },
  },
  swiss: {
    stages: 2,
    size: 16,
    wins: 3,
    bo: 1,
    bo_decisive: 3,
    playoffs: { bo: 3, bo_final: 3, third_place: false },
  },
  groups_double: {
    groups: 2,
    advance: 2,
    bo_group: 3,
    playoffs: { bo: 3, bo_final: 5, third_place: false },
  },
}

const toLocalInput = (iso: string | null | undefined) => {
  if (!iso) return ""
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Qué tipos de torneo puede elegir quien crea: un moderador sube solo históricos. */
export type KindChoice = "both" | "historic-only" | "normal-only"

/**
 * Crear o editar un torneo. `locked`: el fixture ya se generó y el formato no se cambia.
 * `kinds` (solo al crear): normal o histórico, que después no se cambia. `canTesting`: admin o
 * moderador ven la casilla "En fase de testing". `approver`: quién aprueba lo que se crea (organizador:
 * un admin o moderador; moderador: un admin).
 */
export function EventForm({
  game: eventGame,
  initial,
  finished = false,
  locked = false,
  kinds,
  canTesting = false,
  canDraft = false,
  approver = "none",
  submitLabel,
  pending,
  error,
  onSubmit,
  onCancel,
}: {
  /** (replanteo 185) Al editar, el juego del torneo; al crear, el elegido arriba. */
  game?: string
  initial?: Partial<EventFormValues>
  /** El torneo ya terminó: cambiar los pines los recalcula (replanteo 123). */
  finished?: boolean
  locked?: boolean
  kinds?: KindChoice
  canTesting?: boolean
  /** Puede armar los equipos con draft de capitanes (por ahora, solo un admin). */
  canDraft?: boolean
  approver?: "none" | "staff" | "admin"
  submitLabel: string | ((historic: boolean) => string)
  pending: boolean
  error: unknown
  onSubmit: (values: EventFormValues) => void
  onCancel?: () => void
}) {
  const id = useId()
  const chosen = useGame()
  const game: Game = (GAMES as readonly string[]).includes(eventGame ?? "")
    ? (eventGame as Game)
    : chosen
  const modes = useQuery(gameModesOptions(game)).data ?? []
  const mapsQuery = useQuery(poolMapsOptions(game))
  const maps = mapsQuery.data ?? []
  const [name, setName] = useState(initial?.name ?? "")
  const [mode, setMode] = useState(
    initial?.game_mode ?? (game === "v34" ? "5v5" : `${game}_5v5`)
  )
  const [subs, setSubs] = useState(initial?.subs_max ?? 1)
  const [startsOn, setStartsOn] = useState(initial?.starts_on ?? "")
  const [endsOn, setEndsOn] = useState(initial?.ends_on ?? "")
  const [closes, setCloses] = useState(
    toLocalInput(initial?.registration_closes_at)
  )
  const [prize, setPrize] = useState(initial?.prize ?? "")
  // (replanteo 84) monto y divisa del premio; el texto de arriba queda como detalle
  const [amount, setAmount] = useState(
    initial?.prize_amount != null ? String(initial.prize_amount) : ""
  )
  const [currency, setCurrency] = useState<Currency>(
    initial?.prize_currency ?? "ARS"
  )
  const [currencyOther, setCurrencyOther] = useState(
    initial?.prize_currency_other ?? ""
  )
  const amountNum =
    amount.trim() === "" ? null : Number(amount.replace(",", "."))
  // Un torneo nuevo arranca en suizo: el cupo viene con los equipos que pide.
  const [maxTeams, setMaxTeams] = useState<number | "">(
    initial?.max_teams !== undefined
      ? (initial.max_teams ?? "")
      : (swissCupo("swiss", DEFAULTS.swiss) ?? "")
  )
  const [rules, setRules] = useState(initial?.rules ?? "")
  const [template, setTemplate] = useState<Template>(
    initial?.template ?? "swiss"
  )
  const [config, setConfig] = useState<EventConfig>(
    initial?.config && initial.template
      ? initial.config
      : DEFAULTS[initial?.template ?? "swiss"]
  )
  // null = el pool por defecto del catálogo.
  const [pool, setPool] = useState<string[] | null>(initial?.map_pool ?? null)
  // Si cambian el juego de arriba con el formulario abierto, el modo pasa al 5 vs 5 del juego nuevo y el pool vuelve al
  // de por defecto (los mapas son de cada juego).
  const [modesOf, setModesOf] = useState(game)
  if (modesOf !== game && !eventGame) {
    setModesOf(game)
    setMode(game === "v34" ? "5v5" : `${game}_5v5`)
    setPool(null)
  }
  const [historic, setHistoric] = useState(
    initial?.historic ?? kinds === "historic-only"
  )
  const [testing, setTesting] = useState(initial?.testing ?? false)
  // (replanteo 173) Draft de capitanes: solo al crear un torneo normal; después se ajusta desde su página.
  const [draft, setDraft] = useState<DraftValues | null>(null)
  // Editando un torneo con draft: el cupo y el cierre de la inscripción son los del draft (pestaña Draft), no los del torneo.
  const draftEvent = !draft && initial?.team_source === "draft"
  // (replanteo 123) Pines y premios: viajan solo si se tocaron, para no recalcular sin querer.
  const [pins, setPins] = useState(() => pinsConfig(initial?.pins))
  const [pinsDirty, setPinsDirty] = useState(false)

  // Solo el suizo pide un número exacto de equipos: al cambiar sus etapas o equipos por etapa, el
  // cupo se completa solo (se puede cambiar a mano después).
  const set = (patch: EventConfig) => {
    const next = { ...config, ...patch }
    setConfig(next)
    const cupo = swissCupo(template, next)
    if (cupo) setMaxTeams(cupo)
  }
  const setPo = (patch: NonNullable<EventConfig["playoffs"]>) =>
    setConfig((c) => ({ ...c, playoffs: { ...c.playoffs, ...patch } }))
  const pickTemplate = (t: Template) => {
    if (locked || t === template) return
    setTemplate(t)
    setConfig(DEFAULTS[t])
    const cupo = swissCupo(t, DEFAULTS[t])
    // Al salir del suizo, el cupo que puso el suizo se borra; uno escrito a mano queda.
    if (cupo) setMaxTeams(cupo)
    else if (maxTeams === swissCupo(template, config)) setMaxTeams("")
  }

  // El BO más alto de la configuración (solo las claves bo*), para el mínimo del pool.
  const bos = (o: object) =>
    Object.entries(o).flatMap(([k, v]) =>
      k.startsWith("bo") && typeof v === "number" ? [v] : []
    )
  const maxBo = Math.max(...bos(config), ...bos(config.playoffs ?? {}), 1)
  const poolNames =
    pool ?? maps.filter((m) => m.active && m.veto_default).map((m) => m.name)
  const poolProblem = mapsQuery.isPending
    ? null
    : mapsQuery.isError
      ? errorMessage(mapsQuery.error)
      : poolError(pool, maps, maxBo)
  // (replanteo 175) La base rechaza un cupo con el que el formato no se arma: se avisa antes, con la misma regla.
  const cupoMin = (): number => {
    if (template === "swiss") return swissCupo(template, config) ?? 2
    if (template === "groups" || template === "groups_double") {
      const adv = config.advance ?? (template === "groups_double" ? 3 : 2)
      return (config.groups ?? 2) * Math.max(2, adv + 1)
    }
    return 2
  }
  const cupoProblem =
    !historic && !draft && !draftEvent && typeof maxTeams === "number"
      ? template === "swiss" && maxTeams !== cupoMin()
        ? `El suizo elegido se juega con ${cupoMin()} equipos: el cupo tiene que ser ${cupoMin()}.`
        : maxTeams < cupoMin()
          ? `Con este formato hacen falta al menos ${cupoMin()} equipos: sube el cupo o déjalo vacío.`
          : null
      : null
  const problem =
    name.trim().length < 2
      ? name.trim()
        ? "El nombre tiene al menos 2 letras."
        : "Falta el nombre."
      : draft && !historic && !closes
        ? "Con draft, el cierre de la inscripción es obligatorio."
        : historic && (!startsOn || !endsOn)
          ? "Un torneo histórico necesita la fecha en que empezó y la fecha en que terminó."
          : endsOn && startsOn && endsOn < startsOn
            ? "El torneo no puede terminar antes de empezar."
            : !historic && closes && startsOn && closes.slice(0, 10) > startsOn
              ? "Las inscripciones tienen que cerrar antes de que empiece el torneo."
              : !historic &&
                  closes &&
                  closes !== toLocalInput(initial?.registration_closes_at) &&
                  new Date(closes) <= new Date()
                ? "El cierre de inscripciones tiene que ser futuro."
                : cupoProblem
                  ? cupoProblem
                  : poolProblem
                    ? poolProblem
                    : amountNum !== null && !(amountNum > 0)
                      ? "El monto del premio tiene que ser mayor que 0."
                      : amountNum !== null &&
                          currency === "other" &&
                          !currencyOther.trim()
                        ? "Escribe el nombre de la divisa (por ejemplo BRL)."
                        : null

  // Un doble clic llega antes de que `pending` apague el botón: sin esto, se creaban dos torneos.
  const sending = useRef(false)
  useEffect(() => {
    if (!pending) sending.current = false
  }, [pending])

  function submit(e: FormEvent) {
    e.preventDefault()
    if (problem || sending.current) return
    sending.current = true
    onSubmit({
      name: name.trim(),
      template,
      config,
      game_mode: mode,
      subs_max: subs,
      starts_on: startsOn || null,
      ends_on: endsOn || null,
      // Un histórico no tiene inscripciones de los capitanes: ni cierre ni cupo.
      registration_closes_at:
        !historic && !draft && !draftEvent && closes
          ? new Date(closes).toISOString()
          : null,
      prize: prize.trim() || null,
      prize_amount: amountNum,
      prize_currency: amountNum === null ? null : currency,
      prize_currency_other:
        amountNum !== null && currency === "other"
          ? currencyOther.trim()
          : null,
      max_teams:
        historic || draft || draftEvent || maxTeams === "" ? null : maxTeams,
      ...(kinds && !historic && draft
        ? {
            team_source: "draft" as const,
            draft: {
              mode: draft.mode,
              max_teams: draft.maxTeams,
              signup_closes_at: new Date(closes).toISOString(),
              turn_seconds:
                draft.mode === "live" ? draft.turn : draft.turn * 3600,
              captain_hours: draft.captainHours,
              pot_size: draft.potSize,
              subs_seconds:
                draft.mode === "live" ? draft.subs * 60 : draft.subs * 3600,
              ...(draft.mode === "live" && draft.scheduled
                ? { scheduled_at: new Date(draft.scheduled).toISOString() }
                : {}),
            },
          }
        : {}),
      rules: rules.trim() || null,
      ...(pool ? { map_pool: pool } : {}),
      ...(kinds ? { historic } : {}),
      ...(canTesting ? { testing } : {}),
      ...(pinsDirty ? { pins } : {}),
    })
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      {kinds && (
        <KindPicker kinds={kinds} historic={historic} onChange={setHistoric} />
      )}
      {!kinds && historic && (
        <p className="text-[13px] text-muted-foreground">
          Torneo histórico: el registro de un torneo ya jugado. El tipo no se
          cambia.
        </p>
      )}
      <Card
        variant="outline"
        className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        <Labeled
          id={`${id}-name`}
          label="Nombre"
          info="Cómo se ve el torneo en la web y en los avisos. Al menos 2 letras."
          className="sm:col-span-2 lg:col-span-1"
        >
          <Input
            id={`${id}-name`}
            value={name}
            maxLength={80}
            onChange={(e) => setName(e.target.value)}
            placeholder="Copa CMLeague Invierno"
          />
        </Labeled>
        <Labeled
          id={`${id}-mode`}
          label={`Modo de juego (${gameLabel(game)})`}
          info={`Cuántos juegan por lado (5 vs 5, 2 vs 2…). Define cuántos titulares inscribe cada equipo. El torneo es de ${gameLabel(game)}: solo se inscriben equipos de ese juego y se juega con sus mapas. Para uno de otro juego, cámbialo en la barra de arriba antes de crearlo.`}
        >
          <Select value={mode} onValueChange={setMode} disabled={locked}>
            <SelectTrigger id={`${id}-mode`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(modes.length ? modes : [{ code: mode, name: mode }]).map(
                (m) => (
                  <SelectItem key={m.code} value={m.code}>
                    {m.name}
                  </SelectItem>
                )
              )}
            </SelectContent>
          </Select>
        </Labeled>
        {!historic && !draft && (
          <Labeled
            id={`${id}-subs`}
            label={
              draftEvent
                ? "Suplentes que elige cada capitán"
                : "Suplentes por equipo"
            }
            info={
              draftEvent
                ? "Al final del draft, cada capitán elige esta cantidad de suplentes entre los libres. 0: no hay fase de suplentes."
                : "Cuántos suplentes puede inscribir cada equipo además de los titulares. Pueden entrar en cualquier mapa."
            }
            hint="De 0 a 4."
          >
            <Input
              id={`${id}-subs`}
              type="number"
              min={0}
              max={4}
              value={subs}
              disabled={locked}
              onChange={(e) =>
                setSubs(Math.max(0, Math.min(4, Number(e.target.value))))
              }
              className="font-mono"
            />
          </Labeled>
        )}
        <Labeled
          id={`${id}-start`}
          label={historic ? "Empezó el" : "Empieza"}
          info={
            historic
              ? "El día en que se jugó la primera partida."
              : "El día en que se juega la primera partida. Se muestra en la lista de torneos."
          }
        >
          <Input
            id={`${id}-start`}
            type="date"
            value={startsOn}
            onChange={(e) => setStartsOn(e.target.value)}
          />
        </Labeled>
        <Labeled
          id={`${id}-end`}
          label={historic ? "Terminó el" : "Termina (aproximado)"}
          info={
            historic
              ? "El día de la final."
              : "Una fecha tentativa de la final; se puede cambiar después."
          }
          hint={
            historic
              ? "Los mapas cargados a mano sin fecha toman la del comienzo."
              : "Fecha tentativa: puede terminar antes o después."
          }
        >
          <Input
            id={`${id}-end`}
            type="date"
            value={endsOn}
            onChange={(e) => setEndsOn(e.target.value)}
          />
        </Labeled>
        {!historic && !draftEvent && (
          <Labeled
            id={`${id}-close`}
            label="Cierran las inscripciones"
            info={
              draft
                ? "Hasta cuándo se anotan los jugadores. Al cierre se calculan los equipos, los capitanes y los bombos."
                : "Hasta cuándo pueden inscribirse los equipos. Vacío: hasta que se genere el fixture."
            }
            hint={
              draft
                ? "Obligatorio con draft: ahí se arman los equipos."
                : "Vacío: hasta generar el fixture."
            }
          >
            <Input
              id={`${id}-close`}
              type="datetime-local"
              value={closes}
              onChange={(e) => setCloses(e.target.value)}
            />
          </Labeled>
        )}
        <div className="flex flex-col gap-2 sm:col-span-2 lg:col-span-3">
          <span className="text-sm font-medium">Premio</span>
          <div className="grid gap-3 sm:grid-cols-[10rem_12rem_minmax(0,1fr)]">
            <Labeled
              id={`${id}-prize-amount`}
              label="Monto"
              info="El premio en plata. Vacío si no hay monto: entonces se muestra solo el detalle."
              hint="Vacío: sin monto."
            >
              <Input
                id={`${id}-prize-amount`}
                inputMode="decimal"
                value={amount}
                onChange={(e) =>
                  setAmount(e.target.value.replace(/[^0-9.,]/g, ""))
                }
                placeholder="50000"
                className="font-mono"
              />
            </Labeled>
            <Labeled
              id={`${id}-prize-currency`}
              label="Divisa"
              info="La moneda del monto. Con «Otra», escribe su nombre (por ejemplo BRL)."
            >
              <div className="flex flex-col gap-2">
                <Select
                  value={currency}
                  onValueChange={(v) => setCurrency(v as Currency)}
                  disabled={amount.trim() === ""}
                >
                  <SelectTrigger id={`${id}-prize-currency`} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(["USD", "ARS", "other"] as const).map((c) => (
                      <SelectItem key={c} value={c}>
                        {CURRENCY_LABEL[c]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {currency === "other" && amount.trim() !== "" && (
                  <Input
                    aria-label="Nombre de la divisa"
                    value={currencyOther}
                    maxLength={12}
                    onChange={(e) => setCurrencyOther(e.target.value)}
                    placeholder="BRL"
                  />
                )}
              </div>
            </Labeled>
            <Labeled
              id={`${id}-prize`}
              label="Detalle"
              info="Lo que se gana además de la plata: medallas, roles de Discord, etc."
              hint={
                prizeOrNull({
                  prize,
                  prize_amount: amountNum,
                  prize_currency: currency,
                  prize_currency_other: currencyOther,
                })
                  ? `Se ve: ${prizeOrNull({ prize, prize_amount: amountNum, prize_currency: currency, prize_currency_other: currencyOther })}`
                  : "Lo que no es plata: medallas, roles, etc."
              }
            >
              <Input
                id={`${id}-prize`}
                value={prize}
                maxLength={200}
                onChange={(e) => setPrize(e.target.value)}
                placeholder="+ rol en Discord"
              />
            </Labeled>
          </div>
        </div>
        {draftEvent && (
          <p className="text-[13px] text-muted-foreground">
            En un torneo con draft, el máximo de equipos y el cierre de la
            inscripción se cambian en la pestaña <b>Draft</b>, en Configuración
            del draft.
          </p>
        )}
        {!historic && !draft && !draftEvent && (
          <Labeled
            id={`${id}-max`}
            label="Cupo de equipos"
            info="Cuántos equipos pueden inscribirse como máximo. Vacío: sin límite. El suizo pide un número exacto."
            hint={
              template === "swiss"
                ? `El suizo elegido necesita ${swissCupo(template, config) ?? "—"}.`
                : "Vacío: sin cupo."
            }
          >
            <Input
              id={`${id}-max`}
              type="number"
              min={2}
              max={256}
              value={maxTeams}
              onChange={(e) =>
                setMaxTeams(e.target.value === "" ? "" : Number(e.target.value))
              }
              className="font-mono"
            />
          </Labeled>
        )}
      </Card>
      {kinds && !historic && canDraft && (
        <DraftFields
          game={game}
          value={draft}
          onChange={(v) => {
            setDraft(v)
            // Con draft, solo eliminación directa o doble.
            if (v && !DRAFT_TEMPLATES.includes(template)) pickTemplate("single")
          }}
          subs={subs}
          onSubs={setSubs}
        />
      )}

      <div className="flex flex-col gap-2.5">
        <h2 className="flex items-center gap-1 text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">
          Formato
          <InfoTip label="Para qué sirve: Formato">
            Cómo se cruzan los equipos: eliminación directa, doble eliminación,
            grupos o suizo. Debajo se elige al mejor de cuántos mapas se juega
            cada fase.
          </InfoTip>
        </h2>
        {locked && (
          <p className="text-[13px] text-muted-foreground">
            El fixture ya está generado: para cambiar el formato hay que volver
            a la siembra (Resumen › Volver a la siembra).
          </p>
        )}
        <div
          role="radiogroup"
          aria-label="Formato del torneo"
          className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-2.5"
        >
          {(draft || initial?.team_source === "draft"
            ? DRAFT_TEMPLATES
            : TEMPLATES
          ).map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={template === t}
              disabled={locked && template !== t}
              onClick={() => pickTemplate(t)}
              className={cn(
                "flex flex-col gap-1 rounded-xl border bg-card p-3 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50",
                template === t
                  ? "border-primary ring-1 ring-primary"
                  : "hover:border-foreground/25"
              )}
            >
              <span className="text-sm font-semibold">{TEMPLATE_LABEL[t]}</span>
              <span className="text-xs text-muted-foreground">
                {TEMPLATE_HINT[t]}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Card variant="outline" className="flex flex-col gap-4 p-4">
          <ConfigFields
            template={template}
            config={config}
            set={set}
            setPo={setPo}
            locked={locked}
          />
        </Card>
        <Summary template={template} config={config} />
      </div>

      <PinsFields
        value={pins}
        onChange={(next) => {
          setPins(next)
          setPinsDirty(true)
        }}
        eventName={name}
        template={template}
        config={config as Record<string, unknown>}
        teams={maxTeams === "" ? null : maxTeams}
        finished={finished}
      />

      <div className="flex flex-col gap-2.5">
        <h2 className="flex items-center gap-1 text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">
          Pool de mapas
          <InfoTip label="Para qué sirve: Pool de mapas">
            Los mapas que se pueden jugar. El veto de cada partida sale de esta
            lista, así que necesita al menos tantos mapas como el BO más alto.
          </InfoTip>
        </h2>
        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label="Pool de mapas"
        >
          {poolChoices(maps, poolNames).map((m) => {
            const on = poolNames.includes(m.name)
            return (
              <button
                key={m.name}
                type="button"
                aria-pressed={on}
                disabled={!on && (!m.active || poolNames.length >= MAX_POOL)}
                onClick={() =>
                  setPool(
                    on
                      ? poolNames.filter((x) => x !== m.name)
                      : [...poolNames, m.name]
                  )
                }
                className={cn(
                  "h-8 rounded-full border px-3 font-mono text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  on
                    ? "border-foreground bg-foreground text-background"
                    : "bg-card hover:bg-muted"
                )}
              >
                {m.name}
                {!m.active && " · retirado"}
              </button>
            )
          })}
        </div>
        <p className="text-xs text-muted-foreground">
          Al menos tantos mapas como el BO más alto (BO{maxBo}).{" "}
          {pool ? (
            <button
              type="button"
              className="underline"
              onClick={() => setPool(null)}
            >
              Volver al pool por defecto
            </button>
          ) : (
            "Sin tocar, usa el pool por defecto."
          )}
        </p>
      </div>

      <Labeled
        id={`${id}-rules`}
        label="Reglamento"
        info="Las reglas propias del torneo. Se muestran en su página, en el Resumen."
        hint="Texto libre, hasta 5000 caracteres."
      >
        <Textarea
          id={`${id}-rules`}
          value={rules}
          maxLength={5000}
          rows={4}
          onChange={(e) => setRules(e.target.value)}
        />
      </Labeled>

      {canTesting && (
        <Card
          variant="outline"
          className="flex flex-col gap-1.5 border-violet-500/40 p-4"
        >
          <label
            htmlFor={`${id}-testing`}
            className="flex items-start gap-3 text-sm"
          >
            <Checkbox
              id={`${id}-testing`}
              checked={testing}
              onCheckedChange={(v) => setTesting(v === true)}
              className="mt-0.5"
            />
            <span className="flex flex-col gap-0.5">
              <span className="flex items-center gap-1 font-semibold">
                En fase de testing
                <InfoTip label="Para qué sirve: En fase de testing">
                  Para armarlo y probarlo sin que lo vea nadie más. Con draft,
                  ves a quiénes se invitaría; la invitación les llega al sacarlo
                  de testing.
                </InfoTip>
              </span>
              <span className="text-xs text-muted-foreground">
                Solo lo ven y lo gestionan admins y moderadores. No suma al
                ranking ni manda avisos. Se saca desde Configuración cuando esté
                listo.
              </span>
            </span>
          </label>
        </Card>
      )}

      {approver !== "none" && (
        <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-900 dark:text-amber-200">
          Tu torneo queda <b>pendiente de aprobación</b>. Lo puedes preparar
          entero; cuando{" "}
          {approver === "admin" ? "un admin" : "un admin o moderador"} lo
          apruebe, se publica. Te avisamos por notificación.
        </p>
      )}

      {/* Sin nombre todavía no se avisa: el botón ya queda deshabilitado. */}
      {problem && name.trim() && (
        <p className="text-sm text-destructive">{problem}</p>
      )}
      {error != null && <ErrorAlert message={errorMessage(error)} />}
      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="outline" size="md" onClick={onCancel}>
            Cancelar
          </Button>
        )}
        <Button type="submit" size="md" disabled={!!problem || pending}>
          {typeof submitLabel === "function"
            ? submitLabel(historic)
            : submitLabel}
        </Button>
      </div>
    </form>
  )
}

function KindPicker({
  kinds,
  historic,
  onChange,
}: {
  kinds: KindChoice
  historic: boolean
  onChange: (historic: boolean) => void
}) {
  const options = [
    {
      value: false,
      label: "Normal",
      hint: "Se juega en la plataforma: inscripciones de los capitanes, horarios, servidores y avisos.",
      off: kinds === "historic-only",
    },
    {
      value: true,
      label: "Histórico",
      hint: "Ya se jugó. Cargas los equipos, la llave y cómo terminó. No se inscribe nadie ni se manda ningún aviso.",
      off: kinds === "normal-only",
    },
  ].filter((o) => !o.off)
  return (
    <div className="flex flex-col gap-2.5">
      <h2 className="flex items-center gap-1 text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">
        Tipo de torneo
        <InfoTip label="Para qué sirve: Tipo de torneo">
          Normal: se juega en la plataforma. Histórico: el registro de uno que
          ya se jugó, sin inscripciones ni avisos. No se cambia después.
        </InfoTip>
      </h2>
      <div
        role="radiogroup"
        aria-label="Tipo de torneo"
        className="grid gap-2.5 sm:grid-cols-2"
      >
        {options.map((o) => (
          <button
            key={o.label}
            type="button"
            role="radio"
            aria-checked={historic === o.value}
            onClick={() => onChange(o.value)}
            className={cn(
              "flex flex-col gap-1 rounded-xl border bg-card p-3 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              historic === o.value
                ? "border-primary ring-1 ring-primary"
                : "hover:border-foreground/25"
            )}
          >
            <span className="text-sm font-semibold">{o.label}</span>
            <span className="text-xs text-muted-foreground">{o.hint}</span>
          </button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        {kinds === "historic-only"
          ? "Un moderador sube solo torneos históricos. "
          : ""}
        El tipo no se cambia después de crearlo.
      </p>
    </div>
  )
}

function Labeled({
  id,
  label,
  hint,
  info,
  className,
  children,
}: {
  id: string
  label: string
  hint?: ReactNode
  /** Para qué sirve el campo: la "i" al lado de la etiqueta. */
  info?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <span className="flex items-center gap-1">
        <label htmlFor={id} className="text-[13px] font-medium">
          {label}
        </label>
        {info && <InfoTip label={`Para qué sirve: ${label}`}>{info}</InfoTip>}
      </span>
      {children}
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </div>
  )
}

function BoSelect({
  id,
  label,
  value,
  onChange,
  disabled,
  info,
}: {
  id: string
  label: string
  value: number | undefined
  onChange: (v: Bo) => void
  disabled?: boolean
  info?: ReactNode
}) {
  return (
    <Labeled
      id={id}
      label={label}
      info={
        info ??
        "Al mejor de cuántos mapas: BO1 es un mapa, BO3 gana quien gana 2 y BO5 quien gana 3."
      }
    >
      <Select
        value={String(value ?? 1)}
        onValueChange={(v) => onChange(Number(v) as Bo)}
        disabled={disabled}
      >
        <SelectTrigger id={id} className="w-28">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {[1, 3, 5].map((b) => (
            <SelectItem key={b} value={String(b)}>
              BO{b}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Labeled>
  )
}

function NumberSelect({
  id,
  label,
  value,
  options,
  onChange,
  disabled,
  info,
}: {
  id: string
  label: string
  value: number | undefined
  options: number[]
  onChange: (v: number) => void
  disabled?: boolean
  info?: ReactNode
}) {
  return (
    <Labeled id={id} label={label} info={info}>
      <Select
        value={String(value ?? options[0])}
        onValueChange={(v) => onChange(Number(v))}
        disabled={disabled}
      >
        <SelectTrigger id={id} className="w-28">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o} value={String(o)}>
              {o}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Labeled>
  )
}

function Check({
  id,
  label,
  checked,
  onChange,
  disabled,
  info,
}: {
  id: string
  label: string
  checked: boolean
  onChange: (v: boolean) => void
  disabled?: boolean
  info?: ReactNode
}) {
  return (
    <label htmlFor={id} className="flex items-center gap-2 text-sm">
      <Checkbox
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={(v) => onChange(v === true)}
      />
      {label}
      {info && <InfoTip label={`Para qué sirve: ${label}`}>{info}</InfoTip>}
    </label>
  )
}

function ConfigFields({
  template,
  config: c,
  set,
  setPo,
  locked,
}: {
  template: Template
  config: EventConfig
  set: (p: EventConfig) => void
  setPo: (p: NonNullable<EventConfig["playoffs"]>) => void
  locked: boolean
}) {
  const id = useId()
  const row = "flex flex-wrap items-end gap-4"
  const playoffs = (
    <div className="flex flex-col gap-2">
      <h3 className="text-[13px] font-semibold text-muted-foreground">
        Playoffs
      </h3>
      <div className={row}>
        <BoSelect
          id={`${id}-pbo`}
          label="Rondas"
          info="Al mejor de cuántos mapas se juegan las rondas antes de la final."
          value={c.playoffs?.bo}
          onChange={(bo) => setPo({ bo })}
          disabled={locked}
        />
        <BoSelect
          id={`${id}-pfi`}
          label="Final"
          info="Al mejor de cuántos mapas se juega la final."
          value={c.playoffs?.bo_final}
          onChange={(bo_final) => setPo({ bo_final })}
          disabled={locked}
        />
        <Check
          id={`${id}-pth`}
          label="3.er puesto"
          info="Si se juega una partida entre los perdedores de las semifinales para definir el 3.er puesto."
          checked={!!c.playoffs?.third_place}
          onChange={(third_place) => setPo({ third_place })}
          disabled={locked}
        />
      </div>
    </div>
  )
  if (template === "swiss") {
    const preset = presetOf({
      stages: c.stages ?? 1,
      size: c.size ?? 16,
      wins: c.wins ?? 3,
    })
    return (
      <>
        <div className="flex flex-col gap-2">
          <h3 className="flex items-center gap-1 text-[13px] font-semibold text-muted-foreground">
            Preset
            <InfoTip label="Para qué sirve: Preset">
              Formatos de suizo ya armados (cuántos equipos y a cuántas
              victorias). Al elegir uno se completan los campos de abajo; si los
              cambias a mano, queda «Personalizado».
            </InfoTip>
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {SWISS_PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                aria-pressed={preset === p.key}
                disabled={locked}
                onClick={() =>
                  set({ stages: p.stages, size: p.size, wins: p.wins })
                }
                className={cn(
                  "h-8 rounded-full border px-3 text-xs font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50",
                  preset === p.key
                    ? "border-foreground bg-foreground text-background"
                    : "bg-card hover:bg-muted"
                )}
              >
                {p.label}
              </button>
            ))}
            {preset === "custom" && (
              <span className="inline-flex h-8 items-center rounded-full border border-dashed px-3 text-xs text-muted-foreground">
                Personalizado
              </span>
            )}
          </div>
        </div>
        <div className={row}>
          <NumberSelect
            id={`${id}-st`}
            label="Etapas suizas"
            info="Cuántas etapas de suizo se juegan antes de los playoffs. En cada una se cruzan equipos con el mismo récord."
            value={c.stages}
            options={[1, 2, 3]}
            onChange={(v) => set({ stages: v })}
            disabled={locked}
          />
          <NumberSelect
            id={`${id}-sz`}
            label="Equipos por etapa"
            info="Cuántos equipos juegan cada etapa suiza. Define el cupo del torneo."
            value={c.size}
            options={[8, 16]}
            onChange={(v) => set({ size: v as 8 | 16 })}
            disabled={locked}
          />
          <NumberSelect
            id={`${id}-w`}
            label="Victorias para clasificar"
            info="Con cuántas victorias un equipo pasa de etapa (y con cuántas derrotas queda afuera)."
            value={c.wins}
            options={[2, 3]}
            onChange={(v) => set({ wins: v as 2 | 3 })}
            disabled={locked}
          />
          <BoSelect
            id={`${id}-bo`}
            label="Partidas comunes"
            info="Al mejor de cuántos mapas se juegan las partidas del suizo que no definen nada."
            value={c.bo}
            onChange={(bo) => set({ bo })}
            disabled={locked}
          />
          <BoSelect
            id={`${id}-bd`}
            label="Partidas decisivas"
            info="Al mejor de cuántos mapas se juegan las que clasifican o eliminan a un equipo."
            value={c.bo_decisive}
            onChange={(bo_decisive) => set({ bo_decisive })}
            disabled={locked}
          />
        </div>
        {playoffs}
      </>
    )
  }
  if (template === "single")
    return (
      <>
        <div className={row}>
          <BoSelect
            id={`${id}-bo`}
            label="Rondas"
            info="Al mejor de cuántos mapas se juegan las rondas antes de la final."
            value={c.bo}
            onChange={(bo) => set({ bo })}
            disabled={locked}
          />
          <BoSelect
            id={`${id}-se`}
            label="Semifinales"
            info="Al mejor de cuántos mapas se juegan las semifinales."
            value={c.bo_semi}
            onChange={(bo_semi) => set({ bo_semi })}
            disabled={locked}
          />
          <BoSelect
            id={`${id}-fi`}
            label="Final"
            info="Al mejor de cuántos mapas se juega la final."
            value={c.bo_final}
            onChange={(bo_final) => set({ bo_final })}
            disabled={locked}
          />
        </div>
        <div className={row}>
          <Check
            id={`${id}-th`}
            label="Partida por el 3.er puesto"
            info="Al mejor de cuántos mapas se juega la partida por el 3.er puesto."
            checked={!!c.third_place}
            onChange={(third_place) => set({ third_place })}
            disabled={locked}
          />
          {c.third_place && (
            <BoSelect
              id={`${id}-bt`}
              label="3.er puesto"
              info="Si se juega una partida entre los perdedores de las semifinales para definir el 3.er puesto."
              value={c.bo_third}
              onChange={(bo_third) => set({ bo_third })}
              disabled={locked}
            />
          )}
        </div>
      </>
    )
  if (template === "double")
    return (
      <>
        <div className={row}>
          <BoSelect
            id={`${id}-bo`}
            label="Rondas"
            info="Al mejor de cuántos mapas se juegan las rondas antes de la final."
            value={c.bo}
            onChange={(bo) => set({ bo })}
            disabled={locked}
          />
          <BoSelect
            id={`${id}-uf`}
            label="Final del upper"
            info="Al mejor de cuántos mapas se juega la final de la llave de ganadores."
            value={c.bo_upper_final}
            onChange={(bo_upper_final) => set({ bo_upper_final })}
            disabled={locked}
          />
          <BoSelect
            id={`${id}-lf`}
            label="Final del lower"
            info="Al mejor de cuántos mapas se juega la final de la llave de perdedores."
            value={c.bo_lower_final}
            onChange={(bo_lower_final) => set({ bo_lower_final })}
            disabled={locked}
          />
          <BoSelect
            id={`${id}-gf`}
            label="Gran final"
            info="Al mejor de cuántos mapas se juega la gran final, entre el ganador del upper y el del lower."
            value={c.bo_grand_final}
            onChange={(bo_grand_final) => set({ bo_grand_final })}
            disabled={locked}
          />
        </div>
        <Check
          id={`${id}-adv`}
          label="El que viene del upper empieza la gran final 1:0 (mapa de ventaja)"
          info="El ganador de la llave de ganadores no perdió ninguna serie: arranca la gran final con un mapa a favor."
          checked={!!c.advantage}
          onChange={(advantage) => set({ advantage })}
          disabled={locked}
        />
      </>
    )
  return (
    <>
      <div className={row}>
        <NumberSelect
          id={`${id}-g`}
          label="Grupos"
          info="En cuántos grupos se reparten los equipos. Dentro de cada grupo juegan todos contra todos."
          value={c.groups}
          options={[1, 2, 3, 4, 6, 8]}
          onChange={(groups) => set({ groups })}
          disabled={locked}
        />
        <NumberSelect
          id={`${id}-a`}
          label="Clasifican por grupo"
          info="Cuántos equipos de cada grupo pasan a los playoffs."
          value={c.advance}
          options={template === "groups_double" ? [2, 3] : [1, 2, 3, 4]}
          onChange={(advance) => set({ advance })}
          disabled={locked}
        />
        <BoSelect
          id={`${id}-bg`}
          label="Partidas del grupo"
          info="Al mejor de cuántos mapas se juegan las partidas de los grupos."
          value={c.bo_group}
          onChange={(bo_group) => set({ bo_group })}
          disabled={locked}
        />
      </div>
      {template === "groups" && (
        <Check
          id={`${id}-rr`}
          label="Ida y vuelta"
          info="Cada par de equipos se enfrenta dos veces en el grupo, en lugar de una."
          checked={!!c.double_rr}
          onChange={(double_rr) => set({ double_rr })}
          disabled={locked}
        />
      )}
      {playoffs}
    </>
  )
}

function Summary({
  template,
  config: c,
}: {
  template: Template
  config: EventConfig
}) {
  const steps: [string, string][] = []
  const kpis: [string | number, string][] = []
  if (template === "swiss") {
    const stages = c.stages ?? 1
    const size = c.size ?? 16
    const wins = c.wins ?? 3
    const adv = size / 2
    const m = swissMatches(size, wins)
    const po = adv - 1 + (c.playoffs?.third_place ? 1 : 0)
    kpis.push(
      [swissTeams(stages, size), "equipos"],
      [m.total * stages + po, "partidas"],
      [m.rounds, "rondas por etapa"]
    )
    for (let s = 1; s <= stages; s++)
      steps.push([
        `Etapa ${s} · ${size} equipos`,
        s === 1
          ? `Empiezan los ${size} sembrados más bajos. A ${wins} victorias o ${wins} derrotas: ${adv} pasan y ${adv} quedan afuera.`
          : `Los ${adv} que pasan de la etapa ${s - 1} contra los ${adv} que entran directo por siembra. ${adv} pasan.`,
      ])
    steps.push([
      `Playoffs · ${adv} equipos`,
      `Rondas en BO${c.playoffs?.bo ?? 3}, final en BO${c.playoffs?.bo_final ?? 3}${c.playoffs?.third_place ? ", y 3.er puesto" : ""}.`,
    ])
    steps.push([
      "",
      `BO${c.bo ?? 1} en las partidas comunes y BO${c.bo_decisive ?? 3} cuando un equipo puede clasificar o quedar eliminado. Los mejores sembrados entran a la etapa más avanzada.`,
    ])
  } else if (template === "single") {
    steps.push(
      [
        "Llave",
        `Rondas en BO${c.bo}, semifinales en BO${c.bo_semi}. Con equipos de menos, los mejores sembrados pasan con bye.`,
      ],
      [
        "Final",
        `BO${c.bo_final}${c.third_place ? `, y 3.er puesto en BO${c.bo_third}` : ""}.`,
      ]
    )
  } else if (template === "double") {
    steps.push(
      [
        "Upper y lower",
        `Rondas en BO${c.bo}. Quien pierde en el upper baja al lower; quien pierde en el lower queda afuera.`,
      ],
      [
        "Finales",
        `Final del upper en BO${c.bo_upper_final} y del lower en BO${c.bo_lower_final}.`,
      ],
      [
        "Gran final",
        `BO${c.bo_grand_final}${c.advantage ? ", y el que viene del upper empieza 1:0" : ""}.`,
      ]
    )
  } else {
    kpis.push(
      [c.groups ?? 2, "grupos"],
      [(c.groups ?? 2) * (c.advance ?? 2), "a playoffs"]
    )
    steps.push(
      [
        template === "groups"
          ? "Fase de grupos"
          : "Grupos de doble eliminación",
        template === "groups"
          ? `Todos contra todos${c.double_rr ? " ida y vuelta" : ""} en BO${c.bo_group}. Pasan ${c.advance} por grupo.`
          : `Cada grupo es una llave doble en BO${c.bo_group}. Pasan ${c.advance} por grupo.`,
      ],
      [
        `Playoffs`,
        `Rondas en BO${c.playoffs?.bo ?? 3}, final en BO${c.playoffs?.bo_final ?? 3}${c.playoffs?.third_place ? ", y 3.er puesto" : ""}.`,
      ]
    )
  }
  return (
    <div
      className="flex flex-col gap-3 rounded-xl bg-muted p-4"
      aria-live="polite"
    >
      <h3 className="text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">
        Cómo se juega
      </h3>
      {kpis.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {kpis.map(([v, l]) => (
            <div key={l} className="rounded-lg bg-card px-3 py-2">
              <div className="font-mono text-lg font-semibold">{v}</div>
              <div className="text-[11px] text-muted-foreground">{l}</div>
            </div>
          ))}
        </div>
      )}
      <ol className="flex flex-col gap-2.5">
        {steps.map(([t, d], i) => (
          <li key={i} className="flex flex-col gap-0.5 text-[13px]">
            {t && <span className="font-semibold">{t}</span>}
            <span className="text-muted-foreground">{d}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

type DraftValues = {
  mode: "live" | "turns"
  maxTeams: number
  /** Segundos en vivo, horas por turnos. */
  turn: number
  captainHours: number
  potSize: number
  /** Minutos en vivo, horas por turnos. */
  subs: number
  scheduled: string
}

const DRAFT_DEFAULTS: DraftValues = {
  mode: "live",
  maxTeams: 8,
  turn: 80,
  captainHours: 2,
  potSize: 3,
  subs: 5,
  scheduled: "",
}

/** Cómo se arman los equipos: inscripción de equipos (lo de siempre) o draft de capitanes. */
function DraftFields({
  game,
  value,
  onChange,
  subs,
  onSubs,
}: {
  game: Game
  value: DraftValues | null
  onChange: (v: DraftValues | null) => void
  /** `subs_max` del torneo: con draft, cuántos suplentes elige cada capitán. */
  subs: number
  onSubs: (n: number) => void
}) {
  const id = useId()
  // Aptos de hoy y el máximo recomendado (aptos ÷ 8: no todos se anotan).
  const reco = useQuery(draftEligibleOptions(game)).data
  const set = (patch: Partial<DraftValues>) =>
    value && onChange({ ...value, ...patch })
  return (
    <Card variant="outline" className="flex flex-col gap-4 p-4">
      <div className="flex flex-col gap-2">
        <span className="flex items-center gap-1 text-sm font-medium">
          Cómo se arman los equipos
          <InfoTip label="Para qué sirve: Cómo se arman los equipos">
            Inscripción de equipos: cada líder inscribe a su equipo. Draft de
            capitanes: se anotan los jugadores del ranking, los mejores son
            capitanes y arman los equipos eligiendo en serpiente.
          </InfoTip>
        </span>
        <div role="radiogroup" className="grid gap-2 sm:grid-cols-2">
          {(
            [
              [
                false,
                "Inscripción de equipos",
                "Cada líder inscribe su equipo.",
              ],
              [
                true,
                "Draft de capitanes",
                "Se anotan los jugadores del ranking; los mejores son capitanes y eligen en serpiente.",
              ],
            ] as const
          ).map(([on, title, desc]) => (
            <button
              key={title}
              type="button"
              role="radio"
              aria-checked={!!value === on}
              onClick={() =>
                onChange(
                  on
                    ? (value ?? {
                        ...DRAFT_DEFAULTS,
                        maxTeams: reco?.recommended ?? DRAFT_DEFAULTS.maxTeams,
                      })
                    : null
                )
              }
              className={cn(
                "rounded-xl border p-3 text-left transition-colors",
                !!value === on
                  ? "border-primary bg-primary/10"
                  : "hover:bg-muted/50"
              )}
            >
              <div className="text-sm font-semibold">{title}</div>
              <div className="text-xs text-muted-foreground">{desc}</div>
            </button>
          ))}
        </div>
      </div>
      {value && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Labeled
            id={`${id}-dmode`}
            label="Modo del draft"
            info="En vivo: todos eligen a la vez, con pocos segundos por turno. Por turnos: a cada capitán le llega un aviso y tiene horas para elegir."
          >
            <Select
              value={value.mode}
              onValueChange={(m) =>
                set(
                  m === "live"
                    ? { mode: "live", turn: 80, subs: 5 }
                    : { mode: "turns", turn: 4, subs: 12 }
                )
              }
            >
              <SelectTrigger id={`${id}-dmode`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="live">En vivo</SelectItem>
                <SelectItem value="turns">Por turnos</SelectItem>
              </SelectContent>
            </Select>
          </Labeled>
          <Labeled
            id={`${id}-dmax`}
            label="Máximo de equipos"
            info="Los equipos salen de anotados ÷ 5, hasta este número. Si no es potencia de 2 (2, 4, 8, 16), la llave completa con byes: los mejores sembrados pasan la primera ronda sin jugar. El recomendado es aptos ÷ 8, porque no todos los invitados se anotan."
            hint={
              reco ? (
                <>
                  Recomendado: <b>{reco.recommended}</b> ({reco.eligible} aptos
                  ÷ 8).{" "}
                  {value.maxTeams !== reco.recommended && (
                    <button
                      type="button"
                      className="text-primary underline-offset-2 hover:underline"
                      onClick={() => set({ maxTeams: reco.recommended })}
                    >
                      Usar
                    </button>
                  )}
                </>
              ) : (
                "Salen anotados ÷ 5, hasta este número."
              )
            }
          >
            <NumInput
              id={`${id}-dmax`}
              min={2}
              max={32}
              value={value.maxTeams}
              onChange={(v) => set({ maxTeams: v })}
            />
          </Labeled>
          <Labeled
            id={`${id}-dturn`}
            info="Cuánto tiempo tiene el capitán para elegir. Si se acaba, se elige uno al azar del bombo y sigue el siguiente."
            label={
              value.mode === "live" ? "Segundos por turno" : "Horas por turno"
            }
          >
            <NumInput
              id={`${id}-dturn`}
              min={value.mode === "live" ? 20 : 1}
              max={value.mode === "live" ? 600 : 48}
              value={value.turn}
              onChange={(v) => set({ turn: v })}
            />
          </Labeled>
          <Labeled
            id={`${id}-dcap`}
            label="Horas para aceptar ser capitán"
            info="Cuánto tiempo tiene cada capitán para aceptar. Si rechaza o no responde, sube el siguiente del puntaje."
          >
            <NumInput
              id={`${id}-dcap`}
              min={1}
              max={72}
              value={value.captainHours}
              onChange={(v) => set({ captainHours: v })}
            />
          </Labeled>
          <Labeled
            id={`${id}-dpot`}
            label="Por equipo en cada bombo"
            info="El tamaño de cada bombo: equipos × este número. Cada capitán elige siempre 2 de cada bombo; con más, tiene más de dónde elegir."
            hint="Hasta cuántos; nunca menos de 2."
          >
            <NumInput
              id={`${id}-dpot`}
              min={2}
              max={5}
              value={value.potSize}
              onChange={(v) => set({ potSize: v })}
            />
          </Labeled>
          <Labeled
            id={`${id}-dsubsn`}
            label="Suplentes que elige cada capitán"
            info="Al final del draft, cada capitán elige esta cantidad de suplentes entre los que nadie eligió. 0: no hay fase de suplentes."
            hint="Al final, entre los que nadie eligió. 0: sin fase de suplentes."
          >
            <NumInput
              id={`${id}-dsubsn`}
              min={0}
              max={4}
              value={subs}
              onChange={onSubs}
            />
          </Labeled>
          {subs > 0 && (
            <Labeled
              id={`${id}-dsubs`}
              info="Cuánto dura la fase de suplentes. No hay turnos: el primero que elige a un jugador se lo queda."
              label={
                value.mode === "live"
                  ? "Minutos de la fase de suplentes"
                  : "Horas de la fase de suplentes"
              }
            >
              <NumInput
                id={`${id}-dsubs`}
                min={1}
                max={value.mode === "live" ? 60 : 72}
                value={value.subs}
                onChange={(v) => set({ subs: v })}
              />
            </Labeled>
          )}
          {value.mode === "live" && (
            <Labeled
              id={`${id}-dsched`}
              label="Hora del draft"
              info="La hora anunciada del draft en vivo. Es informativa: lo empieza el organizador desde la pestaña Draft."
              hint="Informativa: lo inicia el organizador."
            >
              <Input
                id={`${id}-dsched`}
                type="datetime-local"
                min={toLocalInput(new Date().toISOString())}
                value={value.scheduled}
                onChange={(e) => set({ scheduled: e.target.value })}
              />
            </Labeled>
          )}
        </div>
      )}
    </Card>
  )
}
