import { useQuery } from "@tanstack/react-query"
import { ExternalLinkIcon, LinkIcon } from "lucide-react"

import { errorMessage } from "@/api/errors"
import { ErrorAlert } from "@/components/brand/ErrorAlert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { fmtDate } from "@/features/admin/lib/format"
import { CardTitle, SectionCard } from "@/features/profile/components/ui"
import { inLauncher } from "@/lib/launcher"
import { mySteamOptions, useStartSteamLink } from "./api"
import { CSGO_STORE_URL } from "./lib"

/** Mi perfil › Vinculación con CS:GO elegido: la cuenta oficial de Steam. */
export function SteamAccountCard() {
  const start = useStartSteamLink("link")
  const waiting = start.isSuccess && inLauncher()
  const account = useQuery({
    ...mySteamOptions,
    refetchInterval: (q) => (waiting && !q.state.data ? 4000 : false),
  })
  if (account.isError)
    return <ErrorAlert message={errorMessage(account.error)} />
  if (account.isPending)
    return <Spinner className="size-6 text-muted-foreground" />
  const a = account.data

  return (
    <SectionCard>
      <CardTitle
        className="p-5"
        title="Cuenta de Steam"
        description="La cuenta con la que juegas CS:GO: con ella se reconocen tus partidas y tu ELO de CS:GO. Para CS:S v34 se usa tu SteamID del juego, aparte."
      />
      {a ? (
        <div className="flex flex-col gap-2 border-t px-5 py-4 text-sm">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex min-w-[180px] flex-1 flex-col gap-[3px]">
              <code className="font-mono font-medium">{a.steam_id}</code>
              <span className="text-xs text-muted-foreground">
                Vinculada el {fmtDate(a.linked_at)}
              </span>
            </span>
            <Button asChild variant="outline" size="sm">
              <a
                href={`https://steamcommunity.com/profiles/${a.steam_id}`}
                target="_blank"
                rel="noreferrer"
              >
                <ExternalLinkIcon aria-hidden />
                Ver en Steam
              </a>
            </Button>
          </div>
          <p className="text-xs text-pretty text-muted-foreground">
            No se muestra en tu perfil público. Para cambiarla o quitarla,
            escríbele a un admin.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3 border-t px-5 py-4">
          <p className="text-sm text-pretty text-muted-foreground">
            Todavía no vinculaste tu cuenta de Steam: la necesitas para buscar
            partida de CS:GO. Inicias sesión en la página de Steam y CMLeague
            nunca ve tu contraseña. Elige la cuenta con la que juegas: después
            solo un admin puede cambiarla.
          </p>
          {waiting && (
            <p role="status" className="text-sm text-muted-foreground">
              Termina en tu navegador, con esta misma cuenta de CMLeague. Esta
              página se actualiza sola.
            </p>
          )}
          {start.error != null && (
            <ErrorAlert message={errorMessage(start.error)} />
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              className="text-[13px]"
              disabled={start.isPending}
              onClick={() => start.mutate()}
            >
              <LinkIcon aria-hidden />
              Vincular con Steam
            </Button>
            <Button asChild variant="outline" className="text-[13px]">
              <a href={CSGO_STORE_URL} target="_blank" rel="noreferrer">
                <ExternalLinkIcon aria-hidden />
                Abrir CS:GO en Steam
              </a>
            </Button>
          </div>
        </div>
      )}
    </SectionCard>
  )
}
