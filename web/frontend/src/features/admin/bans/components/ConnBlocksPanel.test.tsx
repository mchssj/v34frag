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
import { ConnBlocksPanel } from "./ConnBlocksPanel"

// Bloqueos de KACR por reconexión (replanteo 162, docs/bitacora/2026-11-28-desbloqueo-kacr).
const API = "http://api.test"
const server = setupServer()
beforeAll(() => server.listen({ onUnhandledRequest: "error" }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

const ID = "cbcbcbcb-0000-4000-8000-000000000001"
const SERVER = "5e5e5e5e-0000-4000-8000-000000000001"
const block = (over: Record<string, unknown> = {}) => ({
  id: ID,
  server_id: SERVER,
  server_name: "Server CM League #1",
  ip: "181.21.x.x",
  nick: "romanxz",
  steam_id: null,
  blocked_at: "2026-11-28T15:43:03Z",
  expires_at: "2026-11-28T15:44:03Z",
  lifted_at: null,
  lifted_by_name: null,
  lifted_via: null,
  status: "active",
  ...over,
})
const page = (items: unknown[]) => ({
  items,
  total: items.length,
  page: 1,
  per: 25,
  sort: "blocked_at",
  order: "desc",
})

describe("ConnBlocksPanel", () => {
  it("pide los vigentes y levanta uno", async () => {
    const asked = vi.fn()
    const lifted = vi.fn()
    server.use(
      http.get(`${API}/api/v1/admin/conn-blocks`, ({ request }) => {
        asked(
          new URL(request.url).searchParams.get("status"),
          new URL(request.url).searchParams.get("game")
        )
        return HttpResponse.json(page([block()]))
      }),
      http.post(`${API}/api/v1/admin/conn-blocks/:id/lift`, ({ params }) => {
        lifted(params.id)
        return new HttpResponse(null, { status: 204 })
      })
    )
    renderWithQuery(
      <ConnBlocksPanel
        game="v34"
        servers={[{ id: SERVER, name: "Server CM League #1" }]}
      />
    )
    expect(await screen.findByText("romanxz")).toBeInTheDocument()
    expect(screen.getByText("181.21.x.x")).toBeInTheDocument()
    expect(asked).toHaveBeenCalledWith("active", "v34")
    await userEvent.click(
      screen.getByRole("button", { name: "Levantar el bloqueo de romanxz" })
    )
    await waitFor(() => expect(lifted).toHaveBeenCalledWith(ID))
  })

  it("uno levantado no tiene botón y dice quién y por dónde", async () => {
    server.use(
      http.get(`${API}/api/v1/admin/conn-blocks`, () =>
        HttpResponse.json(
          page([
            block({
              status: "lifted",
              lifted_at: "2026-11-28T15:43:20Z",
              lifted_by_name: "Kyan",
              lifted_via: "server",
            }),
          ])
        )
      )
    )
    renderWithQuery(<ConnBlocksPanel game="v34" servers={[]} />)
    expect(
      await screen.findByText("levantado por Kyan en el juego")
    ).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Levantar/ })).toBeNull()
  })

  it("sin bloqueos lo dice", async () => {
    server.use(
      http.get(`${API}/api/v1/admin/conn-blocks`, () =>
        HttpResponse.json(page([]))
      )
    )
    renderWithQuery(<ConnBlocksPanel game="v34" servers={[]} />)
    expect(
      await screen.findByText("No hay nadie bloqueado por reconexión ahora.")
    ).toBeInTheDocument()
  })
})
