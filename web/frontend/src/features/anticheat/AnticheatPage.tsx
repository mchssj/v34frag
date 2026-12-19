import { Link } from "@tanstack/react-router"
import { DownloadIcon, ShieldCheckIcon } from "lucide-react"
import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { ANTICHEAT } from "@/config/site"

const link = "font-medium text-primary underline underline-offset-2"

// Sin decir qué mira el anticheat (Kyan, 2026-11-27): eso está en la política de privacidad.
const STEPS: { title: string; text: ReactNode }[] = [
  {
    title: "Descárgalo y ábrelo",
    text: (
      <>
        Se instala solo. Si Windows dice «Windows protegió tu PC», toca{" "}
        <strong>Más información</strong> y después{" "}
        <strong>Ejecutar de todas formas</strong>.
      </>
    ),
  },
  {
    title: "Vincúlalo con tu cuenta",
    text: (
      <>
        Toca <strong>Vincular con cmleague.lat</strong> y aprueba en la web el
        código que te muestra. Tu SteamID (en CS:GO, tu cuenta de Steam) también
        tiene que estar vinculado (
        <Link to="/profile/link" className={link}>
          Ir a Vinculación
        </Link>
        ).
      </>
    ),
  },
  {
    title: "Apaga el anticheat de ClientMod",
    text: (
      <>
        En CM Launcher, debajo de <strong>Play</strong>, tiene que decir{" "}
        <code>Anticheat: Disabled</code> o <code>Not available</code>.
      </>
    ),
  },
  {
    title: "Ábrelo antes de jugar",
    text: "En la misma PC donde juegas, y déjalo abierto hasta terminar. Si dice Todo listo para jugar, puedes entrar al servidor.",
  },
]

/** Descarga de CMLeague Anticheat (docs/bitacora/2026-11-27-anticheat-sin-eac). Visible aunque la cola esté cerrada. */
export function AnticheatPage() {
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <ShieldCheckIcon
          className="size-12 shrink-0 text-primary"
          aria-hidden
        />
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-[-0.4px]">
            CMLeague Anticheat
          </h1>
          <p className="max-w-[60ch] text-sm text-pretty text-muted-foreground">
            La aplicación para Windows que piden los servidores de CMLeague.
            Tenla abierta mientras juegas.
          </p>
        </div>
      </div>

      {/* Las dos versiones, a la vista: el navegador no dice con certeza si Windows es de 32 o de 64 bits
          (docs/bitacora/2026-11-29-anticheat-32-bits). */}
      <Card className="flex flex-col items-start gap-3 p-6">
        <div className="flex flex-wrap gap-3">
          <Button size="lg" asChild>
            <a href={ANTICHEAT.downloadUrl}>
              <DownloadIcon aria-hidden />
              Descargar para Windows de 64 bits
            </a>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <a href={ANTICHEAT.downloadUrl32}>
              <DownloadIcon aria-hidden />
              Descargar para Windows de 32 bits
            </a>
          </Button>
        </div>
        <p className="max-w-[60ch] text-xs text-pretty text-muted-foreground">
          Windows 10 u 11. Casi todas las PC son de 64 bits: si no sabes cuál
          tienes, mira en Configuración › Sistema › Información, en{" "}
          <span className="font-medium text-foreground">Tipo de sistema</span>.
          La de 32 bits no abre en un Windows de 64. Las dos se actualizan
          solas.
        </p>
      </Card>

      <ol className="grid gap-3 sm:grid-cols-2">
        {STEPS.map((s, i) => (
          <li key={s.title}>
            <Card className="flex h-full flex-row gap-3 p-5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-sm font-semibold text-primary">
                {i + 1}
              </span>
              <div className="flex flex-col gap-1">
                <h2 className="text-sm font-semibold">{s.title}</h2>
                <p className="text-sm text-pretty text-muted-foreground">
                  {s.text}
                </p>
              </div>
            </Card>
          </li>
        ))}
      </ol>

      <p className="text-sm text-muted-foreground">
        Los códigos del servidor (AC-1, AC-6…) y qué hacer con cada uno están en
        la{" "}
        <Link
          to="/help/$seccion/$tarea"
          params={{ seccion: "jugador", tarea: "anticheat" }}
          className={link}
        >
          ayuda del anticheat
        </Link>
        . Al usarlo aceptas los{" "}
        <a href="/terminos" className={link}>
          términos
        </a>{" "}
        y la{" "}
        <a href="/privacidad" className={link}>
          política de privacidad
        </a>
        .
      </p>
    </section>
  )
}
