import { useState } from "react"

import { Input } from "@/components/ui/input"

/**
 * Un número con tope que se aplica al salir del campo, no en cada tecla: antes, escribir "10" con mínimo 2 pasaba por
 * "1", que subía a 2, y terminaba en 20.
 */
export function NumInput({
  id,
  value,
  min,
  max,
  disabled,
  onChange,
}: {
  id: string
  value: number
  min: number
  max: number
  disabled?: boolean
  onChange: (v: number) => void
}) {
  const [text, setText] = useState(String(value))
  // Si el valor cambia desde afuera (otro modo, datos nuevos), el texto lo sigue.
  const [prev, setPrev] = useState(value)
  if (value !== prev) {
    setPrev(value)
    setText(String(value))
  }
  return (
    <Input
      id={id}
      type="number"
      min={min}
      max={max}
      value={text}
      disabled={disabled}
      onChange={(e) => {
        setText(e.target.value)
        const v = Number(e.target.value)
        if (
          e.target.value !== "" &&
          Number.isInteger(v) &&
          v >= min &&
          v <= max
        )
          onChange(v)
      }}
      onBlur={() => {
        const v = Math.max(min, Math.min(max, Math.round(Number(text)) || min))
        setText(String(v))
        onChange(v)
      }}
      className="font-mono"
    />
  )
}
