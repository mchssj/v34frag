import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import { useRef } from "react"

import { api, unwrap, type Schemas } from "@/api/client"

// Torneo con draft de capitanes (replanteo 173). Toda la lógica está en la base; acá solo se consulta y se actúa.

/** `clock_offset`: hora del servidor menos la del equipo al recibir la respuesta, para el reloj del turno. */
export type DraftState = Schemas["DraftState"] & { clock_offset: number }
export type DraftPreview = Schemas["DraftPreview"]
export type DraftCategory = Schemas["DraftPlacementBody"]["category"]
export type DraftConfig = Schemas["DraftConfig"]

export const draftKeys = {
  state: (id: string) => ["event", id, "draft"] as const,
  entries: (id: string) => ["event", id, "draft", "entries"] as const,
  preview: (id: string) => ["event", id, "draft", "preview"] as const,
}

/**
 * El estado del draft. Mientras corre (turnos, capitanes, suplentes) se consulta cada 2 s; la API responde 304 si
 * no cambió. Con la inscripción abierta, cada 15 s.
 */
// La última hora del servidor vista por torneo. Con un 304 el navegador devuelve el cuerpo guardado, con la `now` de
// entonces: si se calculara el desfase con esa hora, el reloj del turno quedaría congelado y saltaría con cada
// respuesta nueva (4 h 00 min, 3 h 59 min, 4 h 00 min…). Una `now` repetida conserva el desfase que ya se midió.
const clocks = new Map<string, { now: string; offset: number }>()

function clockOffset(id: string, now: string) {
  const prev = clocks.get(id)
  if (prev?.now === now) return prev.offset
  const offset = new Date(now).getTime() - Date.now()
  clocks.set(id, { now, offset })
  return offset
}

export function draftStateOptions(id: string) {
  return queryOptions({
    queryKey: draftKeys.state(id),
    queryFn: async ({ signal }): Promise<DraftState> => {
      const d = await unwrap(
        api.GET("/api/v1/events/{id}/draft", {
          params: { path: { id } },
          signal,
        })
      )
      return { ...d, clock_offset: clockOffset(id, d.now) }
    },
    refetchInterval: (q) => {
      const s = q.state.data?.status
      if (!s || s === "closed") return false
      return s === "picking" ||
        s === "paused" ||
        s === "subs" ||
        s === "captains" ||
        s === "ready"
        ? 2000
        : 15_000
    },
  })
}

export function draftEntriesOptions(id: string) {
  return queryOptions({
    queryKey: draftKeys.entries(id),
    queryFn: async ({ signal }) =>
      await unwrap(
        api.GET("/api/v1/events/{id}/draft/entries", {
          params: { path: { id }, query: { per: 100 } },
          signal,
        })
      ),
    staleTime: 10_000,
    refetchInterval: 15_000,
  })
}

/** Vista previa para quien gestiona (con la inscripción abierta cambia con cada anotado). */
export function draftPreviewOptions(id: string, enabled: boolean) {
  return queryOptions({
    queryKey: draftKeys.preview(id),
    queryFn: ({ signal }): Promise<DraftPreview> =>
      unwrap(
        api.GET("/api/v1/events/{id}/draft/preview", {
          params: { path: { id } },
          signal,
        })
      ),
    enabled,
    refetchInterval: 15_000,
  })
}

/** Una acción del draft que, al terminar, vuelve a pedir el estado, los anotados y la vista previa. */
function useDraftAction<V>(eventId: string, fn: (v: V) => Promise<unknown>) {
  const qc = useQueryClient()
  const m = useMutation({
    mutationFn: fn,
    onSettled: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: ["event", eventId] }),
        qc.invalidateQueries({ queryKey: ["events"] }),
      ]),
  })
  // Un doble clic llega antes de que `isPending` apague el botón: el segundo recibe la misma promesa en vez de
  // mandar otra vez la acción (antes, el segundo fallaba con un error falso o elegía dos veces).
  const inflight = useRef<Promise<unknown> | null>(null)
  const mutateAsync = (v: V) =>
    (inflight.current ??= m.mutateAsync(v).finally(() => {
      inflight.current = null
    }))
  return { ...m, mutateAsync }
}

const path = (id: string) => ({ params: { path: { id } } })

export const useDraftSignup = (id: string) =>
  useDraftAction(id, (play: boolean) =>
    unwrap(
      api.POST("/api/v1/events/{id}/draft/signup", {
        ...path(id),
        body: { play },
      })
    )
  )

export const useDraftCloseSignup = (id: string) =>
  useDraftAction(id, () =>
    unwrap(api.POST("/api/v1/events/{id}/draft/close-signup", path(id)))
  )

export const useDraftExtend = (id: string) =>
  useDraftAction(id, (until: string) =>
    unwrap(
      api.POST("/api/v1/events/{id}/draft/extend", {
        ...path(id),
        body: { until },
      })
    )
  )

export const useDraftConfigure = (id: string) =>
  useDraftAction(id, (body: DraftConfig) =>
    unwrap(api.PUT("/api/v1/events/{id}/draft", { ...path(id), body }))
  )

export const useDraftPlacement = (id: string) =>
  useDraftAction(
    id,
    ({
      playerId,
      category,
    }: {
      playerId: string
      category: DraftCategory | null
    }) =>
      category
        ? unwrap(
            api.PUT("/api/v1/events/{id}/draft/placements/{playerId}", {
              params: { path: { id, playerId } },
              body: { category },
            })
          )
        : unwrap(
            api.DELETE("/api/v1/events/{id}/draft/placements/{playerId}", {
              params: { path: { id, playerId } },
            })
          )
  )

export const useDraftInviteCaptains = (id: string) =>
  useDraftAction(id, () =>
    unwrap(api.POST("/api/v1/events/{id}/draft/captains", path(id)))
  )

export const useDraftCaptainAnswer = (id: string) =>
  useDraftAction(id, (accept: boolean) =>
    unwrap(
      api.POST("/api/v1/events/{id}/draft/captain-answer", {
        ...path(id),
        body: { accept },
      })
    )
  )

type Control = "start" | "pause" | "resume" | "close"
export const useDraftControl = (id: string) =>
  useDraftAction(id, (what: Control) => {
    switch (what) {
      case "start":
        return unwrap(api.POST("/api/v1/events/{id}/draft/start", path(id)))
      case "pause":
        return unwrap(api.POST("/api/v1/events/{id}/draft/pause", path(id)))
      case "resume":
        return unwrap(api.POST("/api/v1/events/{id}/draft/resume", path(id)))
      case "close":
        return unwrap(api.POST("/api/v1/events/{id}/draft/close", path(id)))
    }
  })

export const useDraftPick = (id: string) =>
  useDraftAction(id, ({ playerId, sub }: { playerId: string; sub: boolean }) =>
    unwrap(
      sub
        ? api.POST("/api/v1/events/{id}/draft/sub-picks", {
            ...path(id),
            body: { player_id: playerId },
          })
        : api.POST("/api/v1/events/{id}/draft/picks", {
            ...path(id),
            body: { player_id: playerId },
          })
    )
  )

export const useDraftAddSub = (id: string) =>
  useDraftAction(
    id,
    ({ teamId, playerId }: { teamId: string; playerId: string }) =>
      unwrap(
        api.POST("/api/v1/events/{id}/draft/subs", {
          ...path(id),
          body: { team_id: teamId, player_id: playerId },
        })
      )
  )

export const useRenameDraftTeam = (eventId: string) =>
  useDraftAction(
    eventId,
    ({ teamId, name, tag }: { teamId: string; name: string; tag: string }) =>
      unwrap(
        api.PATCH("/api/v1/teams/{id}", {
          params: { path: { id: teamId } },
          body: { name, tag },
        })
      )
  )

export function useReportTeamName() {
  return useMutation({
    mutationFn: ({
      teamId,
      reason,
      note,
    }: {
      teamId: string
      reason: "offensive" | "impersonation" | "other"
      note?: string
    }) =>
      unwrap(
        api.POST("/api/v1/teams/{id}/name-reports", {
          params: { path: { id: teamId } },
          body: { reason, note: note || null },
        })
      ),
  })
}
