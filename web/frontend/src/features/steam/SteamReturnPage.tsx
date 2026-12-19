import { Link, useNavigate } from "@tanstack/react-router"
import { useQuery } from "@tanstack/react-query"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { errorMessage, isApiError } from "@/api/errors"
import { ErrorAlert } from "@/components/brand/ErrorAlert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { setGame } from "@/features/shell/lib/game"
import { mySteamOptions, useCompleteSteamLink, useStartSteamLink } from "./api"
import { readFrom, readReturn } from "./lib"

/** Vuelta de Steam: la API confirma la cuenta y se regresa a donde se empezó, con CS:GO elegido. */
export function SteamReturnPage() {
  const navigate = useNavigate()
  // Fijos al entrar: la dirección cambia al salir de la página.
  const [back] = useState(() => readReturn(window.location.search))
  const [from] = useState(readFrom)
  const [error, setError] = useState<unknown>(null)
  const complete = useCompleteSteamLink()
  const retry = useStartSteamLink(from)
  // Con una cuenta ya vinculada no hay nada que reintentar: cambiarla es cosa de un admin.
  const linked = useQuery({
    ...mySteamOptions,
    enabled: !back || back.cancelled || error != null,
  })
  const sent = useRef(false)
  const to = from === "play" ? "/play" : "/profile/link"

  useEffect(() => {
    // Una sola vez: la respuesta de Steam no se puede usar dos veces (StrictMode monta dos).
    if (!back || back.cancelled || sent.current) return
    sent.current = true
    complete
      .mutateAsync({ state: back.state, openid: back.openid })
      .then(() => {
        setGame("csgo")
        toast.success("Cuenta de Steam vinculada", {
          description:
            from === "play" ? "Ya puedes buscar partida de CS:GO." : undefined,
        })
        void navigate({ to, replace: true })
      })
      .catch(setError)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al montar
  }, [])

  const problem = !back
    ? "Esta página se abre sola al volver de Steam."
    : back.cancelled
      ? "Cancelaste el inicio de sesión en Steam: no se vinculó ninguna cuenta."
      : isApiError(error, "INVALID_LINK") || isApiError(error, "UNAVAILABLE")
        ? error.message
        : error
          ? errorMessage(error)
          : null

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-5 p-6 text-center">
      <h1 className="text-2xl font-bold">Cuenta de Steam</h1>
      {problem ? (
        <>
          {back && !back.cancelled ? (
            <ErrorAlert message={problem} />
          ) : (
            <p className="text-sm text-muted-foreground">{problem}</p>
          )}
          {linked.data && (
            <p className="text-sm">Ya tienes una cuenta de Steam vinculada.</p>
          )}
          {retry.error != null && (
            <ErrorAlert message={errorMessage(retry.error)} />
          )}
          <div className="flex flex-wrap justify-center gap-2">
            <Button asChild variant="outline">
              <Link to={to}>Volver</Link>
            </Button>
            {!linked.data && (
              <Button disabled={retry.isPending} onClick={() => retry.mutate()}>
                Vincular con Steam
              </Button>
            )}
          </div>
        </>
      ) : (
        <p
          role="status"
          className="flex items-center justify-center gap-2 text-sm text-muted-foreground"
        >
          <Spinner className="size-4" />
          Confirmando tu cuenta con Steam…
        </p>
      )}
    </div>
  )
}
