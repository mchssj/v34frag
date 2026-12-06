import { execFileSync } from "node:child_process"
import { mkdirSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import type { Page, TestInfo } from "@playwright/test"

import { APP, STORAGE_KEY } from "../helpers"

// Ayudas para las pruebas exploratorias de los subagentes de QA (.claude/agents/qa-*.md).
// Protocolo: docs/qa/PROTOCOLO.md.

const AQUI = dirname(fileURLToPath(import.meta.url))
const BASH = "C:/Program Files/Git/usr/bin/bash.exe"
const SESION = join(AQUI, "sesion.sh")

/** Sesión de la Supabase local para un rol ("admin", "moderator", "support", "organizer", "user"), un tag o un uuid. */
export function sesion(quien: string) {
  return execFileSync(BASH, [SESION, quien], { encoding: "utf8" }).trim()
}

/** Entra como `quien` (sin sesión si es null) y va a `ruta`. */
export async function entrarComo(page: Page, quien: string | null, ruta = "/home") {
  await page.goto(APP + "/")
  await page.evaluate(
    ([k, v]) => (v ? localStorage.setItem(k, v) : localStorage.removeItem(k)),
    [STORAGE_KEY, quien ? sesion(quien) : ""] as const
  )
  await page.goto(APP + ruta)
}

export type Problema = { tipo: "consola" | "red" | "pageerror"; detalle: string; url: string }

/** Junta errores de consola, excepciones y respuestas 4xx/5xx de la API mientras dura la prueba. */
export function vigilar(page: Page) {
  const problemas: Problema[] = []
  page.on("console", (m) => {
    if (m.type() === "error") problemas.push({ tipo: "consola", detalle: m.text(), url: page.url() })
  })
  page.on("pageerror", (e) => problemas.push({ tipo: "pageerror", detalle: e.message, url: page.url() }))
  page.on("response", (r) => {
    if (r.status() >= 400 && !r.url().startsWith(APP))
      problemas.push({ tipo: "red", detalle: `${r.status()} ${r.request().method()} ${r.url()}`, url: page.url() })
  })
  return problemas
}

/** Captura en e2e/qa/capturas/<rol>/<nombre>.png (carpeta ignorada por git). */
export async function captura(page: Page, rol: string, nombre: string, info?: TestInfo) {
  const dir = join(AQUI, "capturas", rol)
  mkdirSync(dir, { recursive: true })
  const path = join(dir, `${nombre}.png`)
  await page.screenshot({ path, fullPage: true })
  await info?.attach(nombre, { path, contentType: "image/png" })
  return path
}
