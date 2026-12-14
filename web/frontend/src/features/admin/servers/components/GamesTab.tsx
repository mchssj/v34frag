import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { toast } from "sonner"

import { errorMessage } from "@/api/errors"
import { InfoTip } from "@/components/brand/InfoTip"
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
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import {
  gamesOptions,
  useSetGameEnabled,
  type GameStatus,
} from "@/features/shell/api/games"
import { GAMES, gameLabel } from "@/features/shell/lib/game"
import { QueryError, TableBox } from "../../components/ui"

const when = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("es", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "Nunca"

/**
 * Juegos habilitables (replanteo 189). Deshabilitado, un juego sale apagado en el selector de arriba (un admin lo puede
 * seguir eligiendo para prepararlo) y la base rechaza su matchmaking y su tienda. CS:S v34 siempre queda habilitado.
 */
export function GamesTab() {
  const games = useQuery(gamesOptions)
  const save = useSetGameEnabled()
  const [next, setNext] = useState<GameStatus | null>(null)

  if (games.isPending) return <Skeleton className="h-40 rounded-lg" />
  if (games.isError)
    return <QueryError error={games.error} onRetry={() => games.refetch()} />
  // Solo los del menú de arriba (CSSO todavía no tiene web).
  const rows = (games.data.items ?? []).filter((g) =>
    (GAMES as readonly string[]).includes(g.code)
  )

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        Un juego deshabilitado sale apagado en el selector de arriba y nadie
        puede buscar partida ni usar su tienda. Lo comprado se conserva y las
        partidas en curso siguen. Al cambiarlo se avisa a todos, como máximo una
        vez por día de cada tipo.
      </p>
      <TableBox>
        <ul className="flex flex-col">
          {rows.map((g) => {
            const fixed = g.code === "v34"
            return (
              <li
                key={g.code}
                className="flex flex-wrap items-center gap-3 border-t px-4 py-3 first:border-t-0"
              >
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="font-medium">{gameLabel(g.code)}</span>
                  <span className="text-xs text-muted-foreground">
                    {fixed
                      ? "Es el juego principal: siempre queda habilitado."
                      : `Último cambio: ${when(g.changed_at)}`}
                  </span>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <Switch
                    checked={g.enabled}
                    disabled={fixed || save.isPending}
                    onCheckedChange={() => setNext(g)}
                    aria-label={`${gameLabel(g.code)} habilitado`}
                  />
                  {g.enabled ? "Habilitado" : "Deshabilitado"}
                  <InfoTip
                    label={`Para qué sirve habilitar ${gameLabel(g.code)}`}
                  >
                    {fixed
                      ? "CS:S v34 no se puede deshabilitar."
                      : "Habilitado: se elige arriba, tiene matchmaking y tienda. Deshabilitado: sale apagado y la base rechaza su cola y su tienda."}
                  </InfoTip>
                </label>
              </li>
            )
          })}
        </ul>
      </TableBox>
      {save.isError && (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage(save.error)}</AlertDescription>
        </Alert>
      )}

      <AlertDialog open={!!next} onOpenChange={(o) => !o && setNext(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {next?.enabled ? "¿Deshabilitar" : "¿Habilitar"}{" "}
              {gameLabel(next?.code ?? "")}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {next?.enabled
                ? "Sale apagado en el selector, se saca de la cola a quien buscaba partida y su tienda deja de vender y de equipar. Las partidas en curso siguen."
                : "Vuelve al selector de arriba, con su matchmaking y su tienda."}{" "}
              Se avisa a todos en la campana y en Para ti, si todavía no se
              avisó hoy.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={save.isPending}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={save.isPending}
              onClick={() => {
                if (!next) return
                save.mutate(
                  { code: next.code, enabled: !next.enabled },
                  {
                    onSuccess: (r) =>
                      toast.success(
                        `${gameLabel(r.code)} ${r.enabled ? "habilitado" : "deshabilitado"}`,
                        {
                          description: r.notified
                            ? "Se avisó a todos."
                            : "Hoy ya se había avisado: esta vez no se manda otro aviso.",
                        }
                      ),
                  }
                )
                setNext(null)
              }}
            >
              {next?.enabled ? "Deshabilitar" : "Habilitar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
