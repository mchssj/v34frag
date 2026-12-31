import { format, parseISO } from "date-fns"
import { XIcon } from "lucide-react"
import { useState } from "react"

import type { Schemas } from "@/api/client"
import { DayPicker } from "@/components/brand/DayPicker"
import { FilterChips } from "@/components/brand/FilterChips"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { clipKind } from "./series"

type Item = Schemas["FeaturedClip"]
type Field = "type" | "map" | "day"

const ALL = "__all"
const READ: Record<Field, (x: Item) => string | null> = {
  type: (x) => x.clip.type,
  map: (x) => x.match.map,
  day: (x) =>
    x.match.played_at && format(parseISO(x.match.played_at), "yyyy-MM-dd"),
}

/**
 * Filtros de una lista de clips: tipo (ACE, 1v4…, del más valioso al menos), mapa y día. Cada uno ofrece solo lo que hay
 * con los otros dos puestos, y no sale si no hay entre qué elegir.
 */
export function useClipFilters(items: Item[]) {
  const [on, setOn] = useState<Partial<Record<Field, string>>>({})
  const fields = Object.keys(READ) as Field[]
  const pass = (x: Item, skip?: Field) =>
    fields.every((f) => f === skip || !on[f] || READ[f](x) === on[f])

  /** Lo que se puede elegir en un filtro y cuántos hay. El elegido queda aunque ya no haya, para poder sacarlo. */
  const optionsOf = (f: Field, from: Item[]) => {
    const counts = new Map<string, number>()
    for (const x of from) {
      const v = pass(x, f) ? READ[f](x) : null
      if (v) counts.set(v, (counts.get(v) ?? 0) + 1)
    }
    if (on[f] && !counts.has(on[f])) counts.set(on[f], 0)
    return counts
  }
  const types = optionsOf(
    "type",
    [...items].sort((a, b) => a.clip.priority - b.clip.priority)
  )
  const maps = [...optionsOf("map", items).keys()].sort()
  const days = optionsOf("day", items)

  return {
    listed: items.filter((x) => pass(x)),
    filters: (
      <>
        {(types.size > 1 || on.type) && (
          <FilterChips<string | undefined>
            label="Tipo de clip"
            size="sm"
            value={on.type}
            onChange={(type) => setOn({ ...on, type })}
            options={[
              { value: undefined, label: "Todos" },
              ...[...types].map(([value, count]) => ({
                value,
                label: clipKind(value),
                count,
              })),
            ]}
          />
        )}
        {(maps.length > 1 || on.map) && (
          <Select
            value={on.map ?? ALL}
            onValueChange={(v) =>
              setOn({ ...on, map: v === ALL ? undefined : v })
            }
          >
            <SelectTrigger
              size="sm"
              aria-label="Mapa"
              className="h-8 text-[13px]"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todos los mapas</SelectItem>
              {maps.map((m) => (
                <SelectItem key={m} value={m}>
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        {(days.size > 1 || on.day) && (
          <DayPicker
            counts={days}
            value={on.day}
            onChange={(day) => setOn({ ...on, day })}
            noun={["clip", "clips"]}
          />
        )}
        {fields.some((f) => on[f]) && (
          <Button variant="ghost" size="sm" onClick={() => setOn({})}>
            <XIcon aria-hidden />
            Quitar filtros
          </Button>
        )}
      </>
    ),
  }
}
