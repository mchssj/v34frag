import { screen, waitFor } from "@testing-library/react"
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
import { setGame } from "@/features/shell/lib/game"
import { BanDialog } from "./BanDialog"

// Banear una cuenta sin ficha (2026-11-26, bitácora 2026-11-26-banear-cuenta-sin-ficha).
const API = "http://api.test"
const server = setupServer()
beforeAll(() => server.listen({ onUnhandledRequest: "error" }))
afterEach(() => {
  server.resetHandlers()
  vi.clearAllMocks()
  setGame("v34")
})
afterAll(() => server.close())

const USER = "11111111-1111-4111-8111-111111111111"
const PLAYER = "22222222-2222-4222-8222-222222222222"
const page = (items: unknown[]) => ({
  items,
  total: items.length,
  page: 1,
  per: 25,
  sort: "alias",
  order: "asc",
})
const ban = {
  id: "33333333-3333-4333-8333-333333333333",
  player: { id: PLAYER, alias: "Tormenta" },
  nick: null,
  steam_id: null,
  reason: "Evasión de ban: Multicuenta",
  reason_code: "ban_evasion" as const,
  description: "Multicuenta",
  permanent: true,
  expires_at: null,
  status: "active",
}
const order: string[] = []
const createdPlayer = vi.fn()
const createdBan = vi.fn()

function api() {
  server.use(
    http.get(`${API}/api/v1/players`, () => HttpResponse.json(page([]))),
    http.get(`${API}/api/v1/bans`, () => HttpResponse.json(page([]))),
    http.get(`${API}/api/v1/admin/users`, ({ request }) => {
      const q = new URL(request.url).searchParams
      expect(q.get("has_player")).toBe("false")
      return HttpResponse.json(
        page([
          {
            id: USER,
            alias: "Tormenta",
            role: "user",
            alias_changed_at: null,
            player_id: null,
            steam_id: null,
            vip: null,
            streamer: false,
          },
        ])
      )
    }),
    http.post(`${API}/api/v1/admin/players`, async ({ request }) => {
      order.push("ficha")
      createdPlayer(await request.json())
      return HttpResponse.json(
        { id: PLAYER, nick: "Tormenta" },
        { status: 201 }
      )
    }),
    http.post(`${API}/api/v1/admin/bans`, async ({ request }) => {
      order.push("baneo")
      createdBan(await request.json())
      return HttpResponse.json(ban, { status: 201 })
    })
  )
}

describe("BanDialog: cuenta sin ficha", () => {
  // Es la primera del archivo: con toda la tanda corriendo, arrancar el diálogo pasa de los 5 s.
  it("la busca, le crea la ficha y después la banea", async () => {
    api()
    renderWithQuery(<BanDialog canPermanent accounts onClose={vi.fn()} />)
    await userEvent.type(screen.getByLabelText("Jugador o SteamID"), "Torm")
    await userEvent.click(
      await screen.findByRole("radio", { name: /Tormenta/ })
    )
    // Motivo desde el dropdown (replanteo 170) + descripción libre.
    await userEvent.click(screen.getByRole("combobox", { name: "Motivo" }))
    await userEvent.click(
      await screen.findByRole("option", { name: /Evasión de ban/ })
    )
    await userEvent.type(screen.getByLabelText(/^Descripción/), "Multicuenta")
    await userEvent.click(screen.getByText("Permanente"))
    await userEvent.click(screen.getByRole("button", { name: "Banear" }))
    await waitFor(() => expect(createdBan).toHaveBeenCalled())
    expect(order).toEqual(["ficha", "baneo"])
    expect(createdPlayer).toHaveBeenCalledWith({
      nick: "Tormenta",
      user_id: USER,
      force: false,
    })
    expect(createdBan).toHaveBeenCalledWith({
      reason_code: "ban_evasion",
      description: "Multicuenta",
      permanent: true,
      player_id: PLAYER,
      game: "v34",
    })
  }, 15_000)

  // (replanteo 183) Cada juego tiene sus baneos; la casilla lo pone en todos.
  it.each([
    [false, "csgo"],
    [true, null],
  ])("con CS:GO arriba y la casilla en %s manda game %s", async (all, game) => {
    api()
    setGame("csgo")
    renderWithQuery(
      <BanDialog
        canPermanent
        fixed={{ kind: "player", id: PLAYER, label: "Tormenta" }}
        onClose={vi.fn()}
      />
    )
    const check = screen.getByRole("checkbox", {
      name: "Banear en todos los juegos",
    })
    expect(check).not.toBeChecked()
    if (all) await userEvent.click(check)
    await userEvent.click(screen.getByRole("combobox", { name: "Motivo" }))
    await userEvent.click(await screen.findByRole("option", { name: /Cheats/ }))
    await userEvent.click(screen.getByRole("button", { name: "Banear" }))
    await waitFor(() =>
      expect(createdBan).toHaveBeenCalledWith(expect.objectContaining({ game }))
    )
  })

  it("el aviso dice que el servidor lo echa (sin syncbans)", () => {
    api()
    renderWithQuery(<BanDialog canPermanent onClose={vi.fn()} />)
    expect(
      screen.getByText(/el servidor lo\s+echa en 5 minutos como mucho/)
    ).toBeInTheDocument()
    expect(screen.queryByText(/syncbans/)).not.toBeInTheDocument()
  })

  it("al elegir motivo muestra el recomendado y el link a las reglas", async () => {
    api()
    renderWithQuery(<BanDialog canPermanent onClose={vi.fn()} />)
    await userEvent.click(screen.getByRole("combobox", { name: "Motivo" }))
    await userEvent.click(
      await screen.findByRole("option", { name: /Trolear/ })
    )
    expect(screen.getByText(/Recomendado: 1–12 h/)).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "Ver reglas de moderación" })
    ).toHaveAttribute("href", "/help/soporte/reglas-de-moderacion")
  })

  it("al soporte, con cheats, le pide pasar el caso a un moderador", async () => {
    api()
    server.use(
      http.get(`${API}/api/v1/admin/bans/limits`, () =>
        HttpResponse.json({
          max_minutes: 120,
          max_bans: 3,
          window_days: 7,
          updated_at: null,
          updated_by: null,
        })
      )
    )
    renderWithQuery(
      <BanDialog canPermanent={false} support onClose={vi.fn()} />
    )
    await userEvent.click(screen.getByRole("combobox", { name: "Motivo" }))
    await userEvent.click(await screen.findByRole("option", { name: /Cheats/ }))
    expect(
      screen.getByText(/Pásale el caso a un moderador/)
    ).toBeInTheDocument()
    expect(screen.queryByText(/Recomendado:/)).not.toBeInTheDocument()
  })

  it('con "Otros" la descripción es obligatoria', async () => {
    api()
    renderWithQuery(<BanDialog canPermanent accounts onClose={vi.fn()} />)
    await userEvent.type(screen.getByLabelText("Jugador o SteamID"), "Torm")
    await userEvent.click(
      await screen.findByRole("radio", { name: /Tormenta/ })
    )
    await userEvent.click(screen.getByRole("combobox", { name: "Motivo" }))
    await userEvent.click(
      await screen.findByRole("option", { name: /^Otros$/ })
    )
    // Sin descripción: el botón queda deshabilitado y aparece el aviso.
    expect(screen.getByRole("button", { name: "Banear" })).toBeDisabled()
    expect(
      screen.getByText(/Con "Otros" la descripción es obligatoria/)
    ).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText(/^Descripción/), "caso aparte")
    expect(screen.getByRole("button", { name: "Banear" })).toBeEnabled()
  })
})
