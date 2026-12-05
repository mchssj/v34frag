import { cn } from "cn"
import { InfoIcon } from "lucide-react"
import type { ReactNode } from "react"

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

/**
 * La "i" en un círculo al lado de la etiqueta de un campo: explica para qué sirve. Va en todo campo de
 * un formulario nuevo (Daniel, 2026-12-04). Es un botón, así que también se abre con el teclado y al tocar.
 */
export function InfoTip({
  children,
  label = "Para qué sirve",
  className,
}: {
  children: ReactNode
  /** Nombre accesible del botón (por defecto "Para qué sirve"). */
  label?: string
  className?: string
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          // Dentro de un <label>, el clic no tiene que marcar la casilla ni enfocar el campo.
          onClick={(e) => e.preventDefault()}
          className={cn(
            "inline-flex size-4 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
            className
          )}
        >
          <InfoIcon aria-hidden className="size-3.5" />
        </button>
      </TooltipTrigger>
      <TooltipContent className="max-w-[280px] text-pretty">
        {children}
      </TooltipContent>
    </Tooltip>
  )
}
