import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { cn } from "cn"
import { PlusIcon } from "lucide-react"
import { useEffect, useId, useState } from "react"

import { errorMessage } from "@/api/errors"
import { InfoTip } from "@/components/brand/InfoTip"
import { FilterChips } from "@/components/brand/FilterChips"
import { HEAD_CELL as headCell } from "@/components/data-table/DataTable"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { fmtDate, fmtDateTime } from "@/features/admin/lib/format"
import {
  Dot,
  EmptyState,
  PanelSection,
  QueryError,
  SaveBar,
  TableBox,
} from "@/features/admin/components/ui"
import {
  REQUIRED_KEY,
  removeRequiredList,
  playerRequiredOptions,
  requiredAccountsOptions,
  requiredConfigOptions,
  requiredPreviewOptions,
  requiredSearchOptions,
  setRequired,
  setRequiredList,
  type AcRequiredAccount,
  type AcRequiredList,
  type AcRequiredReason,
  type AcRequiredSettings,
  type AcRequiredSummary,
  type AcWho,
} from "@/features/anticheat/queries"

// Administración › Anticheat › Quién lo necesita (plan docs/bitacora/2026-11-28-anticheat-por-riesgo, replanteo 163).
// Lo que importa (Daniel, 2026-11-28): que se entienda de un vistazo si el anticheat es obligatorio y para quiénes.

const WHO: Record<
  AcWho,
  { title: string; help: string; pill: string; tone: "muted" | "warn" | "win" }
> = {
  none: {
    title: "Nadie",
    help: "Se juega sin el anticheat. Quien lo abre igual queda protegido.",
    pill: "No es obligatorio",
    tone: "muted",
  },
  all: {
    title: "Todos",
    help: "Todos tienen que tenerlo abierto, menos las cuentas de Nunca se le pide.",
    pill: "Obligatorio para todos",
    tone: "warn",
  },
  risk: {
    title: "Solo las cuentas en riesgo",
    help: "Las cuentas nuevas, las que comparten IP con un baneado y las de Siempre se le pide.",
    pill: "Obligatorio para algunas cuentas",
    tone: "win",
  },
}
const WHO_ORDER: AcWho[] = ["none", "all", "risk"]

export const REASONS: Record<AcRequiredReason, string> = {
  manual: "Siempre se le pide",
  all: "Todos",
  few_matches: "Cuenta nueva",
  banned_ip: "Comparte IP con un baneado",
  ip_exception: "Excepción a un baneo por IP",
}

const cuentas = (n: number) => (n === 1 ? "1 cuenta" : `${n} cuentas`)

/** Lista en castellano: "a", "a y b", "a, b y c". */
function joinEs(parts: string[]): string {
  if (parts.length <= 1) return parts[0] ?? ""
  return `${parts.slice(0, -1).join(", ")} y ${parts[parts.length - 1]}`
}

/** La frase de estado: si es obligatorio y para quiénes, con los números. */
export function requiredSentence(
  s: AcRequiredSettings,
  n: AcRequiredSummary
): string {
  const exempt =
    n.exempt_list > 0
      ? ` ${n.exempt_list === 1 ? "1 cuenta está" : `${n.exempt_list} cuentas están`} en Nunca se le pide.`
      : ""
  if (s.who === "none")
    return "Nadie tiene que usar el anticheat. Se juega sin él, y quien lo abre igual queda protegido."
  if (s.who === "all")
    return `Todos tienen que usar el anticheat: ${n.required} de las ${n.active} cuentas activas.${exempt}`
  const parts: string[] = []
  if (s.min_matches > 0)
    parts.push(
      `${cuentas(n.few_matches)} con menos de ${s.min_matches} partidas`
    )
  if (s.ip_enabled) parts.push(`${n.banned_ip} que comparten IP con un baneado`)
  parts.push(`${n.manual} en Siempre se le pide`)
  return `El anticheat es obligatorio para ${n.required} de las ${n.active} cuentas activas: ${joinEs(parts)}.${exempt}`
}

const same = (a: AcRequiredSettings, b: AcRequiredSettings) =>
  a.who === b.who &&
  a.min_matches === b.min_matches &&
  a.ip_enabled === b.ip_enabled &&
  a.ip_days === b.ip_days

export function RequiredTab() {
  const config = useQuery(requiredConfigOptions())
  if (config.isError)
    return (
      <QueryError error={config.error} onRetry={() => void config.refetch()} />
    )
  if (config.isPending) return <Skeleton className="h-64 w-full" />
  return (
    <div className="flex flex-col gap-4">
      <Settings
        key={JSON.stringify(config.data)}
        saved={config.data}
        summary={config.data.summary}
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <ListBox kind="require" />
        <ListBox kind="exempt" />
      </div>
      <RequiredAccounts on={config.data.who !== "none"} />
    </div>
  )
}

function Settings({
  saved,
  summary,
}: {
  saved: AcRequiredSettings
  summary: AcRequiredSummary
}) {
  const qc = useQueryClient()
  const initial: AcRequiredSettings = {
    who: saved.who,
    min_matches: saved.min_matches,
    ip_enabled: saved.ip_enabled,
    ip_days: saved.ip_days,
  }
  const [d, setD] = useState<AcRequiredSettings>(initial)
  // El 0 de partidas es "apagado": se recuerda el último número para cuando se vuelve a prender.
  const [lastMin, setLastMin] = useState(
    saved.min_matches > 0 ? saved.min_matches : 10
  )
  const [confirm, setConfirm] = useState(false)
  const dirty = !same(d, initial)
  const preview = useQuery({
    ...requiredPreviewOptions(d, dirty),
    placeholderData: keepPreviousData,
  })
  const save = useMutation({
    mutationFn: () => setRequired(d),
    onSuccess: () => {
      setConfirm(false)
      void qc.invalidateQueries({ queryKey: REQUIRED_KEY })
      void qc.invalidateQueries({ queryKey: ["admin", "anticheat", "servers"] })
      void qc.invalidateQueries({ queryKey: ["mm"] })
    },
  })
  const next = preview.data
  const delta = next ? next.required - summary.required : 0
  // Un cambio grande (o apagarlo) se confirma: el número cambia a quién deja entrar la cola.
  const big = d.who !== initial.who || Math.abs(delta) >= 20
  const w = WHO[saved.who]
  const id = useId()
  return (
    <>
      <section
        aria-label="Estado"
        className={cn(
          "flex flex-col gap-2 rounded-xl border p-5",
          saved.who === "none" ? "bg-card" : "border-primary/40 bg-primary/5"
        )}
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1 text-[13px] font-semibold">
            <Dot tone={w.tone} />
            {w.pill}
          </span>
          <span className="text-xs text-muted-foreground">
            Ahora · cuentas activas en los últimos {summary.active_days} días
          </span>
        </div>
        <p className="text-lg leading-snug font-semibold text-balance">
          {requiredSentence(saved, summary)}
        </p>
        {saved.who !== "none" && (
          <p className="text-sm text-muted-foreground">
            De ellas, {summary.linked} ya tienen el agente vinculado y{" "}
            {summary.required - summary.linked} todavía no: hasta vincularlo, no
            entran a la cola y los servidores los expulsan.
          </p>
        )}
      </section>

      <PanelSection title="¿A quién se le exige el anticheat?">
        <p className="text-xs text-muted-foreground">
          Vale para la cola del matchmaking y para los servidores, que lo toman
          en la próxima revisión de cada jugador (al entrar y cada minuto).
          AC-3, AC-4 y AC-5 expulsan siempre, a todos. "Abrir mixes" deja jugar
          sin el anticheat mientras dure.
        </p>
        <div
          role="radiogroup"
          aria-label="A quién se le exige"
          className="grid gap-2.5 md:grid-cols-3"
        >
          {WHO_ORDER.map((k) => {
            const on = d.who === k
            return (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setD((x) => ({ ...x, who: k }))}
                className={cn(
                  "flex items-start gap-3 rounded-xl border bg-card p-4 text-left transition-colors hover:bg-muted",
                  on && "border-primary ring-1 ring-primary"
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border-2",
                    on ? "border-primary" : "border-muted-foreground"
                  )}
                >
                  {on && <span className="size-2 rounded-full bg-primary" />}
                </span>
                <span className="flex flex-col gap-1">
                  <span className="font-semibold">{WHO[k].title}</span>
                  <span className="text-xs text-muted-foreground">
                    {WHO[k].help}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
        {d.who === "risk" && (
          <div className="flex flex-col divide-y rounded-xl border bg-card">
            <div className="flex flex-wrap items-center gap-4 p-4">
              <Switch
                aria-label="Cuentas nuevas"
                checked={d.min_matches > 0}
                onCheckedChange={(v) =>
                  setD((x) => ({ ...x, min_matches: v ? lastMin : 0 }))
                }
              />
              <div
                className={cn(
                  "flex flex-1 flex-col gap-1",
                  d.min_matches === 0 && "opacity-60"
                )}
              >
                <label htmlFor={`${id}-n`} className="flex items-center gap-1.5 font-medium">
                  Cuentas nuevas
                  <InfoTip>Aplica el requisito a las cuentas que todavía no alcanzaron el mínimo de partidas jugadas. El número de abajo define cuántas partidas deben completar.</InfoTip>
                </label>
                <span className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  Hasta completar
                  <Input
                    id={`${id}-n`}
                    type="number"
                    min={1}
                    max={500}
                    disabled={d.min_matches === 0}
                    value={d.min_matches === 0 ? lastMin : d.min_matches}
                    onChange={(e) => {
                      const v = Math.max(
                        1,
                        Math.min(500, Number(e.target.value) || 1)
                      )
                      setLastMin(v)
                      setD((x) => ({ ...x, min_matches: v }))
                    }}
                    className="h-8 w-20"
                  />
                  partidas. Cuentan las de todos los SteamID de la ficha.
                </span>
              </div>
              <span className="text-sm text-muted-foreground tabular-nums">
                {d.min_matches === 0
                  ? "Apagado"
                  : next && dirty
                    ? cuentas(next.few_matches)
                    : cuentas(summary.few_matches)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4 p-4">
              <Switch
                aria-label="Comparten IP con un baneado"
                checked={d.ip_enabled}
                onCheckedChange={(v) => setD((x) => ({ ...x, ip_enabled: v }))}
              />
              <div
                className={cn(
                  "flex flex-1 flex-col gap-1",
                  !d.ip_enabled && "opacity-60"
                )}
              >
                <label htmlFor={`${id}-d`} className="flex items-center gap-1.5 font-medium">
                  Comparten IP con un baneado
                  <InfoTip>Aplica el requisito a cuentas que compartieron una IP con una ficha que tuvo un baneo activo dentro del período indicado.</InfoTip>
                </label>
                <span className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  La misma IP que una ficha con un baneo activo, en los últimos
                  <Input
                    id={`${id}-d`}
                    type="number"
                    min={1}
                    max={90}
                    disabled={!d.ip_enabled}
                    value={d.ip_days}
                    onChange={(e) =>
                      setD((x) => ({
                        ...x,
                        ip_days: Math.max(
                          1,
                          Math.min(90, Number(e.target.value) || 1)
                        ),
                      }))
                    }
                    className="h-8 w-20"
                  />
                  días. También las que tienen una excepción a un baneo por IP.
                </span>
              </div>
              <span className="text-sm text-muted-foreground tabular-nums">
                {!d.ip_enabled
                  ? "Apagado"
                  : next && dirty
                    ? cuentas(next.banned_ip)
                    : cuentas(summary.banned_ip)}
              </span>
            </div>
          </div>
        )}
        {save.isError && (
          <Alert variant="destructive">
            <AlertDescription>{errorMessage(save.error)}</AlertDescription>
          </Alert>
        )}
      </PanelSection>

      {dirty && (
        <SaveBar
          title={
            next
              ? `Con estos cambios: ${d.who === "none" ? "nadie lo necesita" : `${cuentas(next.required)} lo necesitan`} (hoy: ${
                  saved.who === "none" ? "nadie" : summary.required
                })`
              : "Calculando…"
          }
          hint={
            next ? requiredSentence(d, next) : "Contando las cuentas activas."
          }
          error={preview.isError}
          pending={save.isPending}
          disabled={!next}
          onDiscard={() => setD(initial)}
          onSave={() => (big ? setConfirm(true) : save.mutate())}
        />
      )}

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              ¿Guardar a quién se le exige el anticheat?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {next ? requiredSentence(d, next) : ""} Llega a la cola en el
              momento y a los servidores en menos de un minuto.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={save.isPending}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={save.isPending}
              onClick={() => save.mutate()}
            >
              Guardar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

const LISTS: Record<AcRequiredList, { title: string; help: string }> = {
  require: {
    title: "Siempre se le pide",
    help: "Aunque tenga partidas y ninguna IP en común con un baneado.",
  },
  exempt: {
    title: "Nunca se le pide",
    help: "Aunque sea nueva, comparta IP o esté elegido Todos. AC-3, AC-4 y AC-5 la expulsan igual.",
  },
}

function ListBox({ kind }: { kind: AcRequiredList }) {
  const qc = useQueryClient()
  const [page, setPage] = useState(1)
  const [adding, setAdding] = useState(false)
  const list = useQuery({
    ...requiredAccountsOptions({
      list: kind,
      activeDays: 0,
      sort: "nick",
      order: "asc",
      page,
      per: 10,
    }),
    placeholderData: keepPreviousData,
  })
  const remove = useMutation({
    mutationFn: (userId: string) => removeRequiredList(userId),
    onSuccess: () => void qc.invalidateQueries({ queryKey: REQUIRED_KEY }),
  })
  const pages = list.data
    ? Math.max(1, Math.ceil(list.data.total / list.data.per))
    : 1
  return (
    <section
      aria-label={LISTS[kind].title}
      className="flex flex-col gap-3 rounded-xl border bg-card p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-sm font-semibold">
            {LISTS[kind].title}{" "}
            {list.data && (
              <span className="font-normal text-muted-foreground">
                {list.data.total}
              </span>
            )}
          </h3>
          <p className="text-xs text-muted-foreground">{LISTS[kind].help}</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setAdding(true)}>
          <PlusIcon aria-hidden />
          Agregar cuenta
        </Button>
      </div>
      {list.isError ? (
        <QueryError error={list.error} onRetry={() => void list.refetch()} />
      ) : list.isPending ? (
        <Skeleton className="h-16 w-full" />
      ) : list.data.items.length === 0 ? (
        <p className="border-t pt-3 text-sm text-muted-foreground">
          No hay cuentas en esta lista.
        </p>
      ) : (
        <ul className="flex flex-col">
          {list.data.items.map((a) => (
            <li
              key={a.user_id}
              className="flex items-center gap-3 border-t py-2.5"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate font-medium">{a.nick}</span>
                {a.note && (
                  <span className="text-sm text-muted-foreground">
                    {a.note}
                  </span>
                )}
                <span className="text-xs text-muted-foreground">
                  {a.created_by ? `Agregada por ${a.created_by}` : "Agregada"}
                  {a.list_at ? ` el ${fmtDate(a.list_at)}` : ""} ·{" "}
                  {a.expires_at
                    ? `hasta el ${fmtDate(a.expires_at)}`
                    : "sin vencimiento"}
                </span>
              </span>
              <Button
                variant="ghost"
                size="sm"
                disabled={remove.isPending}
                onClick={() => remove.mutate(a.user_id)}
                aria-label={`Quitar a ${a.nick} de ${LISTS[kind].title}`}
              >
                Quitar
              </Button>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && <Pager page={page} pages={pages} onPage={setPage} />}
      {remove.isError && (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage(remove.error)}</AlertDescription>
        </Alert>
      )}
      <AddDialog open={adding} kind={kind} onClose={() => setAdding(false)} />
    </section>
  )
}

const EXPIRES: { value: string; label: string; days: number | null }[] = [
  { value: "never", label: "Sin vencimiento", days: null },
  { value: "7", label: "7 días", days: 7 },
  { value: "30", label: "30 días", days: 30 },
  { value: "90", label: "90 días", days: 90 },
]

/** Agregar una cuenta a una lista (o moverla, si está en la otra). */
export function AddDialog({
  open,
  kind: initialKind,
  onClose,
  preset,
}: {
  open: boolean
  kind: AcRequiredList
  onClose: () => void
  /** Desde la lista o la ficha: la cuenta ya elegida. */
  preset?: { user_id: string; nick: string }
}) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        {/* Se arma de cero cada vez que se abre. */}
        {open && (
          <AddForm
            initialKind={initialKind}
            preset={preset}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function AddForm({
  initialKind,
  preset,
  onClose,
}: {
  initialKind: AcRequiredList
  preset?: { user_id: string; nick: string }
  onClose: () => void
}) {
  const qc = useQueryClient()
  const id = useId()
  const [kind, setKind] = useState<AcRequiredList>(initialKind)
  const [q, setQ] = useState("")
  const [debounced, setDebounced] = useState("")
  const [picked, setPicked] = useState<{
    user_id: string
    nick: string
  } | null>(preset ?? null)
  const [note, setNote] = useState("")
  const [expires, setExpires] = useState("never")
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250)
    return () => clearTimeout(t)
  }, [q])
  const search = useQuery(requiredSearchOptions(debounced))
  const add = useMutation({
    mutationFn: () => {
      const days = EXPIRES.find((e) => e.value === expires)?.days ?? null
      return setRequiredList(picked!.user_id, {
        kind,
        ...(note.trim() ? { note: note.trim() } : {}),
        expires_at: days
          ? new Date(Date.now() + days * 86_400_000).toISOString()
          : null,
      })
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: REQUIRED_KEY })
      onClose()
    },
  })
  return (
    <>
      <DialogHeader>
        <DialogTitle>Agregar cuenta</DialogTitle>
        <DialogDescription>
          Una cuenta está en una lista o en la otra. Si ya está en la otra, se
          mueve.
        </DialogDescription>
      </DialogHeader>
      <div
        role="radiogroup"
        aria-label="Lista"
        className="grid grid-cols-2 gap-2"
      >
        {(["require", "exempt"] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={kind === k}
            onClick={() => setKind(k)}
            className={cn(
              "flex flex-col gap-0.5 rounded-lg border p-3 text-left transition-colors hover:bg-muted",
              kind === k && "border-primary ring-1 ring-primary"
            )}
          >
            <span className="font-semibold">{LISTS[k].title}</span>
            <span className="text-xs text-muted-foreground">
              {k === "require"
                ? "Aunque no sea nueva ni comparta IP"
                : "Aunque sea nueva, comparta IP o esté Todos"}
            </span>
          </button>
        ))}
      </div>
      {picked ? (
        <div className="flex items-center gap-2 rounded-lg border px-3 py-2">
          <span className="flex-1 font-medium">{picked.nick}</span>
          {!preset && (
            <Button variant="ghost" size="sm" onClick={() => setPicked(null)}>
              Cambiar
            </Button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-q`} className="flex items-center gap-1.5 text-sm font-medium">
            Cuenta
            <InfoTip>Busca la cuenta que quieres agregar manualmente a la lista seleccionada, por nick, correo o SteamID.</InfoTip>
          </label>
          <Input
            id={`${id}-q`}
            type="search"
            autoComplete="off"
            placeholder="Nick, correo o SteamID"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          {debounced.length >= 2 &&
            (search.isPending ? (
              <Skeleton className="h-10 w-full" />
            ) : search.isError ? (
              <QueryError
                error={search.error}
                onRetry={() => void search.refetch()}
              />
            ) : search.data.items.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No hay cuentas con eso.
              </p>
            ) : (
              <ul
                aria-label="Resultados"
                className="flex flex-col overflow-hidden rounded-lg border"
              >
                {search.data.items.map((r) => (
                  <li key={r.user_id} className="border-t first:border-t-0">
                    <button
                      type="button"
                      onClick={() =>
                        setPicked({ user_id: r.user_id, nick: r.nick })
                      }
                      className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-muted"
                    >
                      <span className="font-medium">{r.nick}</span>
                      <span className="text-xs text-muted-foreground">
                        {r.matches} partidas ·{" "}
                        {r.linked ? "con agente" : "sin agente"}
                        {r.list ? ` · en ${LISTS[r.list].title}` : ""}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ))}
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-note`} className="flex items-center gap-1.5 text-sm font-medium">
          Nota
          <InfoTip>Motivo interno para el staff. No se muestra al jugador.</InfoTip>
        </label>
        <Textarea
          id={`${id}-note`}
          rows={2}
          maxLength={300}
          placeholder="Por qué (la ve solo el staff)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <span id={`${id}-exp`} className="flex items-center gap-1.5 text-sm font-medium">
          Hasta
          <InfoTip>Fecha o duración durante la que se mantiene esta excepción o requisito manual.</InfoTip>
        </span>
        <Select value={expires} onValueChange={setExpires}>
          <SelectTrigger aria-labelledby={`${id}-exp`} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {EXPIRES.map((e) => (
              <SelectItem key={e.value} value={e.value}>
                {e.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {add.isError && (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage(add.error)}</AlertDescription>
        </Alert>
      )}
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancelar
        </Button>
        <Button
          disabled={!picked || add.isPending}
          onClick={() => add.mutate()}
        >
          Agregar a {LISTS[kind].title}
        </Button>
      </DialogFooter>
    </>
  )
}

function reasonLabel(a: AcRequiredAccount, r: AcRequiredReason): string {
  if (r === "few_matches" && a.matches_left)
    return `Cuenta nueva · le faltan ${a.matches_left}`
  return REASONS[r]
}

const ACTIVE: { value: string; label: string }[] = [
  { value: "30", label: "Últimos 30 días" },
  { value: "7", label: "Últimos 7 días" },
  { value: "0", label: "Todas" },
]

function RequiredAccounts({ on }: { on: boolean }) {
  const [reason, setReason] = useState<AcRequiredReason | undefined>(undefined)
  const [linked, setLinked] = useState<"all" | "yes" | "no">("all")
  const [active, setActive] = useState("30")
  const [q, setQ] = useState("")
  const [debounced, setDebounced] = useState("")
  const [sort, setSort] = useState<"nick" | "matches" | "last_active">("nick")
  const [page, setPage] = useState(1)
  const [exempting, setExempting] = useState<{
    user_id: string
    nick: string
  } | null>(null)
  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(q.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(t)
  }, [q])
  const list = useQuery({
    ...requiredAccountsOptions({
      reason,
      linked: linked === "all" ? undefined : linked === "yes",
      q: debounced || undefined,
      activeDays: Number(active),
      sort,
      order: sort === "last_active" ? "desc" : "asc",
      page,
    }),
    placeholderData: keepPreviousData,
  })
  const pages = list.data
    ? Math.max(1, Math.ceil(list.data.total / list.data.per))
    : 1
  const id = useId()
  return (
    <PanelSection
      title="Cuentas que lo necesitan"
      aside={
        list.data && (
          <span className="text-xs text-muted-foreground">
            {cuentas(list.data.total)}
          </span>
        )
      }
    >
      <p className="text-xs text-muted-foreground">
        Con lo guardado. Las de Nunca se le pide no aparecen. Un SteamID sin
        cuenta lo necesita siempre.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-q`} className="text-xs text-muted-foreground">
            Buscar
          </label>
          <Input
            id={`${id}-q`}
            type="search"
            placeholder="Nick o correo"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="h-9 w-52"
          />
        </div>
        <LabeledSelect
          label="Activas en"
          value={active}
          options={ACTIVE}
          onChange={(v) => {
            setActive(v)
            setPage(1)
          }}
        />
        <LabeledSelect
          label="Agente"
          value={linked}
          options={[
            { value: "all", label: "Todos" },
            { value: "yes", label: "Vinculado" },
            { value: "no", label: "Sin vincular" },
          ]}
          onChange={(v) => {
            setLinked(v as typeof linked)
            setPage(1)
          }}
        />
        <LabeledSelect
          label="Orden"
          value={sort}
          options={[
            { value: "nick", label: "Nick" },
            { value: "matches", label: "Menos partidas" },
            { value: "last_active", label: "Última actividad" },
          ]}
          onChange={(v) => {
            setSort(v as typeof sort)
            setPage(1)
          }}
        />
      </div>
      <FilterChips
        label="Motivo"
        value={reason}
        onChange={(v) => {
          setReason(v)
          setPage(1)
        }}
        options={[
          { value: undefined, label: "Todos los motivos" },
          { value: "few_matches", label: REASONS.few_matches },
          { value: "banned_ip", label: REASONS.banned_ip },
          { value: "ip_exception", label: REASONS.ip_exception },
          { value: "manual", label: REASONS.manual },
        ]}
      />
      {!on ? (
        <EmptyState>
          Nadie tiene que usar el anticheat: "A quién se le exige" está en
          Nadie.
        </EmptyState>
      ) : list.isError ? (
        <QueryError error={list.error} onRetry={() => void list.refetch()} />
      ) : list.isPending ? (
        <Skeleton className="h-40 w-full" />
      ) : list.data.items.length === 0 ? (
        <EmptyState>Ninguna cuenta lo necesita con este filtro.</EmptyState>
      ) : (
        <TableBox>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className={headCell}>Nick</TableHead>
                  <TableHead className={headCell}>Por qué</TableHead>
                  <TableHead className={headCell}>Partidas</TableHead>
                  <TableHead className={headCell}>Agente</TableHead>
                  <TableHead className={headCell}>Última actividad</TableHead>
                  <TableHead className={headCell}>
                    <span className="sr-only">Acciones</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.data.items.map((a) => (
                  <TableRow key={a.user_id}>
                    <TableCell className="font-medium">{a.nick}</TableCell>
                    <TableCell>
                      <span className="flex flex-wrap gap-1.5">
                        {a.reasons.map((r) => (
                          <span
                            key={r}
                            className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium"
                          >
                            {reasonLabel(a, r)}
                          </span>
                        ))}
                      </span>
                    </TableCell>
                    <TableCell className="tabular-nums">{a.matches}</TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-2">
                        <Dot tone={a.linked ? "win" : "muted"} />
                        {a.linked ? "Vinculado" : "Sin vincular"}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {a.last_active ? fmtDateTime(a.last_active) : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setExempting({ user_id: a.user_id, nick: a.nick })
                        }
                        aria-label={`Poner a ${a.nick} en Nunca se le pide`}
                      >
                        Nunca se le pide
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TableBox>
      )}
      {on && pages > 1 && <Pager page={page} pages={pages} onPage={setPage} />}
      <AddDialog
        open={exempting !== null}
        kind="exempt"
        preset={exempting ?? undefined}
        onClose={() => setExempting(null)}
      />
    </PanelSection>
  )
}

function LabeledSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (v: string) => void
}) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1">
      <span id={id} className="text-xs text-muted-foreground">
        {label}
      </span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-labelledby={id} className="h-9 w-[170px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

export function Pager({
  page,
  pages,
  onPage,
}: {
  page: number
  pages: number
  onPage: (p: number) => void
}) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <Button
        variant="outline"
        size="sm"
        disabled={page <= 1}
        onClick={() => onPage(page - 1)}
      >
        Anterior
      </Button>
      <span className="text-muted-foreground">
        Página {page} de {pages}
      </span>
      <Button
        variant="outline"
        size="sm"
        disabled={page >= pages}
        onClick={() => onPage(page + 1)}
      >
        Siguiente
      </Button>
    </div>
  )
}

/** Ficha del jugador (Administración › Jugadores): si su cuenta necesita el anticheat y por qué, con las dos listas. */
export function PlayerRequired({ playerId }: { playerId: string }) {
  const qc = useQueryClient()
  const [adding, setAdding] = useState<AcRequiredList | null>(null)
  const r = useQuery(playerRequiredOptions(playerId))
  const remove = useMutation({
    mutationFn: (userId: string) => removeRequiredList(userId),
    onSuccess: () => void qc.invalidateQueries({ queryKey: REQUIRED_KEY }),
  })
  if (r.isError)
    return <QueryError error={r.error} onRetry={() => void r.refetch()} />
  if (r.isPending) return <Skeleton className="h-14 w-full" />
  const p = r.data
  if (!p.has_account || !p.user_id) return null
  const why = (p.reasons ?? [])
    .map((x) =>
      x === "few_matches" && p.matches_left
        ? `cuenta nueva, le faltan ${p.matches_left} partidas`
        : REASONS[x].toLowerCase()
    )
    .join(", ")
  const text = !p.on
    ? "No: nadie tiene que usar el anticheat"
    : p.required
      ? `Sí: ${why}`
      : p.list === "exempt"
        ? "No: está en Nunca se le pide"
        : "No"
  const preset = { user_id: p.user_id, nick: "esta cuenta" }
  return (
    <PanelSection title="Anticheat">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3 py-2.5">
        <span className="flex flex-col gap-0.5">
          <span className="text-xs text-muted-foreground">
            Necesita el anticheat
          </span>
          <span className="font-semibold">{text}</span>
          <span className="text-xs text-muted-foreground">
            Agente: {p.linked ? "vinculado" : "sin vincular"}
            {p.list && (
              <>
                {" "}
                · en {LISTS[p.list].title}
                {p.note ? `: "${p.note}"` : ""} ·{" "}
                {p.expires_at
                  ? `hasta el ${fmtDate(p.expires_at)}`
                  : "sin vencimiento"}
              </>
            )}
          </span>
        </span>
        <span className="flex flex-wrap gap-2">
          {p.list ? (
            <Button
              variant="outline"
              size="sm"
              disabled={remove.isPending}
              onClick={() => remove.mutate(p.user_id!)}
            >
              Quitar de la lista
            </Button>
          ) : (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAdding("require")}
              >
                Siempre se le pide
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAdding("exempt")}
              >
                Nunca se le pide
              </Button>
            </>
          )}
        </span>
      </div>
      <AddDialog
        open={adding !== null}
        kind={adding ?? "require"}
        preset={preset}
        onClose={() => setAdding(null)}
      />
    </PanelSection>
  )
}
