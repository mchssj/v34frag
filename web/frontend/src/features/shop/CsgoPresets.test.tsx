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
import { session } from "@/test/fakes"
import { renderWithRouter } from "@/test/renderWithRouter"

import type { Preset, PresetItem } from "./csgo"
import { CsgoPresets } from "./CsgoPresets"
import type { Points } from "./types"

// Los presets de CS:GO en el Inventario (replanteo 188).
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
const API = "http://api.test"
const item = (o: Partial<PresetItem>): PresetItem => ({
  id: "csgo-cuchillo-karambit",
  kind: "knife",
  name: "Karambit",
  weapon: "weapon_knife_karambit",
  def_index: 507,
  paint_kit: null,
  rarity: null,
  sticker_kit: null,
  vip_only: false,
  owned: true,
  usable: true,
  cost: 2900,
  cost_before: null,
  ...o,
})
const ak = item({
  id: "csgo-skin-ak47-801",
  kind: "skin",
  name: "AK-47 | Asiimov",
  weapon: "weapon_ak47",
  def_index: null,
  paint_kit: 801,
  rarity: "ancient",
  vip_only: true,
  owned: false,
  usable: false,
  cost: 3600,
})
const lucky = item({
  id: "csgo-sticker-13",
  kind: "sticker",
  name: "Lucky 13",
  weapon: "",
  def_index: null,
  rarity: "rare",
  sticker_kit: 13,
  vip_only: true,
  owned: false,
  usable: false,
  cost: 100,
})
const preset: Preset = {
  id: "00000000-0000-4000-8000-00000000aaaa",
  name: "El de inv_a",
  created_at: "2026-12-14T00:00:00Z",
  updated_at: "2026-12-14T00:00:00Z",
  source: { id: "p1", nick: "inv_a" },
  items: [
    {
      slot: "knife",
      wear: 0.0001,
      seed: 0,
      name_tag: null,
      item: item({}),
      stickers: [],
    },
    {
      slot: "weapon_ak47",
      wear: 0.05,
      seed: 321,
      name_tag: "La de A",
      item: ak,
      stickers: [{ pos: 0, item: lucky }],
    },
  ],
}
const points = {
  points: { balance: 3700 },
} as unknown as Points
let vip = true
let missing: PresetItem[] = [ak, lucky]
const calls: { apply: string[]; buy: string[]; deleted: string[] } = {
  apply: [],
  buy: [],
  deleted: [],
}

const server = setupServer(
  http.get(`${API}/auth/me`, () =>
    HttpResponse.json({ id: "u1", tag: "kyan", role: "user" })
  ),
  http.get(`${API}/api/v1/shop/csgo/loadout`, () =>
    HttpResponse.json({ items: [] })
  ),
  http.get(`${API}/api/v1/shop/csgo/presets`, () =>
    HttpResponse.json({
      items: [preset],
      total: 1,
      page: 1,
      per: 10,
      max: 10,
      vip,
    })
  ),
  http.post(`${API}/api/v1/shop/csgo/presets/:id/apply`, ({ params }) => {
    calls.apply.push(String(params.id))
    const r = { applied: 1, missing, loadout: { items: [] } }
    missing = []
    return HttpResponse.json(r)
  }),
  http.delete(`${API}/api/v1/shop/csgo/presets/:id`, ({ params }) => {
    calls.deleted.push(String(params.id))
    return new HttpResponse(null, { status: 204 })
  }),
  http.post(`${API}/api/v1/shop/items/:id/buy`, ({ params }) => {
    calls.buy.push(String(params.id))
    return HttpResponse.json({
      item: params.id,
      currency: "points",
      price: 100,
      balance: 0,
    })
  })
)
beforeAll(() => {
  server.listen({ onUnhandledRequest: "bypass" })
  tokenStore.setSession(session(1))
})
afterEach(() => {
  server.resetHandlers()
  vi.clearAllMocks()
  vip = true
  missing = [ak, lucky]
  calls.apply = []
  calls.buy = []
  calls.deleted = []
})
afterAll(() => {
  tokenStore.logout()
  server.close()
})

const show = () =>
  renderWithRouter(
    <TooltipProvider>
      <CsgoPresets points={points} onVip={() => {}} />
    </TooltipProvider>
  )

describe("Inventario › CS:GO › Presets", () => {
  it("lista los presets con de dónde salieron y cuánto tienes", async () => {
    await show()
    const lista = await screen.findByRole("list", { name: "Tus presets" })
    expect(within(lista).getByText("El de inv_a")).toBeInTheDocument()
    expect(within(lista).getByText("inv_a")).toBeInTheDocument()
    expect(within(lista).getByText(/Tienes 1 de 3/)).toBeInTheDocument()
    expect(screen.getByText("1 de 10")).toBeInTheDocument()
  })

  it("usar: pone lo que tienes, muestra lo que falta con su precio, compra y vuelve a usar", async () => {
    const { user } = await show()
    await user.click(await screen.findByRole("button", { name: "Usar" }))
    const falta = await screen.findByRole("list", { name: "Lo que falta" })
    expect(within(falta).getByText("Asiimov")).toBeInTheDocument()
    expect(within(falta).getByText("Lucky 13")).toBeInTheDocument()
    expect(screen.getByText(/Todo junto: 3700/)).toBeInTheDocument()
    expect(calls.apply).toEqual([preset.id])
    await user.click(within(falta).getByRole("button", { name: /100/ }))
    await waitFor(() => expect(calls.buy).toEqual(["csgo-sticker-13"]))
    await user.click(screen.getByRole("button", { name: "Usar otra vez" }))
    await waitFor(() => expect(calls.apply).toHaveLength(2))
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        "Listo: tienes puesto «El de inv_a». Se ve desde la próxima ronda."
      )
    )
  })

  it("borrar pide confirmación", async () => {
    const { user } = await show()
    await user.click(await screen.findByRole("button", { name: "Borrar" }))
    const dlg = await screen.findByRole("alertdialog")
    expect(within(dlg).getByText("¿Borrar «El de inv_a»?")).toBeInTheDocument()
    await user.click(within(dlg).getByRole("button", { name: "Borrar" }))
    await waitFor(() => expect(calls.deleted).toEqual([preset.id]))
  })

  it("sin VIP: solo se pueden borrar", async () => {
    vip = false
    await show()
    expect(
      await screen.findByRole("button", { name: "Hazte VIP para usar presets" })
    ).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Usar" })).toBeNull()
    expect(screen.queryByRole("button", { name: "Renombrar" })).toBeNull()
    expect(screen.getByRole("button", { name: "Borrar" })).toBeInTheDocument()
  })
})
