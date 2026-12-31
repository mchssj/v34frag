import { cn } from "cn"
import { addMonths, format, getDay, getDaysInMonth, parseISO } from "date-fns"
import { es } from "date-fns/locale"
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

const WEEK = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"]
const fmt = (day: string, pattern: string) =>
  format(parseISO(day), pattern, { locale: es })

/**
 * Filtro de día con calendario (bitácora 2026-12-30-calendario-de-clips): los días que tienen algo van con un marco del
 * color del tema y son los únicos que se pueden elegir.
 */
export function DayPicker({
  counts,
  value,
  onChange,
  noun,
}: {
  /** Cuántos hay en cada día (`yyyy-MM-dd`). */
  counts: ReadonlyMap<string, number>
  value: string | undefined
  onChange: (day: string | undefined) => void
  /** Singular y plural: `["clip", "clips"]`. */
  noun: readonly [string, string]
}) {
  const trigger = useRef<HTMLButtonElement>(null)
  // El tema del perfil pinta solo su página: el calendario se abre adentro para tomar sus colores.
  const [themed, setThemed] = useState<HTMLElement | null>(null)
  const [open, setOpen] = useState(false)
  const months = [...counts.keys()].map((d) => d.slice(0, 7)).sort()
  const last = months.at(-1) ?? format(new Date(), "yyyy-MM")
  const [month, setMonth] = useState(last)

  const first = `${month}-01`
  const today = format(new Date(), "yyyy-MM-dd")
  const step = (n: number) =>
    setMonth(format(addMonths(parseISO(first), n), "yyyy-MM"))
  const many = (n: number) => `${n} ${n === 1 ? noun[0] : noun[1]}`
  const choose = (day: string | undefined) => {
    onChange(day)
    setOpen(false)
  }
  const inMonth = [...counts].reduce(
    (sum, [d, n]) => (d.startsWith(month) ? sum + n : sum),
    0
  )
  const label = value ? fmt(value, "d MMM yyyy") : "Todos los días"

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setMonth(value?.slice(0, 7) ?? last)
          setThemed(
            trigger.current?.closest<HTMLElement>(".perfil-tema") ?? null
          )
        }
        setOpen(next)
      }}
    >
      <PopoverTrigger asChild>
        <Button
          ref={trigger}
          variant="outline"
          aria-label={`Día: ${label}`}
          className={cn(
            "h-8 gap-1.5 px-2.5 text-[13px] font-normal",
            value && "border-primary"
          )}
        >
          <CalendarIcon aria-hidden className="size-3.5" />
          {label}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        container={themed}
        align="start"
        collisionPadding={8}
        aria-label="Elegir día"
        className="w-[min(340px,calc(100vw-1rem))] gap-1 px-3.5"
      >
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label="Mes anterior"
            disabled={month <= (months[0] ?? month)}
            onClick={() => step(-1)}
          >
            <ChevronLeftIcon aria-hidden />
          </Button>
          <span aria-live="polite" className="text-[15px] font-semibold">
            {fmt(first, "MMMM yyyy")}
          </span>
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label="Mes siguiente"
            disabled={month >= last}
            onClick={() => step(1)}
          >
            <ChevronRightIcon aria-hidden />
          </Button>
        </div>
        <div
          aria-hidden
          className="grid grid-cols-7 text-center text-xs text-muted-foreground"
        >
          {WEEK.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        {/* Alto de seis semanas: el calendario no salta al cambiar de mes. */}
        <div className="grid min-h-[264px] grid-cols-7 content-start">
          {Array.from({ length: getDaysInMonth(parseISO(first)) }, (_, i) => {
            const day = `${month}-${String(i + 1).padStart(2, "0")}`
            const count = counts.get(day) ?? 0
            const on = day === value
            return (
              <button
                key={day}
                type="button"
                disabled={!count && !on}
                aria-pressed={on}
                aria-current={day === today ? "date" : undefined}
                aria-label={`${fmt(day, "d 'de' MMMM")}, ${count ? many(count) : `sin ${noun[1]}`}`}
                onClick={() => choose(on ? undefined : day)}
                // La semana empieza el lunes.
                style={
                  i === 0
                    ? { gridColumnStart: ((getDay(parseISO(day)) + 6) % 7) + 1 }
                    : undefined
                }
                className="group/day grid h-11 place-items-center text-sm text-muted-foreground outline-none enabled:font-semibold enabled:text-foreground"
              >
                <span
                  className={cn(
                    "grid size-[38px] place-items-center rounded-[9px] border-2 border-transparent transition-colors group-focus-visible/day:ring-3 group-focus-visible/day:ring-ring/50 group-enabled/day:border-primary group-enabled/day:group-hover/day:bg-primary/15 motion-reduce:transition-none",
                    on &&
                      "bg-primary font-bold text-primary-foreground group-enabled/day:group-hover/day:bg-primary",
                    day === today && "underline underline-offset-3"
                  )}
                >
                  {i + 1}
                </span>
              </button>
            )
          })}
        </div>
        <div className="flex items-center justify-between gap-2 border-t pt-1.5 text-[13px]">
          <span className="text-muted-foreground">
            {value
              ? `${many(counts.get(value) ?? 0)} el ${fmt(value, "d MMM")}`
              : `${many(inMonth)} en ${fmt(first, "MMMM")}`}
          </span>
          <Button variant="ghost" onClick={() => choose(undefined)}>
            Todos los días
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
