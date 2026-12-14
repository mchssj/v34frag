import { screen, within, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { http, HttpResponse } from "msw"
import { setupServer } from "msw/node"
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest"

import { tokenStore } from "@/auth/tokenStore"
import { session } from "@/test/fakes"
import { renderWithRouter } from "@/test/renderWithRouter"

import type { GameItem, LoadoutEntry } from "./csgo"
import { ShopPage } from "./ShopPage"

// Pestaña CS:GO de la tienda (replanteo 179).
const API = "http://api.test"
const knife = (o: Partial<GameItem>): GameItem => ({
  id: "csgo-cuchillo-karambit",
  kind: "knife",
  name: "Karambit",
  weapon: "weapon_knife_karambit",
  def_index: 507,
  paint_kit: null,
  rarity: null,
  vip_only: false,
  price: 1000,
  vip_points_price: 750,
  vip_price: null,
  owned: false,
  usable: false,
  sticker_kit: null,
  placed_on: [],
  ...o,
})
const knives = [
  knife({ owned: true, usable: true }),
  knife({
    id: "csgo-cuchillo-butterfly",
    name: "Butterfly Knife",
    weapon: "weapon_knife_butterfly",
    def_index: 515,
  }),
]
const skins: GameItem[] = [
  knife({
    id: "csgo-skin-ak47-801",
    kind: "skin",
    name: "AK-47 | Asiimov",
    weapon: "weapon_ak47",
    def_index: null,
    paint_kit: 801,
    rarity: "ancient",
    vip_only: true,
    price: null,
    vip_points_price: null,
    vip_price: 500,
  }),
]
const stickers: GameItem[] = [
  knife({
    id: "csgo-sticker-13",
    kind: "sticker",
    name: "Lucky 13",
    weapon: "",
    def_index: null,
    rarity: "rare",
    vip_only: true,
    price: null,
    vip_points_price: null,
    vip_price: 150,
    sticker_kit: 13,
    owned: true,
    usable: true,
  }),
  knife({
    id: "csgo-sticker-37",
    kind: "sticker",
    name: "Crown (Foil)",
    weapon: "",
    def_index: null,
    rarity: "legendary",
    vip_only: true,
    price: null,
    vip_points_price: null,
    vip_price: 5000,
    sticker_kit: 37,
  }),
]
const mods = { name_tag: null, stattrak: false, kills: 0, stickers: [] }
let loadout: LoadoutEntry[] = []
let itemMods: unknown[] = []
const calls: {
  buy: string[]
  put: unknown[]
  mods: unknown[]
  stickers: unknown[]
  catalog: URLSearchParams[]
} = { buy: [], put: [], mods: [], stickers: [], catalog: [] }
const w = { balance: 1000, earned: 1000, mixes: 10, granted: 0, spent: 0 }

const server = setupServer(
  http.get(`${API}/auth/me`, () =>
    HttpResponse.json({ id: "u1", tag: "kyan", role: "user" })
  ),
  http.get(`${API}/api/v1/me/profile`, () =>
    HttpResponse.json({ player: null, details: { avatar_url: null } })
  ),
  http.get(`${API}/api/v1/shop/items`, () =>
    HttpResponse.json({
      items: [],
      total: 0,
      page: 1,
      per: 400,
      sort: "sort",
      order: "asc",
      weekly_ends: "2026-11-23T03:00:00.000Z",
    })
  ),
  http.get(`${API}/api/v1/shop/config`, () =>
    HttpResponse.json({ weekly_discount: 20, per_mix: 10 })
  ),
  http.get(`${API}/api/v1/me/points`, () =>
    HttpResponse.json({
      vip: false,
      has_player: true,
      points: w,
      vip_coins: { ...w, balance: 0 },
    })
  ),
  http.get(`${API}/api/v1/me/cosmetics`, () =>
    HttpResponse.json({
      frame: null,
      avatar: null,
      background: null,
      theme: null,
      name: null,
      stickers: [],
    })
  ),
  http.get(`${API}/api/v1/me/custom`, () =>
    HttpResponse.json({ avatar: [], background: [] })
  ),
  http.get(`${API}/api/v1/shop/csgo`, ({ request }) => {
    const u = new URL(request.url)
    calls.catalog.push(u.searchParams)
    const kind = u.searchParams.get("kind")
    const q = (u.searchParams.get("q") ?? "").toLowerCase()
    // Como la API: busca, filtra y cuenta en el servidor.
    const all = (
      kind === "skin" ? skins : kind === "sticker" ? stickers : knives
    ).filter(
      (i) =>
        (!q || i.name.toLowerCase().includes(q)) &&
        (u.searchParams.get("owned") !== "true" || i.owned)
    )
    const rarities: Record<string, number> = {}
    for (const i of all)
      if (i.rarity) rarities[i.rarity] = (rarities[i.rarity] ?? 0) + 1
    return HttpResponse.json({
      total: all.length,
      rarities,
      items: all,
      weapons:
        kind === "skin"
          ? [{ weapon: "weapon_ak47", name: "AK-47", skins: 1 }]
          : [],
      vip: false,
    })
  }),
  http.get(`${API}/api/v1/shop/csgo/loadout`, () =>
    HttpResponse.json({ items: loadout })
  ),
  http.get(`${API}/api/v1/shop/csgo/mods`, () =>
    HttpResponse.json({ items: itemMods })
  ),
  http.put(`${API}/api/v1/shop/csgo/loadout`, async ({ request }) => {
    const b = (await request.json()) as { slot: string; item: string | null }
    calls.put.push(b)
    const k = knives.find((i) => i.id === b.item)
    loadout = k
      ? [
          {
            slot: "knife",
            item_id: k.id,
            kind: "knife",
            name: k.name,
            weapon: k.weapon,
            def_index: k.def_index,
            paint_kit: null,
            rarity: null,
            wear: 0.0001,
            seed: 0,
            usable: true,
            ...mods,
          },
        ]
      : []
    return HttpResponse.json({ items: loadout })
  }),
  http.put(`${API}/api/v1/shop/csgo/items/:id/mods`, async ({ request }) => {
    calls.mods.push(await request.json())
    return HttpResponse.json({ items: loadout })
  }),
  http.put(
    `${API}/api/v1/shop/csgo/items/:id/stickers`,
    async ({ request, params }) => {
      calls.stickers.push({
        id: params.id,
        ...((await request.json()) as object),
      })
      return HttpResponse.json({ items: loadout })
    }
  ),
  http.post(`${API}/api/v1/shop/items/:id/buy`, ({ params }) => {
    calls.buy.push(String(params.id))
    return HttpResponse.json({
      item: params.id,
      currency: "points",
      price: 1000,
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
  loadout = []
  itemMods = []
  skins[0] = { ...skins[0]!, owned: false, usable: false }
  calls.buy = []
  calls.put = []
  calls.mods = []
  calls.stickers = []
  calls.catalog = []
})
afterAll(() => {
  tokenStore.logout()
  server.close()
})

describe("Tienda › CS:GO", () => {
  // (replanteo 189)
  it("con CS:GO deshabilitado, la pestaña sale apagada", async () => {
    server.use(
      http.get(`${API}/api/v1/games`, () =>
        HttpResponse.json({
          items: [
            { code: "v34", name: "CS:S v34", enabled: true, changed_at: null },
            { code: "csgo", name: "CS:GO", enabled: false, changed_at: null },
          ],
          total: 2,
          page: 1,
          per: 50,
        })
      )
    )
    await renderWithRouter(<ShopPage />)
    const tab = await screen.findByRole("button", { name: /CS:GO/ })
    await waitFor(() => expect(tab).toBeDisabled())
    expect(tab).toHaveTextContent("Deshabilitado")
  })

  it("el catálogo va de a 60 por página, con Anterior y Siguiente (Daniel, 2026-12-13)", async () => {
    server.use(
      http.get(`${API}/api/v1/shop/csgo`, ({ request }) => {
        const u = new URL(request.url)
        calls.catalog.push(u.searchParams)
        const page = Number(u.searchParams.get("page") ?? 1)
        const per = Number(u.searchParams.get("per") ?? 60)
        const all = Array.from({ length: 150 }, (_, n) =>
          knife({ id: `csgo-cuchillo-x${n}`, name: `Cuchillo ${n}` })
        )
        return HttpResponse.json({
          total: all.length,
          page,
          per,
          rarities: {},
          items: all.slice((page - 1) * per, page * per),
          weapons: [],
          vip: false,
        })
      })
    )
    const user = userEvent.setup()
    await renderWithRouter(<ShopPage />)
    await user.click(await screen.findByRole("button", { name: /CS:GO/ }))
    const pages = await screen.findByRole("navigation", { name: "Páginas" })
    expect(within(pages).getByText("Página 1 de 3")).toBeInTheDocument()
    expect(
      await screen.findByRole("button", { name: "Ver Cuchillo 0" })
    ).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Ver Cuchillo 60" })).toBeNull()
    await user.click(within(pages).getByRole("button", { name: "Siguiente" }))
    expect(
      await screen.findByRole("button", { name: "Ver Cuchillo 60" })
    ).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Ver Cuchillo 0" })).toBeNull()
    // Cada página se pide una vez, y la siguiente antes de tiempo (la 2 con la 1 a la vista, la 3 con la 2).
    await waitFor(() =>
      expect(
        calls.catalog.map((c) => [c.get("page") ?? "1", c.get("per")])
      ).toEqual([
        ["1", "60"],
        ["2", "60"],
        ["3", "60"],
      ])
    )
  })

  it("los cuchillos se piden sin el arma elegida de las skins (QA 2026-12-10)", async () => {
    await renderWithRouter(<ShopPage />)
    await userEvent
      .setup()
      .click(await screen.findByRole("button", { name: /CS:GO/ }))
    await waitFor(() =>
      expect(calls.catalog.some((p) => p.get("kind") === "knife")).toBe(true)
    )
    for (const p of calls.catalog.filter((p) => p.get("kind") === "knife"))
      expect(p.get("weapon")).toBeNull()
  })

  it("pone un cuchillo que tienes y compra otro (y lo deja puesto)", async () => {
    const user = userEvent.setup()
    await renderWithRouter(<ShopPage />)
    await user.click(await screen.findByRole("button", { name: /CS:GO/ }))
    // Cada tarjeta tiene la imagen del juego y abre su ficha.
    const karambit = await screen.findByRole("button", { name: "Ver Karambit" })
    expect(karambit.querySelector("img")?.getAttribute("src")).toBe(
      "/csgo/csgo-cuchillo-karambit.webp"
    )
    await user.click(karambit)
    let dialog = await screen.findByRole("dialog")
    await user.click(within(dialog).getByRole("button", { name: "Ponérmelo" }))
    expect(calls.put).toEqual([
      { slot: "knife", item: "csgo-cuchillo-karambit" },
    ])
    expect(
      await screen.findByRole("heading", { name: "Tu equipo en CS:GO" })
    ).toBeInTheDocument()

    const butterfly = screen.getByRole("button", {
      name: "Ver Butterfly Knife",
    })
    expect(within(butterfly).getByText(/1.?000/)).toBeInTheDocument()
    await user.click(butterfly)
    dialog = await screen.findByRole("dialog")
    expect(within(dialog).getByText(/Te quedan/)).toBeInTheDocument()
    await user.click(
      within(dialog).getByRole("button", { name: /Comprar por 1.?000 puntos/ })
    )
    await vi_wait(() => calls.put.length === 2)
    expect(calls.buy).toEqual(["csgo-cuchillo-butterfly"])
    expect(calls.put[1]).toEqual({
      slot: "knife",
      item: "csgo-cuchillo-butterfly",
    })
  })

  it("las skins piden VIP, con el selector de armas", async () => {
    const user = userEvent.setup()
    await renderWithRouter(<ShopPage />)
    await user.click(await screen.findByRole("button", { name: /CS:GO/ }))
    await user.click(await screen.findByRole("button", { name: /Skins/ }))
    expect(
      await screen.findByRole("button", { name: /AK-47\s*1 skins/ })
    ).toHaveAttribute("aria-pressed", "true")
    const ak = await screen.findByRole("button", {
      name: "Ver AK-47 | Asiimov",
    })
    expect(within(ak).getByText("Encubierta")).toBeInTheDocument()
    expect(within(ak).getByText(/500/)).toBeInTheDocument()
    await user.click(ak)
    const dialog = await screen.findByRole("dialog")
    expect(
      within(dialog).getByRole("button", { name: /Hazte VIP/ })
    ).toBeInTheDocument()
    expect(within(dialog).queryByRole("button", { name: /Comprar/ })).toBeNull()
  })

  it("se prueba en la vista previa, en el lugar de lo que tienes puesto", async () => {
    loadout = [
      {
        slot: "knife",
        item_id: "csgo-cuchillo-karambit",
        kind: "knife",
        name: "Karambit",
        weapon: "weapon_knife_karambit",
        def_index: 507,
        paint_kit: null,
        rarity: null,
        wear: 0.0001,
        seed: 0,
        usable: true,
        ...mods,
      },
    ]
    const user = userEvent.setup()
    await renderWithRouter(<ShopPage />)
    await user.click(await screen.findByRole("button", { name: /CS:GO/ }))
    // Sin probar nada, la vista previa muestra tu cuchillo.
    const equipo = await screen.findByRole("list", {
      name: "Tu equipo en la vista previa",
    })
    expect(await within(equipo).findByText("Karambit")).toBeInTheDocument()

    await user.click(
      await screen.findByRole("button", { name: "Ver Butterfly Knife" })
    )
    const dialog = await screen.findByRole("dialog")
    await user.click(
      within(dialog).getByRole("button", { name: "Probar en la vista previa" })
    )
    expect(
      await screen.findByText("Probando: Butterfly Knife")
    ).toBeInTheDocument()
    // El Butterfly ocupa el lugar del Karambit.
    expect(within(equipo).getByText("Butterfly Knife")).toBeInTheDocument()
    expect(within(equipo).queryByText("Karambit")).toBeNull()
    await user.click(screen.getByRole("button", { name: "Dejar de probar" }))
    expect(within(equipo).getByText("Karambit")).toBeInTheDocument()
    expect(calls.put).toEqual([])
  })

  it("los stickers tienen su pestaña, con la rareza del juego y el precio en puntos", async () => {
    const user = userEvent.setup()
    await renderWithRouter(<ShopPage />)
    await user.click(await screen.findByRole("button", { name: /CS:GO/ }))
    await user.click(
      within(
        await screen.findByRole("navigation", { name: "Cuchillos o skins" })
      ).getByRole("button", { name: /^Stickers/ })
    )
    const crown = await screen.findByRole("button", {
      name: "Ver Crown (Foil)",
    })
    expect(within(crown).getByText("Exótico")).toBeInTheDocument()
    expect(within(crown).getByText(/5.?000/)).toBeInTheDocument()
    expect(crown.querySelector("img")?.getAttribute("src")).toBe(
      "/csgo/csgo-sticker-37.webp"
    )
    // La búsqueda va a la API (QA 2026-12-10: antes bajaba los 6945 y buscaba en la página).
    await user.type(screen.getByRole("textbox", { name: "Buscar" }), "lucky")
    expect(
      await screen.findByRole("button", { name: "Ver Lucky 13" })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Ver Crown (Foil)" })
    ).toBeNull()
  })

  it("en el Inventario, una búsqueda sin resultados no dice que no tienes nada (QA 2026-12-11)", async () => {
    const user = userEvent.setup()
    await renderWithRouter(<ShopPage mode="inventory" />)
    await user.click(await screen.findByRole("button", { name: /CS:GO/ }))
    await screen.findByRole("button", { name: "Ver Karambit" })
    const buscar = screen.getByRole("textbox", { name: "Buscar" })
    // Más de 40 letras, la API las rechaza: el campo no las deja escribir.
    expect(buscar).toHaveAttribute("maxlength", "40")
    await user.type(buscar, "zzz")
    expect(
      await screen.findByText("Nada coincide con el filtro.")
    ).toBeInTheDocument()
    expect(screen.queryByText("Todavía no tienes nada de esto.")).toBeNull()
  })

  it("Ajustar: nombre, StatTrak y un sticker en la AK", async () => {
    loadout = [
      {
        slot: "weapon_ak47",
        item_id: "csgo-skin-ak47-801",
        kind: "skin",
        name: "AK-47 | Asiimov",
        weapon: "weapon_ak47",
        def_index: null,
        paint_kit: 801,
        rarity: "ancient",
        wear: 0.05,
        seed: 7,
        usable: true,
        ...mods,
        kills: 12,
      },
    ]
    const user = userEvent.setup()
    await renderWithRouter(<ShopPage />)
    await user.click(await screen.findByRole("button", { name: /CS:GO/ }))
    await user.click(
      await screen.findByRole("button", { name: "Ajustar AK-47 | Asiimov" })
    )
    const dialog = await screen.findByRole("dialog")
    const guardar = within(dialog).getByRole("button", { name: "Guardar" })
    expect(guardar).toBeDisabled()
    expect(within(dialog).getByText("12 kills")).toBeInTheDocument()
    await user.type(
      within(dialog).getByPlaceholderText("Sin nombre"),
      'Mi "Bebé"'
    )
    expect(within(dialog).getByText(/sin comillas/)).toBeInTheDocument()
    expect(guardar).toBeDisabled()
    await user.clear(within(dialog).getByPlaceholderText("Sin nombre"))
    await user.type(
      within(dialog).getByPlaceholderText("Sin nombre"),
      "Mi Bebé"
    )
    await user.click(within(dialog).getByRole("switch", { name: "StatTrak" }))
    await user.click(
      within(dialog).getByRole("button", { name: /Lugar 1: vacío/ })
    )
    const mine = await within(dialog).findByRole("list", {
      name: "Tus stickers",
    })
    await user.click(within(mine).getByRole("button", { name: /Lucky 13/ }))
    expect(
      within(dialog).getByRole("button", { name: /Lugar 1: Lucky 13/ })
    ).toBeInTheDocument()
    await user.click(guardar)
    await vi_wait(() => calls.stickers.length === 1)
    expect(calls.put).toEqual([])
    expect(calls.mods).toEqual([{ name: "Mi Bebé", stattrak: true }])
    expect(calls.stickers).toEqual([
      {
        id: "csgo-skin-ak47-801",
        stickers: ["csgo-sticker-13", null, null, null],
      },
    ])
  })

  it("los stickers son de cada skin: se ajusta una que no tienes puesta y se repite uno (Daniel, 2026-12-13)", async () => {
    skins[0] = { ...skins[0]!, owned: true, usable: true }
    itemMods = [
      {
        item_id: "csgo-skin-ak47-801",
        ...mods,
        stickers: [
          {
            pos: 0,
            id: "csgo-sticker-13",
            name: "Lucky 13",
            sticker_kit: 13,
            rarity: "rare",
          },
        ],
      },
    ]
    const user = userEvent.setup()
    await renderWithRouter(<ShopPage />)
    await user.click(await screen.findByRole("button", { name: /CS:GO/ }))
    await user.click(await screen.findByRole("button", { name: /Skins/ }))
    await user.click(
      await screen.findByRole("button", { name: "Ver AK-47 | Asiimov" })
    )
    await user.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: /Ajustar/,
      })
    )
    const dialog = await screen.findByRole("dialog")
    expect(within(dialog).getByText(/No la tienes puesta/)).toBeInTheDocument()
    expect(within(dialog).queryByRole("slider")).toBeNull()
    expect(
      within(dialog).queryByRole("button", { name: /Volver al de siempre/ })
    ).toBeNull()
    expect(
      within(dialog).getByRole("button", { name: /Lugar 1: Lucky 13/ })
    ).toBeInTheDocument()
    await user.click(
      within(dialog).getByRole("button", { name: /Lugar 2: vacío/ })
    )
    const mine = await within(dialog).findByRole("list", {
      name: "Tus stickers",
    })
    await user.click(within(mine).getByRole("button", { name: /Lucky 13/ }))
    await user.click(within(dialog).getByRole("button", { name: "Guardar" }))
    await vi_wait(() => calls.stickers.length === 1)
    expect(calls.put).toEqual([])
    expect(calls.stickers).toEqual([
      {
        id: "csgo-skin-ak47-801",
        stickers: ["csgo-sticker-13", "csgo-sticker-13", null, null],
      },
    ])
  })
})

async function vi_wait(ok: () => boolean) {
  for (let i = 0; i < 50 && !ok(); i++)
    await new Promise((r) => setTimeout(r, 20))
}
