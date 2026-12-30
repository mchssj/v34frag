import { useQuery } from "@tanstack/react-query"
import { BanIcon } from "lucide-react"
import { useState } from "react"

import { canBanPermanent, isSupportOnly } from "@/auth/permissions"
import type { Role } from "@/auth/queries"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { BanDialog } from "@/features/admin/bans/components/BanDialog"
import { publicBanReason } from "@/features/admin/bans/lib/bans"
import { fmtDateTime } from "@/features/admin/lib/format"
import { inScope, useGame } from "@/features/shell/lib/game"
import { activeBansOptions } from "../api/queries"

/** El baneo vigente, para cualquiera que mire el perfil: hasta cuándo y el motivo de la lista. No dice quién lo puso. */
export function BanNotice({ playerId }: { playerId: string }) {
  const bans = useQuery(activeBansOptions(playerId, useGame())).data?.items
  return bans?.map((b) => (
    <Alert key={b.id} variant="destructive">
      <BanIcon aria-hidden />
      <AlertTitle>
        {b.permanent
          ? "Baneado de forma permanente"
          : `Baneado hasta el ${fmtDateTime(b.expires_at)}`}
      </AlertTitle>
      <AlertDescription>
        Motivo: {publicBanReason(b)}. Vale en {inScope(b.game)}.
      </AlertDescription>
    </Alert>
  ))
}

/** Soporte, moderador y admin: la misma ventana de Administración › Baneos, con el jugador ya elegido. */
export function BanButton({
  player,
  role,
}: {
  player: { id: string; alias: string }
  role: Role
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button
        size="sm"
        variant="outline"
        className="h-8 text-[13px] text-destructive hover:text-destructive"
        onClick={() => setOpen(true)}
      >
        <BanIcon /> Banear
      </Button>
      {open && (
        <BanDialog
          fixed={{ kind: "player", id: player.id, label: player.alias }}
          canPermanent={canBanPermanent(role)}
          support={isSupportOnly(role)}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}
