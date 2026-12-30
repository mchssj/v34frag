import { cn } from "cn"
import { StarIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { errorMessage } from "@/api/errors"
import { Button } from "@/components/ui/button"
import { VipDialog } from "@/features/vip/VipDialog"
import { useVip } from "@/features/vip/useVip"
import { useFavorite } from "../api/queries"

/** La estrella de una partida (bitácora 2026-11-24-comparador-y-favoritas-vip). */
export function FavoriteStar({ id, on }: { id: string; on: boolean }) {
  const favorite = useFavorite()
  return (
    <VipStar
      on={on}
      label={on ? "Sacar de favoritas" : "Marcar como favorita"}
      pending={favorite.isPending}
      onToggle={() =>
        favorite.mutate(
          { id, on: !on },
          { onError: (e) => toast.error(errorMessage(e)) }
        )
      }
    />
  )
}

/**
 * Estrella de favorito. Marcar es VIP: sin VIP abre "Cómo ser VIP". Sacar uno ya marcado se puede siempre. La usan las
 * partidas y los clips propios.
 */
export function VipStar({
  on,
  label,
  pending,
  onToggle,
  className,
}: {
  on: boolean
  label: string
  pending: boolean
  onToggle: () => void
  className?: string
}) {
  const { vip, ready } = useVip()
  const [dialog, setDialog] = useState(false)
  return (
    // La fila abre la partida: el clic y Enter en la estrella no llegan a ella.
    <span
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <Button
        variant="ghost"
        size="icon-sm"
        aria-pressed={on}
        aria-label={label}
        title={label}
        disabled={!ready || pending}
        className={className}
        onClick={() => (!on && !vip ? setDialog(true) : onToggle())}
      >
        <StarIcon
          aria-hidden
          className={cn(
            "text-muted-foreground",
            on && "fill-yellow-400 text-yellow-500 dark:text-yellow-300"
          )}
        />
      </Button>
      <VipDialog open={dialog} onOpenChange={setDialog} />
    </span>
  )
}
