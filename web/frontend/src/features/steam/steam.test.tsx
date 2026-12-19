import { screen, waitFor, within } from "@testing-library/react"
import { http, HttpResponse } from "msw"
import { setupServer } from "msw/node"
import type { ReactNode } from "react"
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest"

import { ApiError, errorFromResponse } from "@/api/errors"
import { TooltipProvider } from "@/components/ui/tooltip"
import { createDemoSource } from "@/features/matchmaking/demo"
import { PlayBar } from "@/features/matchmaking/PlayBar"
import { MmSourceContext } from "@/features/matchmaking/source"
import { LinkSection } from "@/features/profile/pages/LinkSection"
import { setGame } from "@/features/shell/lib/game"
import { renderWithQuery } from "@/test/render"
import { AdminSteamAccount } from "./AdminSteamAccount"
import * as lib from "./lib"
import { SteamReturnPage } from "./SteamReturnPage"

const toast = vi.hoisted(() =>
  Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() })
)
vi.mock("sonner", () => ({ toast }))
const navigate = vi.hoisted(() => vi.fn())
vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => (
    <a href={to}>{children}</a>
  ),
  useNavigate: () => navigate,
}))

const openSteam = vi.hoisted(() => vi.fn())
vi.mock("./lib", async (original) => ({
  ...(await original<typeof import("./lib")>()),
  openSteam,
}))

const API = "http://api.test"
const S = "76561198000000001"
const STATE = "a".repeat(64)
const STEAM_URL = "https://steamcommunity.com/openid/login?x=1"

const server = setupServer(
  http.get(`${API}/api/v1/steam/account`, () =>
    HttpResponse.json({ account: null })
  ),
  http.get(`${API}/api/v1/me/profile`, () =>
    HttpResponse.json({
      user: { id: "u1" },
      details: { discord: null, steam: null, faceit: null },
      preferences: { theme_fx: null },
    })
  )
)
beforeAll(() => server.listen({ onUnhandledRequest: "error" }))
beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
})
afterEach(() => {
  server.resetHandlers()
  vi.restoreAllMocks()
  vi.clearAllMocks()
  window.history.replaceState(null, "", "/")
})
afterAll(() => server.close())

const notLinked = (me: boolean, others: string[]) =>
  new ApiError({
    status: 403,
    code: "STEAM_NOT_LINKED",
    message: "Para jugar CS:GO vincula tu cuenta de Steam",
    data: { me, others },
  })

async function playBar(error: unknown) {
  const demo = createDemoSource({ random: () => 0.5 })
  const state = await demo.source.state()
  const source = { ...demo.source, join: vi.fn(() => Promise.reject(error)) }
  const view = renderWithQuery(
    <TooltipProvider>
      <MmSourceContext value={source}>
        <PlayBar
          state={state}
          mode="5v5"
          onMode={vi.fn()}
          region="any"
          onRegion={vi.fn()}
        />
      </MmSourceContext>
    </TooltipProvider>
  )
  await view.user.click(screen.getByRole("button", { name: "Buscar partida" }))
  return view
}

describe("Buscar partida sin la cuenta de Steam", () => {
  it("abre la ventana y manda a Steam, para volver a Jugar", async () => {
    server.use(
      http.post(`${API}/api/v1/steam/link`, () =>
        HttpResponse.json({ url: STEAM_URL })
      )
    )
    const { user } = await playBar(notLinked(true, []))
    const dialog = await screen.findByRole("dialog")
    expect(dialog).toHaveTextContent(
      "Para jugar CS:GO vincula tu cuenta de Steam. Necesitas tener CS:GO instalado en esa cuenta: es gratis."
    )
    expect(
      within(dialog).getByRole("link", { name: "Abrir CS:GO en Steam" })
    ).toHaveAttribute("href", "https://store.steampowered.com/app/4465480/")
    expect(toast.error).not.toHaveBeenCalled()
    await user.click(
      within(dialog).getByRole("button", { name: "Vincular con Steam" })
    )
    await waitFor(() => expect(openSteam).toHaveBeenCalledWith(STEAM_URL))
    expect(lib.readFrom()).toBe("play")
  })

  it("si le falta a otro del grupo, dice a quién y no ofrece vincular", async () => {
    await playBar(notLinked(false, ["Ana", "Beto"]))
    const dialog = await screen.findByRole("dialog")
    expect(dialog).toHaveTextContent(
      "A Ana y Beto les falta vincular su cuenta de Steam."
    )
    expect(
      within(dialog).queryByRole("button", { name: "Vincular con Steam" })
    ).toBeNull()
  })

  it("cualquier otro error sigue saliendo como aviso", async () => {
    await playBar(
      new ApiError({ status: 400, code: "BUSINESS_RULE", message: "Cerrada" })
    )
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Cerrada"))
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("lee a quién le falta de la respuesta de la API", () => {
    const e = errorFromResponse(new Response(null, { status: 403 }), {
      error: {
        code: "STEAM_NOT_LINKED",
        message: "x",
        details: { me: false, others: ["Ana"] },
      },
    })
    expect(lib.missingSteam(e)).toEqual({ me: false, others: ["Ana"] })
  })
})

describe("Mi perfil › Vinculación", () => {
  const link = () =>
    renderWithQuery(
      <TooltipProvider>
        <LinkSection />
      </TooltipProvider>
    )

  it("con CS:GO elegido muestra la cuenta de Steam, no el !claim", async () => {
    setGame("csgo")
    server.use(
      http.get(`${API}/api/v1/steam/account`, () =>
        HttpResponse.json({
          account: {
            steam_id: S,
            source: "openid",
            linked_at: "2026-12-18T12:00:00Z",
          },
        })
      )
    )
    link()
    expect(await screen.findByText(S)).toBeInTheDocument()
    expect(screen.queryByText("Cuentas de juego")).toBeNull()
    expect(
      screen.queryByRole("button", { name: "Vincular con Steam" })
    ).toBeNull()
  })

  it("con CS:S v34 no pregunta por Steam", async () => {
    const asked = vi.fn()
    server.use(
      http.get(`${API}/api/v1/steam/account`, () => {
        asked()
        return HttpResponse.json({ account: null })
      }),
      http.get(`${API}/api/v1/me/claim-code`, () =>
        HttpResponse.json({
          steam_ids: [],
          max_steam_ids: 3,
          last_code: null,
          pending_requests: 0,
        })
      ),
      http.get(`${API}/api/v1/me/steam-requests`, () =>
        HttpResponse.json({ items: [], total: 0, page: 1, per: 100 })
      )
    )
    link()
    expect(await screen.findByText("Cuentas de juego")).toBeInTheDocument()
    expect(asked).not.toHaveBeenCalled()
  })
})

describe("Vuelta de Steam", () => {
  const go = (search: string) => {
    window.history.replaceState(null, "", `/steam-return?${search}`)
    return renderWithQuery(<SteamReturnPage />)
  }
  const params = new URLSearchParams({
    state: STATE,
    "openid.mode": "id_res",
    "openid.sig": "a+b/c=",
    "openid.assoc_handle": "1234567890",
  }).toString()

  it("manda a la API lo que llegó, sin cambios, y vuelve a Jugar con CS:GO", async () => {
    lib.rememberFrom("play")
    let body: unknown
    server.use(
      http.post(`${API}/api/v1/steam/link/complete`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ account: null })
      })
    )
    go(params)
    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith({ to: "/play", replace: true })
    )
    expect(body).toEqual({
      state: STATE,
      openid: {
        "openid.mode": "id_res",
        "openid.sig": "a+b/c=",
        "openid.assoc_handle": "1234567890",
      },
    })
    expect(localStorage.getItem("csstv.game")).toBe("csgo")
  })

  it("si la cuenta es de otro jugador lo dice y no navega", async () => {
    server.use(
      http.post(`${API}/api/v1/steam/link/complete`, () =>
        HttpResponse.json(
          {
            error: {
              code: "STEAM_ACCOUNT_TAKEN",
              message: "Esa cuenta de Steam ya es de otro jugador",
            },
          },
          { status: 409 }
        )
      )
    )
    go(params)
    expect(
      await screen.findByText("Esa cuenta de Steam ya es de otro jugador")
    ).toBeInTheDocument()
    expect(navigate).not.toHaveBeenCalled()
  })

  it("cancelar en Steam no llama a la API", () => {
    go(`state=${STATE}&openid.mode=cancel`)
    expect(screen.getByText(/Cancelaste el inicio de sesión/)).toBeVisible()
  })
})

describe("Administración › Fichas", () => {
  it("cambiar la cuenta pide la cuenta y el motivo", async () => {
    let body: unknown
    server.use(
      http.get(`${API}/api/v1/admin/players/p1/steam-account`, () =>
        HttpResponse.json({ account: null })
      ),
      http.put(
        `${API}/api/v1/admin/players/p1/steam-account`,
        async ({ request }) => {
          body = await request.json()
          return HttpResponse.json({ account: null })
        }
      )
    )
    const { user } = renderWithQuery(
      <TooltipProvider>
        <AdminSteamAccount playerId="p1" alias="Ana" />
      </TooltipProvider>
    )
    await user.click(
      await screen.findByRole("button", { name: "Poner una cuenta" })
    )
    const save = screen.getByRole("button", { name: "Guardar cuenta" })
    await user.type(screen.getByRole("textbox", { name: /Cuenta de Steam/ }), S)
    expect(save).toBeDisabled()
    await user.type(screen.getByRole("textbox", { name: /Motivo/ }), "Prueba")
    await user.click(save)
    await waitFor(() => expect(body).toEqual({ steam: S, reason: "Prueba" }))
    // Hasta que se cierra el formulario: si no, la última consulta queda suelta.
    await waitFor(() => expect(save).not.toBeInTheDocument())
  })

  it("quitar sin motivo deja cancelar y no parece cargando", async () => {
    server.use(
      http.get(`${API}/api/v1/admin/players/p1/steam-account`, () =>
        HttpResponse.json({
          account: {
            steam_id: S,
            source: "openid",
            linked_at: "2026-12-18T00:00:00Z",
          },
        })
      )
    )
    const { user } = renderWithQuery(
      <TooltipProvider>
        <AdminSteamAccount playerId="p1" alias="Ana" />
      </TooltipProvider>
    )
    await user.click(
      await screen.findByRole("button", { name: "Quitar cuenta" })
    )
    const dialog = await screen.findByRole("alertdialog")
    expect(
      within(dialog).getByRole("button", { name: "Quitar cuenta de Steam" })
    ).toBeDisabled()
    expect(
      within(dialog).getByRole("button", { name: "Cancelar" })
    ).toBeEnabled()
  })
})
