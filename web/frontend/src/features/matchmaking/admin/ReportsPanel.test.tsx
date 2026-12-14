import { screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { TooltipProvider } from "@/components/ui/tooltip"
import { renderWithQuery } from "@/test/render"
import { createDemoSource } from "../demo"
import { MmSourceContext } from "../source"
import { ReportsPanel } from "./ReportsPanel"

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}))

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children }: { to: string; children: React.ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}))

// Administración › Baneos › Jugadores (replanteo 176; antes en Matchmaking › Reportes).
describe("Reportes de jugadores", () => {
  it("excluir crea la exclusión; las sanciones se levantan en Baneos › Matchmaking", async () => {
    const demo = createDemoSource({ random: () => 0.5 })
    const { user } = renderWithQuery(
      <TooltipProvider>
        <MmSourceContext value={demo.source}>
          <ReportsPanel game="v34" />
        </MmSourceContext>
      </TooltipProvider>
    )
    await user.click(await screen.findByRole("button", { name: "Excluir 3 d" }))
    await vi.waitFor(async () =>
      expect((await demo.source.adminBans("v34"))[0]?.nick).toBe("gordo")
    )
    expect(
      screen.getByRole("link", { name: "Baneos › Matchmaking" })
    ).toHaveAttribute("href", "/admin/bans")
  })
})
