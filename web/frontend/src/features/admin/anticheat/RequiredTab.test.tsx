import { screen, waitFor, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { renderWithQuery } from "@/test/render"

// Administración › Anticheat › Quién lo necesita (replanteo 163): si el anticheat es obligatorio y para quiénes.
const authFetch = vi.fn()
vi.mock("@/auth/authFetch", () => ({ authFetch: (...a: unknown[]) => authFetch(...a) }))

import { RequiredTab, requiredSentence } from "./RequiredTab"

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } })
const SUMMARY = {
  active: 159,
  active_days: 30,
  required: 159,
  linked: 15,
  few_matches: 0,
  banned_ip: 0,
  manual: 0,
  require_list: 0,
  exempt_list: 0,
}
const CONFIG = { who: "all", scope: "all", min_matches: 10, ip_enabled: true, ip_days: 30, summary: SUMMARY }
const PREVIEW = { ...SUMMARY, required: 83, linked: 2, few_matches: 80, banned_ip: 3 }
const EMPTY = { items: [], total: 0, page: 1, per: 10, sort: "nick", order: "asc" }
const ACCOUNTS = {
  items: [
    {
      user_id: "4f020d87-46e0-4f7f-9cfc-d2c9d5d3d26a",
      player_id: "11111111-1111-4111-8111-111111111111",
      nick: "zeta_17",
      no_profile: false,
      required: true,
      reasons: ["all"],
      matches: 3,
      matches_left: null,
      list: null,
      note: null,
      expires_at: null,
      list_at: null,
      created_by: null,
      linked: false,
      agent_seen_at: null,
      last_active: "2026-11-28T20:00:00Z",
    },
  ],
  total: 1,
  page: 1,
  per: 20,
  sort: "nick",
  order: "asc",
}

function route(url: string, init?: RequestInit) {
  if (url.includes("/required/preview")) return ok(PREVIEW)
  if (url.includes("/required/accounts?") && url.includes("list=")) return ok(EMPTY)
  if (url.includes("/required/accounts?")) return ok(ACCOUNTS)
  if (url.endsWith("/api/v1/admin/anticheat/required") && init?.method === "PUT") return ok({ ...CONFIG, who: "risk", scope: "risk" })
  if (url.endsWith("/api/v1/admin/anticheat/required")) return ok(CONFIG)
  return new Response("no simulado", { status: 599 })
}

describe("requiredSentence", () => {
  it("dice para quiénes es obligatorio", () => {
    expect(requiredSentence({ who: "none", min_matches: 10, ip_enabled: true, ip_days: 30 }, SUMMARY)).toMatch(/^Nadie tiene que usar/)
    expect(requiredSentence({ who: "all", min_matches: 10, ip_enabled: true, ip_days: 30 }, { ...SUMMARY, required: 156, exempt_list: 3 })).toBe(
      "Todos tienen que usar el anticheat: 156 de las 159 cuentas activas. 3 cuentas están en Nunca se le pide."
    )
    expect(
      requiredSentence({ who: "risk", min_matches: 10, ip_enabled: true, ip_days: 30 }, { ...PREVIEW, manual: 2, required: 85 })
    ).toBe(
      "El anticheat es obligatorio para 85 de las 159 cuentas activas: 80 cuentas con menos de 10 partidas, 3 que comparten IP con un baneado y 2 en Siempre se le pide."
    )
  })

  it("no nombra lo que está apagado", () => {
    const s = requiredSentence({ who: "risk", min_matches: 0, ip_enabled: false, ip_days: 30 }, { ...SUMMARY, required: 1, manual: 1 })
    expect(s).toBe("El anticheat es obligatorio para 1 de las 159 cuentas activas: 1 en Siempre se le pide.")
  })
})

describe("RequiredTab", () => {
  beforeEach(() => {
    authFetch.mockReset()
    authFetch.mockImplementation((u: unknown, init?: RequestInit) => Promise.resolve(route(String(u), init)))
  })

  it("muestra el estado con la frase y la lista paginada en la API", async () => {
    renderWithQuery(<RequiredTab />)
    expect(await screen.findByText("Obligatorio para todos")).toBeInTheDocument()
    expect(screen.getByText(/Todos tienen que usar el anticheat: 159 de las 159 cuentas activas/)).toBeInTheDocument()
    expect(screen.getByRole("radio", { name: /^Todoss*Todos tienen/ })).toHaveAttribute("aria-checked", "true")
    expect(await screen.findByText("zeta_17")).toBeInTheDocument()
    const calls = authFetch.mock.calls.map((c) => String(c[0]))
    expect(calls.some((u) => u.includes("/required/accounts?page=1&per=20&sort=nick&order=asc&active_days=30"))).toBe(true)
  })

  it("elegir Solo en riesgo muestra la vista previa y guarda con confirmación", async () => {
    const { user } = renderWithQuery(<RequiredTab />)
    await user.click(await screen.findByRole("radio", { name: /Solo las cuentas en riesgo/ }))
    expect(screen.getByRole("switch", { name: "Cuentas nuevas" })).toBeChecked()
    const bar = await screen.findByRole("region", { name: "Cambios sin guardar" })
    await waitFor(() => expect(within(bar).getByText(/Con estos cambios: 83 cuentas lo necesitan \(hoy: 159\)/)).toBeInTheDocument())
    await user.click(within(bar).getByRole("button", { name: "Guardar" }))
    await user.click(await screen.findByRole("button", { name: "Guardar" }))
    await waitFor(() =>
      expect(
        authFetch.mock.calls.some(
          (c) => (c[1] as RequestInit | undefined)?.method === "PUT" && String((c[1] as RequestInit).body).includes('"who":"risk"')
        )
      ).toBe(true)
    )
  })

  it("apagar las cuentas nuevas manda 0 partidas", async () => {
    const { user } = renderWithQuery(<RequiredTab />)
    await user.click(await screen.findByRole("radio", { name: /Solo las cuentas en riesgo/ }))
    await user.click(screen.getByRole("switch", { name: "Cuentas nuevas" }))
    await waitFor(() => expect(authFetch.mock.calls.some((c) => String(c[0]).includes("who=risk&min_matches=0"))).toBe(true))
  })
})
