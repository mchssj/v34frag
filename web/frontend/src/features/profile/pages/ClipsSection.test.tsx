import { screen, within } from "@testing-library/react"
import { http, HttpResponse } from "msw"
import { setupServer } from "msw/node"
import type { ReactNode } from "react"
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest"

import type { Schemas } from "@/api/client"
import { renderWithQuery } from "@/test/render"
import { ClipsSection } from "./ClipsSection"

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <a href="#">{children}</a>,
}))

const API = "http://api.test"
const MATCH = "88888888-8888-4888-8888-888888888888"
const ids = ["a", "b", "c", "d"].map(
  (x) => `${x.repeat(8)}-1111-4111-8111-111111111111`
)
const item = (id: string, type: Schemas["Clip"]["type"], map: string) => ({
  clip: {
    id,
    position: 1,
    type,
    priority: 1,
    round: 9,
    round_seconds: 10,
    round_won: true,
    player: null,
    game_nick: "kyan",
    steam_id: null,
    kills: 5,
    kill_ticks: [],
    clutch_vs: null,
    clutch_start_tick: null,
    end_tick: null,
    tickrate: 66,
    demo_seconds: 1,
    video: { status: "done" as const, url: null, embed_url: null, seconds: 20 },
    vip: false,
    review: null,
  },
  match: { id: MATCH, map, played_at: "2026-11-02T20:00:00Z" },
})
const DATA: Schemas["MyClips"] = {
  mode: "auto",
  vip: false,
  max: 3,
  max_vip: 10,
  picked: [],
  shown: [ids[0]!, ids[2]!],
  favorites: [ids[1]!],
  clips: [
    item(ids[0]!, "ace", "de_dust2"),
    item(ids[1]!, "3k", "de_nuke"),
    item(ids[2]!, "4k", "de_train"),
    item(ids[3]!, "3k", "de_aztec"),
  ],
}

const server = setupServer()
beforeAll(() => server.listen({ onUnhandledRequest: "error" }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

function serve(data: Schemas["MyClips"], onPut?: (body: unknown) => void) {
  server.use(
    http.get(`${API}/api/v1/me/clips`, () => HttpResponse.json(data)),
    http.get(`${API}/api/v1/maps`, () =>
      HttpResponse.json({ items: [], total: 0, page: 1, per: 100 })
    ),
    http.get(`${API}/api/v1/me/profile`, () =>
      HttpResponse.json({ player: { nick: "kyan" } })
    ),
    http.put(`${API}/api/v1/me/clips/featured`, async ({ request }) => {
      const body = (await request.json()) as {
        mode: "auto" | "manual"
        ids: string[]
      }
      onPut?.(body)
      return HttpResponse.json({
        ...data,
        mode: body.mode,
        picked: body.ids,
        shown: body.ids,
      })
    })
  )
}

describe("Mi Perfil › Clips", () => {
  it("en automático muestra los que se eligen solos y no deja marcar", async () => {
    serve(DATA)
    renderWithQuery(<ClipsSection />)
    expect(await screen.findByText("2 de 3")).toBeInTheDocument()
    expect(screen.getByRole("radio", { name: /Automático/ })).toHaveAttribute(
      "aria-checked",
      "true"
    )
    const list = screen.getByRole("region", {
      name: "Tus destacados, en orden",
    })
    expect(
      within(list)
        .getAllByRole("listitem")
        .map((li) => li.textContent)
    ).toEqual([
      expect.stringContaining("ACE en de_dust2"),
      expect.stringContaining("4K en de_train"),
    ])
    expect(
      screen.getByRole("button", { name: "Destacar 3K en de_nuke" })
    ).toBeDisabled()
    expect(screen.getByText("Con VIP destacas hasta 10.")).toBeInTheDocument()
  })

  it("con Elijo yo marca, ordena y guarda; al llegar al tope no deja marcar otro", async () => {
    const put = vi.fn()
    serve(DATA, put)
    const { user } = renderWithQuery(<ClipsSection />)
    await user.click(await screen.findByRole("radio", { name: /Elijo yo/ }))
    await user.click(
      screen.getByRole("button", { name: "Destacar 3K en de_nuke" })
    )
    await user.click(
      screen.getByRole("button", { name: "Destacar ACE en de_dust2" })
    )
    await user.click(
      screen.getByRole("button", { name: "Subir ACE en de_dust2" })
    )
    await user.click(
      screen.getByRole("button", { name: "Destacar 4K en de_train" })
    )
    expect(screen.getByText("3 de 3")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Destacar 3K en de_aztec" })
    ).toBeDisabled()
    await user.click(screen.getByRole("button", { name: "Guardar" }))
    await vi.waitFor(() =>
      expect(put).toHaveBeenCalledWith({
        mode: "manual",
        ids: [ids[0], ids[1], ids[2]],
      })
    )
  })

  it.each([true, false])(
    "favoritos: filtra y guarda al tocar la estrella (VIP: %s)",
    async (vip) => {
      const calls: string[] = []
      serve(DATA)
      server.use(
        http.get(`${API}/api/v1/me/profile`, () =>
          HttpResponse.json({ player: { nick: "kyan" }, vip: { active: vip } })
        ),
        http.all(
          `${API}/api/v1/me/clips/:id/favorite`,
          ({ request, params }) => {
            calls.push(`${request.method} ${String(params.id)}`)
            return new HttpResponse(null, { status: 204 })
          }
        )
      )
      const { user } = renderWithQuery(<ClipsSection />)
      const marcar = await screen.findByRole("button", {
        name: "Marcar ACE en de_dust2 como favorito",
      })
      await vi.waitFor(() => expect(marcar).toBeEnabled())
      await user.click(marcar)
      if (vip) {
        await vi.waitFor(() => expect(calls).toEqual([`PUT ${ids[0]}`]))
        expect(screen.getByText("Favoritos (2)")).toBeInTheDocument()
      } else {
        // Sin VIP no se guarda: explica cómo serlo. Sacar uno ya marcado sí se puede.
        expect(await screen.findByText("Cómo ser VIP")).toBeInTheDocument()
        expect(calls).toEqual([])
        await user.click(screen.getAllByRole("button", { name: "Cerrar" })[0]!)
      }
      await user.click(screen.getByRole("button", { name: /^Favoritos/ }))
      expect(
        screen.queryByRole("button", { name: /4K en de_train.*favorito/ })
      ).not.toBeInTheDocument()
      await user.click(
        screen.getByRole("button", { name: "Sacar 3K en de_nuke de favoritos" })
      )
      await vi.waitFor(() => expect(calls.at(-1)).toBe(`DELETE ${ids[1]}`))
    }
  )

  it("filtra por tipo, solo o junto con favoritos", async () => {
    serve(DATA)
    server.use(
      http.delete(
        `${API}/api/v1/me/clips/:id/favorite`,
        () => new HttpResponse(null, { status: 204 })
      )
    )
    const { user } = renderWithQuery(<ClipsSection />)
    const star = () =>
      screen
        .getAllByRole("button", { name: /favorito/ })
        .map((b) => b.getAttribute("aria-label"))
    await user.click(await screen.findByRole("radio", { name: /^3K ?2$/ }))
    expect(star()).toEqual([
      "Sacar 3K en de_nuke de favoritos",
      "Marcar 3K en de_aztec como favorito",
    ])
    await user.click(screen.getByRole("button", { name: /^Favoritos/ }))
    expect(star()).toEqual(["Sacar 3K en de_nuke de favoritos"])
    await user.click(
      screen.getByRole("button", { name: "Sacar 3K en de_nuke de favoritos" })
    )
    // Se queda sin ninguno, pero el filtro sigue a la vista para poder sacarlo.
    expect(
      await screen.findByText(/Todavía no tienes clips favoritos/)
    ).toBeInTheDocument()
    expect(screen.getByRole("radio", { name: /^3K ?0$/ })).toBeInTheDocument()
  })

  it("mapa y día se combinan, ofrecen solo lo que hay y se quitan juntos", async () => {
    const other = item(ids[3]!, "ace", "de_nuke")
    other.match.played_at = "2026-11-20T20:00:00Z"
    serve({ ...DATA, clips: [...DATA.clips.slice(0, 3), other] })
    const { user } = renderWithQuery(<ClipsSection />)
    const stars = () => screen.getAllByRole("button", { name: /favorito/ })
    const options = () =>
      screen.getAllByRole("option").map((o) => o.textContent)
    await user.click(await screen.findByRole("combobox", { name: "Mapa" }))
    expect(options()).toEqual([
      "Todos los mapas",
      "de_dust2",
      "de_nuke",
      "de_train",
    ])
    await user.click(screen.getByRole("option", { name: "de_nuke" }))
    expect(stars()).toHaveLength(2)
    await user.click(
      screen.getByRole("button", { name: "Día: Todos los días" })
    )
    // Abre en el último mes con clips. Con de_nuke hay clips el 2 y el 20: los demás días no se pueden tocar.
    expect(screen.getByText("noviembre 2026")).toBeInTheDocument()
    expect(
      screen
        .getAllByRole("button", { name: / de noviembre, / })
        .filter((b) => !b.hasAttribute("disabled"))
        .map((b) => b.getAttribute("aria-label"))
    ).toEqual(["2 de noviembre, 1 clip", "20 de noviembre, 1 clip"])
    expect(screen.getByRole("button", { name: "Mes anterior" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Mes siguiente" })).toBeDisabled()
    await user.click(
      screen.getByRole("button", { name: "20 de noviembre, 1 clip" })
    )
    expect(
      screen.getByRole("button", { name: "Día: 20 nov 2026" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", {
        name: "Marcar ACE en de_nuke como favorito",
      })
    ).toBeInTheDocument()
    // Con ese mapa y ese día solo hay un ACE: los demás tipos no se ofrecen.
    expect(screen.queryByRole("radio", { name: /^4K/ })).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Quitar filtros" }))
    expect(stars()).toHaveLength(4)
  })

  it("sin clips con video lo dice", async () => {
    serve({ ...DATA, shown: [], favorites: [], clips: [] })
    renderWithQuery(<ClipsSection />)
    expect(
      await screen.findByText(/Todavía no tienes clips con video/)
    ).toBeInTheDocument()
  })
})
