import { describe, expect, it } from "vitest"

import { reportables } from "./MatchReportButton"

const line = (
  player_id: string | null,
  alias: string | null,
  game_nick = "n"
) => ({
  player_id,
  alias,
  game_nick,
})

describe("reportables", () => {
  it("sin estado de reporte (no la jugó o pasaron 72 h): nadie", () => {
    expect(
      reportables({
        id: "m",
        viewer: null,
        players: [line("a", "A")],
        series_players: [],
        games: [],
      })
    ).toEqual([])
  })

  it("solo los que se pueden y todavía no reportó, sin repetir, con el nick del juego si no hay alias", () => {
    expect(
      reportables({
        id: "m",
        viewer: {
          report: { until: "x", targets: ["a", "b", "c"], done: ["b"] },
        },
        players: [line("a", "A"), line("b", "B"), line(null, null)],
        series_players: [line("a", "A")],
        games: [{ players: [line("c", null, "c_in_game"), line("z", "Z")] }],
      })
    ).toEqual([
      { id: "a", nick: "A" },
      { id: "c", nick: "c_in_game" },
    ])
  })
})
