import { useMutation, useQueryClient } from "@tanstack/react-query"

import { api, unwrap } from "@/api/client"
import { mapKeys } from "@/features/maps/api/queries"
import type { Game } from "@/features/shell/lib/game"
import type { DraftMap } from "../lib/catalog"
import { toBody } from "../lib/catalog"

// Administración › Mapas: el catálogo entero (PUT) y la foto de cada mapa (contrato admin.md).

const touched = (qc: ReturnType<typeof useQueryClient>) =>
  qc.invalidateQueries({ queryKey: mapKeys.all })

export function useSaveCatalog() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ draft, game }: { draft: DraftMap[]; game: Game }) =>
      unwrap(
        api.PUT("/api/v1/admin/maps", { body: { ...toBody(draft), game } })
      ),
    onSuccess: () => touched(qc),
  })
}

export function useUploadMapImage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      name,
      file,
      game,
    }: {
      name: string
      file: File
      game: Game
    }) =>
      unwrap(
        api.POST("/api/v1/admin/maps/{name}/image", {
          params: { path: { name }, query: { game } },
          // El schema tipa `file` como string (binary); se arma el multipart a mano.
          body: { file: "" },
          bodySerializer: () => {
            const form = new FormData()
            form.append("file", file, file.name)
            return form
          },
        })
      ),
    onSuccess: () => touched(qc),
  })
}

export function useDeleteMapImage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ name, game }: { name: string; game: Game }) =>
      unwrap(
        api.DELETE("/api/v1/admin/maps/{name}/image", {
          params: { path: { name }, query: { game } },
        })
      ),
    onSuccess: () => touched(qc),
  })
}
