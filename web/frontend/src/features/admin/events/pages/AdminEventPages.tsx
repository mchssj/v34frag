import { useQuery } from "@tanstack/react-query"
import { modeLabel } from "@/features/events/lib/model"
import { gameLabel } from "@/features/shell/lib/game"
import { Link, useNavigate } from "@tanstack/react-router"
import { BackButton } from "@/components/brand/BackButton"
import { toast } from "sonner"
import { z } from "zod"

import {
  canCreateDraftEvent,
  canCreateEvent,
  canCreateHistoricEvent,
  canReviewEvents,
  eventApprover,
} from "@/auth/permissions"
import { useMe } from "@/auth/queries"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { eventDetailOptions } from "@/features/events/api/queries"
import { draftStateOptions } from "@/features/events/api/draft"
import { AdminHeader, AdminTabs, QueryError } from "../../components/ui"
import { useCreateEvent } from "../api/queries"
import { EventForm } from "../components/EventForm"
import {
  ConfigTab,
  RegistrationsTab,
  SummaryTab,
} from "../components/ManageTabs"
import { MatchesTab } from "../components/MatchesTab"
import { SeedingTab } from "../components/SeedingTab"
import { EventMarks } from "@/features/events/components/EventMarks"
import { DraftAdmin } from "@/features/events/components/DraftTab"
import { ReviewPanel } from "../components/ReviewPanel"
import { STATUS_LABEL, TEMPLATE_LABEL } from "../lib/model"

/** Crear un torneo (normal o histórico): el formulario y, al guardar, a gestionarlo. */
export function AdminEventNewPage({
  historic = false,
}: {
  historic?: boolean
}) {
  const create = useCreateEvent()
  const navigate = useNavigate()
  const role = useMe().data?.role
  if (!role) return <Skeleton className="h-96 rounded-xl" />
  const normal = canCreateEvent(role)
  const kinds = !normal
    ? "historic-only"
    : canCreateHistoricEvent(role)
      ? "both"
      : "normal-only"
  // Lo que crea un organizador espera a un admin o moderador; lo de un moderador, a un admin (replanteo 84).
  const approver = eventApprover(role)
  const needsApproval = approver !== "none"
  return (
    <section className="flex flex-col gap-5">
      <BackLink />
      <AdminHeader
        title={historic || !normal ? "Subir torneo histórico" : "Crear torneo"}
        subtitle={
          historic || !normal
            ? "El registro de un torneo que ya se jugó: el formato, después los equipos y cómo terminó cada partida."
            : "Formato primero: a la derecha, el resumen de cómo se va a jugar. Después se abren las inscripciones y se gestiona desde su página."
        }
      />
      <EventForm
        initial={{ historic: historic || !normal }}
        kinds={kinds}
        canTesting={canReviewEvents(role)}
        canDraft={canCreateDraftEvent(role)}
        approver={approver}
        submitLabel={(h) =>
          needsApproval
            ? "Crear y enviar a aprobación"
            : h
              ? "Crear torneo histórico"
              : "Crear torneo"
        }
        pending={create.isPending}
        error={create.error}
        onCancel={() => void navigate({ to: "/admin/events" })}
        onSubmit={(v) =>
          create.mutate(v, {
            onSuccess: ({ id }) => {
              toast.success(
                needsApproval
                  ? "Torneo creado: queda pendiente de aprobación."
                  : v.historic
                    ? "Torneo histórico creado: ahora carga los equipos."
                    : v.testing
                      ? "Torneo creado en testing: solo lo ve el staff y no se invita a nadie hasta sacarlo de testing."
                      : v.team_source === "draft"
                        ? "Torneo creado: la inscripción del draft está abierta y les llega la invitación a los del ranking."
                        : "Torneo creado: las inscripciones están abiertas."
              )
              void navigate({
                to: "/admin/events/$id",
                params: { id },
                search: v.historic ? { tab: "regs" } : {},
              })
            },
          })
        }
      />
    </section>
  )
}

export const MANAGE_TABS = [
  "summary",
  "draft",
  "regs",
  "seed",
  "matches",
  "config",
] as const
export type ManageTab = (typeof MANAGE_TABS)[number]
export const adminEventSearch = z.object({
  tab: z.enum(MANAGE_TABS).optional().catch(undefined),
})

/** Gestionar un torneo: Resumen, Inscripciones, Siembra, Partidas y Configuración. */
export function AdminEventPage({
  id,
  tab,
  onTab,
}: {
  id: string
  tab: ManageTab | undefined
  onTab: (t: ManageTab) => void
}) {
  const detail = useQuery(eventDetailOptions(id))
  const draft = useQuery({
    ...draftStateOptions(id),
    enabled: detail.data?.team_source === "draft",
  })
  if (detail.isError)
    return (
      <QueryError error={detail.error} onRetry={() => void detail.refetch()} />
    )
  if (!detail.data) return <Skeleton className="h-96 rounded-xl" />
  const event = detail.data
  if (event.viewer && !event.viewer.can_manage)
    return (
      <section className="flex flex-col gap-4">
        <BackLink />
        <p className="text-sm text-muted-foreground">
          No gestionas este torneo.
        </p>
      </section>
    )
  // Mientras hay inscripciones, la pestaña por defecto es la siembra; después, las partidas. Pendiente de aprobación o
  // sin inscritos todavía, el Resumen, que dice qué falta (QA 2026-12-04).
  // (replanteo 173) un torneo con draft se arma en su pestaña Draft; con el draft cerrado, sigue la siembra.
  const isDraft = event.team_source === "draft"
  const drafting = isDraft && draft.data?.status !== "closed"
  const current =
    (tab === "draft" && !isDraft ? undefined : tab) ??
    (event.status === "registration"
      ? event.approval !== "approved"
        ? "summary"
        : drafting
          ? "draft"
          : event.teams === 0
            ? "summary"
            : "seed"
      : event.status === "in_progress"
        ? "matches"
        : "summary")
  return (
    <section className="flex flex-col gap-5">
      <BackLink />
      <AdminHeader
        title={event.name}
        subtitle={`${event.historic ? "Histórico · " : ""}${TEMPLATE_LABEL[event.template]} · ${gameLabel(event.game)} ${modeLabel(event.game_mode)} · ${
          // Mientras el draft no cerró, los equipos no existen: cuentan los anotados.
          draft.data && draft.data.status !== "closed"
            ? `${draft.data.signed_up} anotados al draft`
            : `${event.teams} equipos inscritos`
        }`}
        action={
          <div className="flex items-center gap-2">
            <EventMarks event={event} />
            <Badge
              variant={
                event.status === "registration"
                  ? "primary"
                  : event.status === "in_progress"
                    ? "win"
                    : "muted"
              }
            >
              {STATUS_LABEL[event.status]}
            </Badge>
            <Button asChild variant="outline" size="md">
              <Link to="/events/$id" params={{ id: event.id }}>
                Ver página pública
              </Link>
            </Button>
          </div>
        }
      />
      <ReviewPanel event={event} onTab={onTab} />
      <AdminTabs
        label="Gestionar torneo"
        value={current}
        onChange={onTab}
        tabs={[
          { key: "summary", label: "Resumen" },
          ...(isDraft ? [{ key: "draft" as const, label: "Draft" }] : []),
          { key: "regs", label: "Inscripciones", badge: event.teams },
          { key: "seed", label: "Siembra" },
          { key: "matches", label: "Partidas" },
          { key: "config", label: "Configuración" },
        ]}
      />
      {current === "summary" && <SummaryTab event={event} onTab={onTab} />}
      {current === "draft" && <DraftAdmin event={event} />}
      {current === "regs" && <RegistrationsTab event={event} />}
      {current === "seed" && <SeedingTab event={event} />}
      {current === "matches" && <MatchesTab event={event} />}
      {current === "config" && <ConfigTab event={event} />}
    </section>
  )
}

function BackLink() {
  return (
    <BackButton
      fallback={{ to: "/admin/events" }}
      label="Torneos"
      className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
    />
  )
}
