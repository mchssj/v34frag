import { useId } from "react"

import { InfoTip } from "@/components/brand/InfoTip"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { gameLabel, type Game } from "@/features/shell/lib/game"

/** "Banear en todos los juegos" (replanteo 183): apagada, el baneo vale solo en el juego elegido arriba. */
export function AllGamesCheck({
  game,
  checked,
  onChange,
}: {
  game: Game
  checked: boolean
  onChange: (v: boolean) => void
}) {
  const id = useId()
  return (
    <div className="flex items-center gap-2">
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(v) => onChange(v === true)}
      />
      <Label htmlFor={id}>Banear en todos los juegos</Label>
      <InfoTip label="Para qué sirve: Banear en todos los juegos">
        Apagada, vale solo en {gameLabel(game)}: el juego elegido arriba.
        Encendida, vale en todos y aparece en la lista de cada uno.
      </InfoTip>
    </div>
  )
}
