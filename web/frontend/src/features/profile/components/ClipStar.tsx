import { useQuery } from "@tanstack/react-query"
import { toast } from "sonner"

import { errorMessage } from "@/api/errors"
import { VipStar } from "@/features/matches/components/FavoriteStar"
import { myClipsOptions, useClipFavorite } from "../api/queries"

/** La estrella de un clip propio (replanteo 200): en Mi perfil › Clips y en mi ficha pública, donde solo la veo yo. */
export function ClipStar({
  id,
  title,
  className,
}: {
  id: string
  title: string
  className?: string
}) {
  const mine = useQuery(myClipsOptions).data
  const favorite = useClipFavorite()
  const on = !!mine?.favorites.includes(id)
  return (
    <VipStar
      on={on}
      label={
        on ? `Sacar ${title} de favoritos` : `Marcar ${title} como favorito`
      }
      pending={!mine || favorite.isPending}
      className={className}
      onToggle={() =>
        favorite.mutate(
          { id, on: !on },
          { onError: (e) => toast.error(errorMessage(e)) }
        )
      }
    />
  )
}
