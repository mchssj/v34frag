import { useInfiniteQuery, useQuery } from "@tanstack/react-query"
import { cn } from "cn"
import {
  ArchiveIcon,
  CopyIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
  ZapIcon,
} from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { ConfirmDialog } from "@/components/brand/ConfirmDialog"
import { FilterChips } from "@/components/brand/FilterChips"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Medal } from "@/features/medals/Medal"
import { CATEGORIES, templateOf } from "@/features/medals/templates"
import { gameLabel, useGame, type Game } from "@/features/shell/lib/game"
import { AdminHeader, Chip, EmptyState, QueryError } from "../../components/ui"
import {
  adminMedalOptions,
  adminMedalsOptions,
  useActivateMedal,
  useArchiveMedal,
  useCopyMedals,
  useDeleteMedal,
  type MedalDefinition,
  type MedalStatusFilter,
} from "../api/queries"
import { MedalEditor } from "../components/MedalEditor"
import { STATUS_LABEL, STATUS_TONE } from "../lib/editor"

type StatusFilter = MedalStatusFilter

/** `edit`: `"new"` para una medalla nueva, el id para editar una, o nada para la lista. */
export function AdminMedalsPage({
  edit,
  onEdit,
}: {
  edit: string | undefined
  onEdit: (id: string | undefined) => void
}) {
  const [status, setStatus] = useState<StatusFilter>(undefined)
  // (replanteo 184) Las medallas del juego elegido arriba y las de temporada, que da el cierre de cada juego.
  const game = useGame()
  const q = useInfiniteQuery({
    ...adminMedalsOptions(status, game),
    enabled: !edit,
  })
  const one = useQuery({
    ...adminMedalOptions(edit ?? ""),
    enabled: !!edit && edit !== "new",
  })

  if (edit) {
    if (edit !== "new" && one.isPending)
      return <Skeleton className="h-[600px] rounded-xl" />
    if (one.isError)
      return <QueryError error={one.error} onRetry={() => void one.refetch()} />
    const def = edit === "new" ? undefined : (one.data ?? undefined)
    if (edit !== "new" && !def) {
      return (
        <section className="flex flex-col gap-5">
          <AdminHeader title="Medallas" subtitle="Esa medalla no existe." />
          <Button
            variant="outline"
            className="w-fit"
            onClick={() => onEdit(undefined)}
          >
            Volver a la lista
          </Button>
        </section>
      )
    }
    return (
      <MedalEditor
        key={edit}
        def={def}
        onDone={() => onEdit(undefined)}
        onSaved={(id) => onEdit(id)}
      />
    )
  }

  const items = q.data?.pages.flatMap((p) => p.items) ?? []
  return (
    <section className="flex flex-col gap-5">
      <AdminHeader
        title="Medallas"
        subtitle={`Cada medalla sale de una plantilla (un diseño de Kyan con su métrica) con el objetivo y el dibujo que elijas. Estas son las de ${gameLabel(game)}: cuentan solo sus partidas y el juego las da apenas termina cada mix. Las de temporada las da el cierre de temporada de cada juego.${game === "v34" ? " Las de Comunidad las da un admin desde Fichas." : ""}`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            {game !== "v34" && <CopyFromV34 game={game} />}
            <Button size="md" onClick={() => onEdit("new")}>
              <PlusIcon aria-hidden />
              Nueva medalla
            </Button>
          </div>
        }
      />
      <FilterChips
        label="Estado"
        value={status}
        onChange={(v) => setStatus(v as StatusFilter)}
        options={[
          { value: undefined, label: "Todas" },
          { value: "active", label: "Activas" },
          { value: "draft", label: "Borradores" },
          { value: "archived", label: "Archivadas" },
        ]}
      />
      {q.isError ? (
        <QueryError error={q.error} onRetry={() => void q.refetch()} />
      ) : q.isPending ? (
        <Skeleton className="h-96 rounded-xl" />
      ) : items.length === 0 ? (
        <EmptyState>
          {game !== "v34" && !status
            ? `Todavía no hay medallas de ${gameLabel(game)}. Cópialas de CS:S v34 o crea una nueva.`
            : "No hay medallas con ese estado."}
        </EmptyState>
      ) : (
        CATEGORIES.map((cat) => {
          const list = items.filter(
            (d) => templateOf(d.template)?.category === cat
          )
          if (!list.length) return null
          return (
            <div key={cat} className="flex flex-col gap-3">
              <h2 className="text-[15px] font-semibold">
                {cat}{" "}
                <span className="font-mono text-muted-foreground">
                  {list.length}
                </span>
              </h2>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-3">
                {list.map((d) => (
                  <MedalRow key={d.id} d={d} onEdit={() => onEdit(d.id)} />
                ))}
              </ul>
            </div>
          )
        })
      )}
      {q.hasNextPage && (
        <Button
          variant="outline"
          className="w-fit self-center"
          disabled={q.isFetchingNextPage}
          onClick={() => void q.fetchNextPage()}
        >
          {q.isFetchingNextPage ? "Cargando…" : "Ver más medallas"}
        </Button>
      )}
    </section>
  )
}

function MedalRow({ d, onEdit }: { d: MedalDefinition; onEdit: () => void }) {
  const activate = useActivateMedal()
  const archive = useArchiveMedal()
  const del = useDeleteMedal()
  const [confirm, setConfirm] = useState<
    "activate" | "archive" | "delete" | null
  >(null)
  const [retro, setRetro] = useState(true)
  const engine = !["season_rank", "manual", "event_result"].includes(
    d.aggregation
  )

  return (
    <li
      className={cn(
        "flex gap-3 rounded-xl border p-3",
        d.status === "archived" && "opacity-70"
      )}
    >
      <Medal look={d.design} size={64} title={d.title} />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold wrap-anywhere">{d.title}</span>
          <Chip tone={STATUS_TONE[d.status]}>{STATUS_LABEL[d.status]}</Chip>
          {d.game === null && <Chip tone="neutral">Todos los juegos</Chip>}
        </div>
        <span className="text-xs text-muted-foreground">
          {templateOf(d.template)?.title ?? d.template}
          {d.status !== "draft" && (
            <>
              {" "}
              · <span className="font-mono">{d.holders}</span>{" "}
              {d.holders === 1 ? "jugador la tiene" : "jugadores la tienen"}
            </>
          )}
        </span>
        <div className="mt-1 flex flex-wrap gap-1.5">
          <Button size="xs" variant="outline" onClick={onEdit}>
            <PencilIcon aria-hidden />
            {d.status === "draft" ? "Editar" : "Dibujo"}
          </Button>
          {d.status !== "active" && (
            <Button
              size="xs"
              variant="outline"
              onClick={() => setConfirm("activate")}
            >
              <ZapIcon aria-hidden />
              Activar
            </Button>
          )}
          {d.status === "active" && (
            <Button
              size="xs"
              variant="outline"
              onClick={() => setConfirm("archive")}
            >
              <ArchiveIcon aria-hidden />
              Archivar
            </Button>
          )}
          {d.status === "draft" && (
            <Button
              size="xs"
              variant="outline"
              onClick={() => setConfirm("delete")}
            >
              <Trash2Icon aria-hidden />
              Borrar
            </Button>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirm === "activate"}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={`Activar "${d.title}"`}
        description={
          engine
            ? "Desde ahora el motor la revisa después de cada mix."
            : d.aggregation === "manual"
              ? "La va a poder dar un admin desde Fichas."
              : d.aggregation === "event_result"
                ? "Se va a dar sola al terminar cada torneo."
                : "Queda disponible para los tramos de Administración › Temporadas."
        }
        confirmLabel="Activar"
        pending={activate.isPending}
        error={activate.error}
        onConfirm={() =>
          activate.mutate(
            { id: d.id, retroactive: engine && retro },
            {
              onSuccess: (r) => {
                setConfirm(null)
                toast.success(
                  r.awarded
                    ? `Medalla activada: se la dio a ${r.awarded} ${r.awarded === 1 ? "jugador" : "jugadores"}.`
                    : "Medalla activada."
                )
              },
            }
          )
        }
      >
        {engine && (
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 size-4 accent-primary"
              checked={retro}
              onChange={(e) => setRetro(e.target.checked)}
            />
            <span>
              <b className="font-semibold">Dársela a quienes ya la cumplen.</b>{" "}
              Si la apagas, solo cuenta desde el próximo mix de cada jugador.
            </span>
          </label>
        )}
      </ConfirmDialog>

      <ConfirmDialog
        open={confirm === "archive"}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={`Archivar "${d.title}"`}
        description="Deja de otorgarse. Quien ya la tiene la conserva. Para cambiar la condición o el objetivo, archívala y crea otra."
        confirmLabel="Archivar"
        pending={archive.isPending}
        error={archive.error}
        onConfirm={() =>
          archive.mutate(d.id, {
            onSuccess: () => {
              setConfirm(null)
              toast.success("Medalla archivada.")
            },
          })
        }
      />

      <ConfirmDialog
        open={confirm === "delete"}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={`Borrar el borrador "${d.title}"`}
        confirmLabel="Borrar"
        danger
        pending={del.isPending}
        error={del.error}
        onConfirm={() =>
          del.mutate(d.id, {
            onSuccess: () => {
              setConfirm(null)
              toast.success("Borrador borrado.")
            },
          })
        }
      />
    </li>
  )
}

/** (replanteo 184) Copia las de logros de v34 como borradores de este juego: el admin las revisa y las activa. */
function CopyFromV34({ game }: { game: Game }) {
  const copy = useCopyMedals()
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button size="md" variant="outline" onClick={() => setOpen(true)}>
        <CopyIcon aria-hidden />
        Copiar de CS:S v34
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`¿Copiar las medallas de logros a ${gameLabel(game)}?`}
        description={`Se copian como borradores las de CS:S v34 que no están archivadas (no las de temporada, que valen en todos los juegos, ni las de Comunidad y torneos, que son de CS:S v34). Revisa cada una, porque las armas y los mapas cambian, y actívala cuando esté lista. Las que ya copiaste no se repiten.`}
        confirmLabel="Copiar"
        pending={copy.isPending}
        error={copy.error}
        onConfirm={() =>
          copy.mutate(
            { from: "v34", to: game },
            {
              onSuccess: (r) => {
                setOpen(false)
                toast.success(
                  r.copied
                    ? `${r.copied} ${r.copied === 1 ? "medalla copiada" : "medallas copiadas"} como borradores.`
                    : "No había medallas nuevas para copiar."
                )
              },
            }
          )
        }
      />
    </>
  )
}
