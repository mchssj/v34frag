import { act, screen } from "@testing-library/react"
import { http, HttpResponse } from "msw"
import { describe, expect, it, vi } from "vitest"

import { setGame } from "@/features/shell/lib/game"
import { TooltipProvider } from "@/components/ui/tooltip"
import { renderWithQuery } from "@/test/render"
import { API, page, profile, server, setupApi } from "../test/fixtures"
import { TeamsRanking } from "./TeamsRanking"

vi.mock("@tanstack/react-router", async (orig) =>
  (await import("../test/router")).mockRouter(orig)
)

setupApi()

describe("Ranking → Equipos", () => {
  const team = (name: string, id: string, o: Record<string, unknown> = {}) => ({
    position: 1,
    team: { id, name, tag: name.slice(0, 3).toUpperCase() },
    played: 10,
    won: 7,
    lost: 3,
    points: 210,
    win_rate: 70,
    trend: 2,
    form: ["W", "L", "W", "W", "W"],
    ...o,
  })

  it("marca todos los equipos del usuario y arma la leyenda con los puntos de la API", async () => {
    server.use(
      http.get(`${API}/api/v1/me/profile`, () => HttpResponse.json(profile)),
      http.get(`${API}/api/v1/ranking/teams`, ({ request }) => {
        const pcw = new URL(request.url).searchParams.get("pcw") === "1"
        return HttpResponse.json({
          ...page([
            team("GO TO KNOW", "t1"),
            team("Brava", "t2", { trend: null }),
            team("Kraken", "t9", { trend: -1 }),
          ]),
          pcw,
          points_per_win: { official: 30, pcw: 5 },
        })
      })
    )
    renderWithQuery(
      <TooltipProvider>
        <TeamsRanking search={{ pcw: true }} onChange={vi.fn()} />
      </TooltipProvider>
    )

    expect(await screen.findAllByText("TU EQUIPO")).toHaveLength(2)
    expect(
      screen.getByText(
        "Puntos por partida ganada en torneos y en PCW jugadas como equipo oficial."
      )
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        "30 pts por partida de torneo ganada · 5 pts por PCW ganada como equipo oficial"
      )
    ).toBeInTheDocument()
    expect(screen.getByText("Hace 30 días: 3.º")).toBeInTheDocument()
    expect(screen.getByText("Sin partidas hace 30 días")).toBeInTheDocument()
  })

  // (replanteo 183) Cada juego tiene sus equipos: la tabla es la del elegido arriba y cambia con él.
  it("pide los del juego elegido y cambia al cambiarlo", async () => {
    server.use(
      http.get(`${API}/api/v1/me/profile`, () => HttpResponse.json(profile)),
      http.get(`${API}/api/v1/ranking/teams`, ({ request }) =>
        HttpResponse.json({
          ...page(
            new URL(request.url).searchParams.get("game") === "csgo"
              ? []
              : [team("Brava", "t2")]
          ),
          pcw: false,
          points_per_win: { official: 30, pcw: 5 },
        })
      )
    )
    renderWithQuery(
      <TooltipProvider>
        <TeamsRanking search={{}} onChange={vi.fn()} />
      </TooltipProvider>
    )
    expect((await screen.findAllByText("Brava")).length).toBeGreaterThan(0)
    act(() => setGame("csgo"))
    expect(
      await screen.findByText("Todavía no hay equipos de CS:GO con partidas.")
    ).toBeInTheDocument()
    expect(screen.queryByText("Brava")).not.toBeInTheDocument()
    act(() => setGame("v34"))
  })
})
