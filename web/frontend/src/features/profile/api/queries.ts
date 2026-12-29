import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"

import { api, unwrap, type Schemas } from "@/api/client"
import type { Game } from "@/features/shell/lib/game"
import { authKeys, missingSession } from "@/auth/queries"
import { tokenStore, toSession } from "@/auth/tokenStore"

export const profileKeys = {
  mine: ["profile", "mine"] as const,
  clips: ["profile", "clips"] as const,
}

export const myProfileOptions = queryOptions({
  queryKey: profileKeys.mine,
  queryFn: ({ signal }) => unwrap(api.GET("/api/v1/me/profile", { signal })),
})

export function useUpdateProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: Schemas["ProfilePatch"]) =>
      unwrap(api.PATCH("/api/v1/me/profile", { body })),
    onSuccess: (profile) => queryClient.setQueryData(profileKeys.mine, profile),
  })
}

export function useUploadAvatar() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (blob: Blob) =>
      unwrap(
        api.POST("/api/v1/me/avatar", {
          // El schema tipa `file` como string (binary); se arma el multipart a mano.
          body: { file: "" },
          bodySerializer: () => {
            const form = new FormData()
            form.append("file", blob, "avatar.jpg")
            return form
          },
        })
      ),
    // La foto sale en muchas pantallas (ficha, ranking, equipos, matchmaking) y la URL vieja se borra
    // del bucket: se renueva todo, no solo Mi perfil (bitácora 2026-11-03-amigos-y-foto-perfil).
    onSuccess: () => queryClient.invalidateQueries(),
  })
}

/** Ficha del jugador (nivel, privacidad…). La comparten el pie del sidebar y Mi perfil. */
export function playerDetailOptions(id: string, game: Game = "v34") {
  return queryOptions({
    queryKey: ["player", id, game] as const,
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/players/{id}", {
          params: { path: { id }, query: { game } },
          signal,
        })
      ),
    staleTime: 5 * 60_000,
  })
}

/**
 * Cambia la contraseña. El backend cierra todas las sesiones de la cuenta (también esta) y
 * devuelve una nueva: se guarda en lugar de la anterior, con el mismo "Recordarme".
 */
export function useChangePassword() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: Schemas["PasswordChangeBody"]) => {
      const session = await unwrap(api.POST("/api/v1/me/password", { body }))
      if (!session) throw missingSession()
      queryClient.setQueryData(authKeys.me, session.user)
      tokenStore.setSession(toSession(session), tokenStore.getState().remember)
      return session.user
    },
  })
}

/** Cambia el alias (una vez cada 15 días; 409 si está tomado, 400 si falta esperar). */
export function useChangeAlias() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (alias: string) =>
      unwrap(api.PUT("/api/v1/me/alias", { body: { alias } })),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: profileKeys.mine })
      void queryClient.invalidateQueries({ queryKey: authKeys.me })
    },
  })
}

/** Link del HUD para OBS (solo streamers). Se ve una sola vez: el anterior deja de andar. */
export function useNewHudLink() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => unwrap(api.POST("/api/v1/me/hud-link")),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: profileKeys.mine }),
  })
}

// Mi Perfil › Clips (replanteo 76): el modo, el tope, los elegidos y mis clips con video.
export const myClipsOptions = queryOptions({
  queryKey: profileKeys.clips,
  queryFn: ({ signal }) => unwrap(api.GET("/api/v1/me/clips", { signal })),
})

/** Marcar (VIP) o sacar un clip propio de los favoritos. La estrella cambia al instante y vuelve si falla. */
export function useClipFavorite() {
  const queryClient = useQueryClient()
  const put = (id: string, on: boolean) =>
    queryClient.setQueryData(
      myClipsOptions.queryKey,
      (d) =>
        d && {
          ...d,
          favorites: on
            ? [id, ...d.favorites]
            : d.favorites.filter((x) => x !== id),
        }
    )
  return useMutation({
    mutationFn: ({ id, on }: { id: string; on: boolean }) => {
      const params = { params: { path: { id } } }
      return unwrap(
        on
          ? api.PUT("/api/v1/me/clips/{id}/favorite", params)
          : api.DELETE("/api/v1/me/clips/{id}/favorite", params)
      )
    },
    onMutate: async ({ id, on }) => {
      await queryClient.cancelQueries({ queryKey: profileKeys.clips })
      put(id, on)
    },
    onError: (_e, { id, on }) => put(id, !on),
  })
}

export function useSaveMyClips() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: Schemas["MyClipsPut"]) =>
      unwrap(api.PUT("/api/v1/me/clips/featured", { body })),
    onSuccess: (data) => {
      queryClient.setQueryData(profileKeys.clips, data)
      // La ficha pública muestra los destacados: se vuelve a pedir.
      return queryClient.invalidateQueries({ queryKey: ["public-player"] })
    },
  })
}
