import { useQuery } from "@tanstack/react-query"
import { ExternalLinkIcon, LinkIcon } from "lucide-react"
import { useEffect } from "react"
import { toast } from "sonner"

import { errorMessage } from "@/api/errors"
import { ErrorAlert } from "@/components/brand/ErrorAlert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { inLauncher } from "@/lib/launcher"
import { mySteamOptions, useStartSteamLink } from "./api"
import { CSGO_STORE_URL, othersText, type MissingSteam } from "./lib"

/** Al buscar partida de CS:GO sin la cuenta de Steam vinculada, propia o de alguien del grupo. */
export function SteamLinkDialog({
  missing,
  onClose,
}: {
  missing: MissingSteam | null
  onClose: () => void
}) {
  return (
    <Dialog open={missing !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[520px]">
        {missing &&
          (missing.me ? (
            <MyAccount missing={missing} onClose={onClose} />
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>Falta una cuenta de Steam en tu grupo</DialogTitle>
                <DialogDescription className="text-pretty">
                  {othersText(missing.others)} Se vincula en Mi perfil ›
                  Vinculación, con CS:GO elegido arriba.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button onClick={onClose}>Entendido</Button>
              </DialogFooter>
            </>
          ))}
      </DialogContent>
    </Dialog>
  )
}

function MyAccount({
  missing,
  onClose,
}: {
  missing: MissingSteam
  onClose: () => void
}) {
  const start = useStartSteamLink("play")
  // En el launcher se vincula en el navegador: la ventana espera hasta que aparece la cuenta.
  const waiting = start.isSuccess && inLauncher()
  const account = useQuery({
    ...mySteamOptions,
    enabled: waiting,
    refetchInterval: 4000,
  })
  const linked = waiting && !!account.data
  useEffect(() => {
    if (!linked) return
    toast.success("Cuenta de Steam vinculada")
    onClose()
  }, [linked, onClose])

  return (
    <>
      <DialogHeader>
        <DialogTitle>Vincula tu cuenta de Steam</DialogTitle>
        <DialogDescription className="text-pretty">
          Para jugar CS:GO vincula tu cuenta de Steam. Necesitas tener CS:GO
          instalado en esa cuenta: es gratis.
        </DialogDescription>
      </DialogHeader>
      {missing.others.length > 0 && (
        <p className="text-sm text-muted-foreground">
          {othersText(missing.others)}
        </p>
      )}
      {waiting && (
        <p role="status" className="text-sm text-muted-foreground">
          Termina en tu navegador, con esta misma cuenta de CMLeague. Esta
          ventana se actualiza sola.
        </p>
      )}
      {start.error != null && (
        <ErrorAlert message={errorMessage(start.error)} />
      )}
      <DialogFooter className="flex-wrap">
        <Button variant="ghost" onClick={onClose}>
          Cancelar
        </Button>
        <Button asChild variant="outline">
          <a href={CSGO_STORE_URL} target="_blank" rel="noreferrer">
            <ExternalLinkIcon aria-hidden />
            Abrir CS:GO en Steam
          </a>
        </Button>
        <Button disabled={start.isPending} onClick={() => start.mutate()}>
          <LinkIcon aria-hidden />
          Vincular con Steam
        </Button>
      </DialogFooter>
    </>
  )
}
