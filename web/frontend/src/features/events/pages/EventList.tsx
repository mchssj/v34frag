import { useInfiniteQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"

import { Segmented } from "@/components/brand/Segmented"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import {
  boText,
  closesText,
  dateRange,
  draftCountText,
  prizeText,
  progressRatio,
  TEMPLATE_LABEL,
  type EventOrder,
  modeLabel,
} from "../lib/model"
import { gameLabel, useGame } from "@/features/shell/lib/game"
import { eventListOptions } from "../api/queries"
import type { EventSummary } from "../types"
import { EventMarks } from "../components/EventMarks"
import { EmptyBox, EventBanner, StatusChip } from "../components/ui"

export type ListFilter = "registration" | "in_progress" | "finished"

const FILTERS: { id: ListFilter | undefined; label: string }[] = [
  { id: undefined, label: "Todos" },
  { id: "registration", label: "Inscripciones" },
  { id: "in_progress", label: "En curso" },
  { id: "finished", label: "Terminados" },
]

const EMPTY: Record<ListFilter | "all", string> = {
  all: "Todavía no hay torneos.",
  registration: "No hay torneos con inscripciones abiertas.",
  in_progress: "No hay torneos en curso.",
  finished: "Todavía no terminó ningún torneo.",
}

const ORDERS: { value: EventOrder; label: string }[] = [
  { value: "desc", label: "Más recientes" },
  { value: "asc", label: "Más antiguos" },
]

/** Listado de torneos con el filtro segmentado y el orden por fecha. */
export function EventList({
  filter,
  onFilter,
  order = "desc",
  onOrder,
}: {
  filter: ListFilter | undefined
  onFilter: (f: ListFilter | undefined) => void
  order?: EventOrder
  onOrder?: (o: EventOrder) => void
}) {
  // La API filtra por estado y juego, ordena por fecha y pagina (de a 24): "Ver más" trae los siguientes.
  const game = useGame()
  const {
    data,
    isPending,
    error,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery(eventListOptions(filter, order, game))
  const events: EventSummary[] = data?.pages.flatMap((p) => p.items) ?? []

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-[-0.4px]">
            Torneos y copas
          </h1>
          <p className="text-sm text-pretty text-muted-foreground">
            Los torneos de {gameLabel(game)}: inscribe a tu equipo de ese juego,
            sigue la llave y revisa los campeones anteriores.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented<ListFilter | "all">
            label="Filtrar por estado"
            value={filter ?? "all"}
            options={FILTERS.map((f) => ({
              value: f.id ?? "all",
              label: f.label,
            }))}
            onChange={(v) => onFilter(v === "all" ? undefined : v)}
          />
          {onOrder && (
            <Segmented<EventOrder>
              label="Ordenar por fecha"
              value={order}
              options={ORDERS}
              onChange={onOrder}
            />
          )}
        </div>
      </div>

      {error ? (
        <EmptyBox>No se pudieron cargar los torneos.</EmptyBox>
      ) : isPending ? (
        <Grid>
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-[268px] rounded-hero" />
          ))}
        </Grid>
      ) : events.length === 0 ? (
        <EmptyBox>
          {EMPTY[filter ?? "all"].replace(/\.$/, ` de ${gameLabel(game)}.`)}
        </EmptyBox>
      ) : (
        <>
          <Grid>
            {events.map((e) => (
              <EventCard key={e.id} event={e} />
            ))}
          </Grid>
          {hasNextPage && (
            <Button
              variant="outline"
              className="self-center"
              disabled={isFetchingNextPage}
              onClick={() => void fetchNextPage()}
            >
              {isFetchingNextPage ? "Cargando…" : "Ver más torneos"}
            </Button>
          )}
        </>
      )}
    </div>
  )
}

function Grid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-4">
      {children}
    </div>
  )
}

function EventCard({ event }: { event: EventSummary }) {
  const foot = footOf(event)
  const bo = boText(event)

  return (
    <Card
      variant="outline"
      asChild
      className="flex flex-col overflow-hidden shadow-[0_1px_2px_rgb(0_0_0/.04)] transition-colors outline-none hover:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Link to="/events/$id" params={{ id: event.id }}>
        <EventBanner url={event.banner_url} className="h-[88px] border-b">
          <StatusChip
            status={event.status}
            draft={event.draft}
            className="absolute top-3 right-3"
          />
        </EventBanner>
        <div className="flex flex-col gap-2.5 px-4 py-3.5">
          <div className="flex flex-col gap-0.5">
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-base font-semibold">{event.name}</span>
              <EventMarks event={event} />
            </span>
            <span className="text-[13px] text-muted-foreground">
              {modeLabel(event.game_mode)} · {TEMPLATE_LABEL[event.template]}
              {bo && ` · ${bo}`}
            </span>
          </div>
          <dl className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex flex-col gap-0.5">
              <dt className="text-muted-foreground">Fechas</dt>
              <dd className="font-medium">
                {dateRange(event.starts_on, event.ends_on)}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-muted-foreground">Premio</dt>
              <dd className="font-medium">{prizeText(event)}</dd>
            </div>
          </dl>
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between gap-3 text-xs">
              <span className="text-muted-foreground">{foot.label}</span>
              <span className="truncate font-medium">{foot.value}</span>
            </div>
            <Progress
              value={Math.round(foot.ratio * 100)}
              aria-label={foot.label}
              className="rounded-[2px]"
            />
          </div>
        </div>
      </Link>
    </Card>
  )
}

/** Pie de la tarjeta según el estado: cupo, etapa actual o campeón. */
function footOf(e: EventSummary): {
  label: string
  value: string
  ratio: number
} {
  switch (e.status) {
    case "registration":
      // Con draft: los anotados (y los equipos, una vez cerrada la inscripción del draft).
      if (e.draft)
        return {
          label: e.draft.teams > 0 ? "Draft" : "Anotados",
          value: draftCountText(e.draft),
          ratio:
            e.draft.teams > 0
              ? 1
              : e.draft.max_teams
                ? Math.min(1, e.draft.signed_up / (e.draft.max_teams * 5))
                : 0,
        }
      return {
        label: `${e.max_teams ? "Cupo" : "Inscritos"}${e.registration_closes_at ? ` · ${closesText(e.registration_closes_at)}` : ""}`,
        value: e.max_teams ? `${e.teams}/${e.max_teams}` : `${e.teams}`,
        ratio: e.max_teams ? e.teams / e.max_teams : 0,
      }
    case "in_progress":
      return {
        label: "Etapa actual",
        value: e.current_stage ?? "Por definir",
        ratio: progressRatio(e.progress),
      }
    case "finished":
      return {
        label: "Campeón",
        value: e.champion?.name ?? "Sin campeón",
        ratio: 1,
      }
    case "cancelled":
      return { label: "Estado", value: "Cancelado", ratio: 0 }
  }
}
