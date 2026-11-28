import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { http, HttpResponse } from "msw"
import { setupServer } from "msw/node"
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest"

import { renderWithQuery } from "@/test/render"
import { VpnTab } from "./VpnTab"

// Freno de VPN (replanteo 165, docs/bitacora/2026-11-28-bloqueo-vpn).
const API = "http://api.test"
const server = setupServer()
beforeAll(() => server.listen({ onUnhandledRequest: "error" }))
afterEach(() => {
  server.resetHandlers()
  vi.clearAllMocks()
})
afterAll(() => server.close())

const USER = "16516516-5165-4165-8165-165165165165"
const PLAYER = "dddddddd-0000-4000-8000-000000000165"
const envelope = (items: unknown[]) => ({
  items,
  total: items.length,
  page: 1,
  per: 15,
  sort: "x",
  order: "desc",
})
const status = (o: Record<string, unknown> = {}) => ({
  mode: "marcar",
  block_relays: false,
  updated_at: "2026-11-28T00:00:00Z",
  updated_by_alias: null,
  sources: [
    {
      source: "x4b_vpn",
      category: "vpn",
      ranges: 11955,
      updated_at: "2026-11-28T09:20:00Z",
      checked_at: "2026-11-28T09:20:00Z",
      status: "ok",
    },
    {
      source: "icloud_relay",
      category: "relevo",
      ranges: 13948,
      updated_at: null,
      checked_at: "2026-11-28T09:20:00Z",
      status: "sin cambios: trajo 10 rangos y había 13948",
    },
  ],
  ...o,
})
const account = (o: Record<string, unknown> = {}) => ({
  user_id: USER,
  player_id: PLAYER,
  alias: "Kyan",
  ip: "192.0.2.10",
  category: "vpn",
  source: "x4b_vpn",
  first_seen_at: "2026-11-28T00:00:00Z",
  last_seen_at: "2026-11-28T01:00:00Z",
  times: 2,
  excepted: false,
  ...o,
})
const period = { accounts: 120, marked: { vpn: 3, datacenter: 1 }, blocks: 0 }
const put = vi.fn()
const posted = vi.fn()
const accountsQuery = vi.fn()

function api(accounts: unknown[] = [account()], blocks: unknown[] = []) {
  server.use(
    http.get(`${API}/api/v1/admin/vpn/config`, () =>
      HttpResponse.json(status())
    ),
    http.put(`${API}/api/v1/admin/vpn/config`, async ({ request }) => {
      const body = (await request.json()) as Record<string, unknown>
      put(body)
      return HttpResponse.json(status(body))
    }),
    http.get(`${API}/api/v1/admin/vpn/stats`, () =>
      HttpResponse.json({ 7: period, 14: { ...period, blocks: 4 } })
    ),
    http.get(`${API}/api/v1/admin/vpn/accounts`, ({ request }) => {
      accountsQuery(Object.fromEntries(new URL(request.url).searchParams))
      return HttpResponse.json(envelope(accounts))
    }),
    http.get(`${API}/api/v1/admin/vpn/exceptions`, () =>
      HttpResponse.json(envelope([]))
    ),
    http.get(`${API}/api/v1/admin/vpn/blocks`, () =>
      HttpResponse.json(envelope(blocks))
    ),
    http.post(`${API}/api/v1/admin/vpn/exceptions`, async ({ request }) => {
      posted(await request.json())
      return HttpResponse.json(
        { id: "eeeeeeee-0000-4000-8000-000000000165" },
        { status: 201 }
      )
    })
  )
}

describe("VpnTab", () => {
  it("muestra el modo, los números y las listas, con la que quedó sin cambios", async () => {
    api()
    renderWithQuery(<VpnTab />)
    expect(await screen.findByText("Solo marca")).toBeInTheDocument()
    expect(
      (await screen.findByText("Últimos 7 días:")).closest("li")!
    ).toHaveTextContent(
      "120 cuentas usaron la web; marcadas: VPN: 3, Datacenter: 1"
    )
    expect(screen.getByText(/intentos frenados: 4/)).toBeInTheDocument()
    expect(screen.getByText(/11.955 rangos/)).toBeInTheDocument()
    expect(screen.getByText(/sin cambios: trajo 10 rangos/)).toBeInTheDocument()
  })

  it("pasar a frenar pide confirmación", async () => {
    api()
    renderWithQuery(<VpnTab />)
    await userEvent.click(
      await screen.findByRole("button", { name: "Empezar a frenar" })
    )
    const dialog = await screen.findByRole("alertdialog")
    expect(put).not.toHaveBeenCalled()
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Empezar a frenar" })
    )
    await waitFor(() =>
      expect(put).toHaveBeenCalledWith({ mode: "frenar", block_relays: false })
    )
  })

  it("la cuenta marcada recibe una excepción por su ficha, y se filtra por lista", async () => {
    api([
      account(),
      account({
        ip: "192.0.2.11",
        excepted: true,
        alias: "Otro",
        user_id: PLAYER,
        player_id: null,
      }),
    ])
    renderWithQuery(<VpnTab />)
    const row = (await screen.findByText("192.0.2.10")).closest("tr")!
    expect(
      within(screen.getByText("192.0.2.11").closest("tr")!).getByText(
        "Con excepción"
      )
    ).toBeInTheDocument()
    await userEvent.click(
      within(row).getByRole("button", { name: "Dar excepción" })
    )
    const dialog = await screen.findByRole("alertdialog")
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Dar excepción" })
    )
    await waitFor(() =>
      expect(posted).toHaveBeenCalledWith({ player_id: PLAYER })
    )

    await userEvent.click(screen.getByRole("radio", { name: "Datacenter" }))
    await waitFor(() =>
      expect(accountsQuery).toHaveBeenLastCalledWith(
        expect.objectContaining({ category: "datacenter", page: "1" })
      )
    )
  })

  it("los intentos frenados del registro salen sin cuenta", async () => {
    api(
      [],
      [
        {
          id: 1,
          user_id: null,
          player_id: null,
          alias: null,
          ip: "192.0.2.10",
          action: "signup",
          category: "vpn",
          source: "x4b_vpn",
          created_at: "2026-11-28T02:00:00Z",
        },
      ]
    )
    renderWithQuery(<VpnTab />)
    expect(await screen.findByText("Crear cuenta")).toBeInTheDocument()
    expect(screen.getByText("Sin cuenta")).toBeInTheDocument()
  })
})
