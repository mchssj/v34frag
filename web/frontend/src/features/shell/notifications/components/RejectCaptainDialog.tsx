import { ConfirmDialog } from "@/components/brand/ConfirmDialog"

import type { Notification } from "../lib/model"

/** (replanteo 175) Rechazar ser capitán no se deshace: la campana y Pendientes lo confirman, como la pestaña Draft. */
export const confirmsReject = (n: Notification) => n.type === "draft_captain"

export function RejectCaptainDialog({
  item,
  onClose,
  onConfirm,
}: {
  item: Notification | null
  onClose: () => void
  onConfirm: (item: Notification) => void
}) {
  return (
    <ConfirmDialog
      open={item !== null}
      onOpenChange={(o) => !o && onClose()}
      title="¿Rechazar ser capitán?"
      description="Sube el siguiente del puntaje y no se puede deshacer: sigues anotado como jugador."
      confirmLabel="Rechazar"
      cancelLabel="Volver"
      danger
      pending={false}
      error={null}
      onConfirm={() => {
        if (item) onConfirm(item)
        onClose()
      }}
    />
  )
}
