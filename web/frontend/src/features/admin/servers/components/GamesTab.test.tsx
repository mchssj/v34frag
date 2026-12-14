import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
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

import { GamesTab } from "./GamesTab"

// Administración › Servidores › Juegos (replanteo 189).
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
const API = "http://api.test"
let csgo = true
let notified = true
const puts: unknown[] = []
const server = setupServer(
  http.get(`${API}/api/v1/games`, () =>
    HttpResponse.json({
      items: [
        { code: "v34", name: "CS:S v34", enabled: true, changed_at: null },
        { code: "csso", name: "CSSO", enabled: true, changed_at: null },
        {
          code: "csgo",
          name: "CS:GO",
          enabled: csgo,
          changed_at: "2026-12-14T10:00:00Z",
        },
      ],
      total: 3,
      page: 1,
      per: 50,
    })
  ),
  http.put(`${API}/api/v1/admin/games/:code`, async ({ params, request }) => {
    const body = (await request.json()) as { enabled: boolean }
    puts.push({ code: params.code, ...body })
    csgo = body.enabled
    return HttpResponse.json({
      code: params.code,
      name: "CS:GO",
      enabled: body.enabled,
      changed_at: "2026-12-14T11:00:00Z",
      notified,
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
  csgo = true
  notified = true
  puts.length = 0
})
afterAll(() => {
  tokenStore.logout()
  server.close()
})

const show = () =>
  renderWithRouter(
    <TooltipProvider>
      <GamesTab />
    </TooltipProvider>
  )

describe("Administración › Servidores › Juegos", () => {
  it("lista los juegos del menú; v34 queda fijo", async () => {
    await show()
    const v34 = await screen.findByRole("switch", {
      name: "CS:S v34 habilitado",
    })
    expect(v34).toBeDisabled()
    expect(
      screen.getByRole("switch", { name: "CS:GO habilitado" })
    ).toBeEnabled()
    expect(screen.queryByText("CSSO")).not.toBeInTheDocument()
  })

  it("deshabilitar pide confirmación, avisa y cuenta si se notificó", async () => {
    const user = userEvent.setup()
    await show()
    await user.click(
      await screen.findByRole("switch", { name: "CS:GO habilitado" })
    )
    const dialog = await screen.findByRole("alertdialog")
    expect(within(dialog).getByText(/se saca de la cola/)).toBeInTheDocument()
    await user.click(
      within(dialog).getByRole("button", { name: "Deshabilitar" })
    )
    await waitFor(() =>
      expect(puts).toEqual([{ code: "csgo", enabled: false }])
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("CS:GO deshabilitado", {
        description: "Se avisó a todos.",
      })
    )
    expect(await screen.findByText("Deshabilitado")).toBeInTheDocument()
  })

  it("si hoy ya se avisó, lo dice", async () => {
    notified = false
    csgo = false
    const user = userEvent.setup()
    await show()
    await user.click(
      await screen.findByRole("switch", { name: "CS:GO habilitado" })
    )
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Habilitar",
      })
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("CS:GO habilitado", {
        description:
          "Hoy ya se había avisado: esta vez no se manda otro aviso.",
      })
    )
  })
})
