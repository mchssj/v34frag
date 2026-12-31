import { screen, waitFor, within } from "@testing-library/react"
import { http, HttpResponse } from "msw"
import { setupServer } from "msw/node"
import { toast } from "sonner"
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest"

import { tokenStore } from "@/auth/tokenStore"
import { TooltipProvider } from "@/components/ui/tooltip"
import type { PlayerInventory } from "@/features/shop/csgo"
import { session } from "@/test/fakes"
import { renderWithRouter } from "@/test/renderWithRouter"

import { CsgoInventory } from "./CsgoInventoryTab"

// La pestaña Inventario del perfil con CS:GO elegido (replanteo 188).
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
const API = "http://api.test"
const PLAYER = "00000000-0000-4000-8000-0000000ccca1"
const ak = {
  slot: "weapon_ak47",
  item_id: "csgo-skin-ak47-801",
  kind: "skin" as const,
  name: "AK-47 | Asiimov",
  weapon: "weapon_ak47",
  def_index: null,
  paint_kit: 801,
  rarity: "ancient",
  wear: 0.05,
  seed: 321,
  usable: true,
  name_tag: "La de A",
  stattrak: true,
  kills: 12,
  stickers: [
    {
      pos: 0,
      id: "csgo-sticker-13",
      name: "Lucky 13",
      sticker_kit: 13,
      rarity: "rare",
    },
  ],
}
const inv = (o: Partial<PlayerInventory> = {}): PlayerInventory => ({
  account: true,
  hidden: false,
  mine: false,
  public: true,
  loadout: [ak],
  items: [
    {
      id: ak.item_id,
      kind: "skin",
      name: ak.name,
      weapon: ak.weapon,
      def_index: null,
      paint_kit: 801,
      rarity: "ancient",
      sticker_kit: null,
      usable: true,
      equipped: true,
      name_tag: ak.name_tag,
      stattrak: true,
      kills: 12,
      stickers: ak.stickers,
    },
  ],
  total: 31,
  page: 1,
  per: 30,
  counts: { skin: 31, knife: 1, glove: 4, sticker: 2 },
  ...o,
})
let current = inv()
let vip = true
const calls: {
  pages: URLSearchParams[]
  saved: unknown[]
  visibility: unknown[]
} = {
  pages: [],
  saved: [],
  visibility: [],
}

const server = setupServer(
  http.get(`${API}/auth/me`, () =>
    HttpResponse.json({ id: "u1", tag: "kyan", role: "user" })
  ),
  http.get(`${API}/api/v1/players/:id/csgo/inventory`, ({ request }) => {
    calls.pages.push(new URL(request.url).searchParams)
    return HttpResponse.json(current)
  }),
  http.get(`${API}/api/v1/shop/csgo/presets`, () =>
    HttpResponse.json({
      items: [],
      total: 0,
      page: 1,
      per: 10,
      max: 10,
      vip,
    })
  ),
  http.post(`${API}/api/v1/shop/csgo/presets`, async ({ request }) => {
    calls.saved.push(await request.json())
    return HttpResponse.json(
      {
        id: "p1",
        name: "El de inv_a",
        created_at: "x",
        updated_at: "x",
        source: null,
        items: [],
      },
      { status: 201 }
    )
  }),
  http.put(
    `${API}/api/v1/shop/csgo/inventory/visibility`,
    async ({ request }) => {
      const b = (await request.json()) as { public: boolean }
      calls.visibility.push(b)
      return HttpResponse.json(b)
    }
  )
)
beforeAll(() => {
  server.listen({ onUnhandledRequest: "bypass" })
  tokenStore.setSession(session(1))
})
afterEach(() => {
  server.resetHandlers()
  vi.clearAllMocks()
  current = inv()
  vip = true
  calls.pages = []
  calls.saved = []
  calls.visibility = []
})
afterAll(() => {
  tokenStore.logout()
  server.close()
})

const show = () =>
  renderWithRouter(
    <TooltipProvider>
      <CsgoInventory playerId={PLAYER} alias="inv_a" />
    </TooltipProvider>
  )

describe("Perfil › Inventario (CS:GO)", () => {
  it("muestra lo puesto (con stickers, nombre y StatTrak) y el inventario de a 30", async () => {
    const { user } = await show()
    const equipo = await screen.findByRole("list", {
      name: "El equipo de inv_a",
    })
    expect(within(equipo).getByText("Asiimov")).toBeInTheDocument()
    expect(screen.getAllByText("StatTrak™ 12").length).toBeGreaterThan(0)
    expect(screen.getAllByText("“La de A”").length).toBeGreaterThan(0)
    const lista = screen.getByRole("list", { name: "Lo que tiene" })
    expect(within(lista).getByText("Puesto")).toBeInTheDocument()
    expect(screen.getByRole("radio", { name: "Skins (31)" })).toBeChecked()
    // 31 skins: dos páginas.
    expect(screen.getByText("Página 1 de 2")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Siguiente" }))
    await screen.findByText("Página 2 de 2")
    expect(calls.pages.at(-1)?.get("page")).toBe("2")
    await user.click(screen.getByRole("radio", { name: "Stickers (2)" }))
    await screen.findByText("Página 1 de 2")
    expect(calls.pages.at(-1)?.get("kind")).toBe("sticker")
    expect(calls.pages.at(-1)?.get("page")).toBe("1")
    await user.click(screen.getByRole("radio", { name: "Guantes (4)" }))
    await waitFor(() => expect(calls.pages.at(-1)?.get("kind")).toBe("glove"))
    // No es tuyo: sin el interruptor.
    expect(screen.queryByRole("switch")).toBeNull()
  })

  it("lo puesto va de a 10, con su paginador", async () => {
    current = inv({
      loadout: Array.from({ length: 12 }, (_, i) => ({
        ...ak,
        slot: `weapon_${i}`,
        name: `Arma | Skin ${i}`,
      })),
      total: 1,
    })
    const { user } = await show()
    const equipo = await screen.findByRole("list", {
      name: "El equipo de inv_a",
    })
    const nombres = () =>
      within(equipo)
        .getAllByText(/^Skin \d+$/)
        .map((e) => e.textContent)
    expect(nombres()).toHaveLength(10)
    await user.click(screen.getByRole("button", { name: "Siguiente" }))
    expect(nombres()).toEqual(["Skin 10", "Skin 11"])
    expect(screen.getByText("Página 2 de 2")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Siguiente" })).toBeDisabled()
  })

  it("un VIP lo copia como preset con un nombre", async () => {
    const { user } = await show()
    await user.click(
      await screen.findByRole("button", { name: /Copiar como preset/ })
    )
    const nombre = await screen.findByRole("textbox", {
      name: /Nombre del preset/,
    })
    expect(nombre).toHaveValue("El de inv_a")
    await user.clear(nombre)
    await user.type(nombre, "AK con Lucky")
    await user.click(screen.getByRole("button", { name: "Guardar" }))
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        "Guardado en tus presets",
        expect.anything()
      )
    )
    expect(calls.saved).toEqual([{ name: "AK con Lucky", player: PLAYER }])
  })

  it("sin VIP: Hazte VIP en lugar de copiar", async () => {
    vip = false
    await show()
    expect(
      await screen.findByRole("button", { name: "Hazte VIP para copiarlo" })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: /Copiar como preset/ })
    ).toBeNull()
  })

  it("el tuyo: el interruptor lo oculta y se guarda lo tuyo, sin jugador", async () => {
    current = inv({ mine: true })
    const { user } = await show()
    const sw = await screen.findByRole("switch")
    expect(sw).toBeChecked()
    await user.click(sw)
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Ocultaste tu inventario")
    )
    expect(calls.visibility).toEqual([{ public: false }])
    await user.click(
      screen.getByRole("button", { name: /Guardar como preset/ })
    )
    await user.click(await screen.findByRole("button", { name: "Guardar" }))
    await waitFor(() => expect(calls.saved).toEqual([{ name: "Mi equipo" }]))
  })

  it("oculto o sin cuenta: lo dice y no muestra nada más", async () => {
    current = inv({ hidden: true, loadout: [], items: [], counts: {} })
    const { unmount } = await show()
    expect(await screen.findByText("Inventario oculto")).toBeInTheDocument()
    expect(screen.queryByRole("list")).toBeNull()
    unmount()
    current = inv({ account: false, loadout: [], items: [], counts: {} })
    await show()
    expect(await screen.findByText("Sin inventario")).toBeInTheDocument()
  })
})
