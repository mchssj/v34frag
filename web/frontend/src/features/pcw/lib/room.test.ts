import { describe, expect, it } from "vitest"

import type { PcwMatch } from "../types"
import { pcwToLobby } from "./room"

const p = (id: string) => ({ id, alias: id, elo: 1000 })
const match = {
  id: "m",
  best_of: 3,
  us: { name: "A", team: null, roster: [p("a1"), p("a2"), p("a3")] },
  them: { name: "B", team: null, roster: [p("b1")] },
  booking: {
    step: "live",
    pool: ["de_dust2", "de_nuke", "de_train"],
    actions: [],
    deadline: null,
    queue_ahead: 0,
    server: null,
    map_no: 1,
    present: [2, 1],
    anticheat: ["a3"],
    scores: [],
    abandoned_by: null,
  },
} as unknown as PcwMatch

describe("la sala de una PCW no inventa datos", () => {
  it("dice cuántos hay por lado sin señalar quiénes, y el anticheat real", () => {
    const l = pcwToLobby(match, "a1", () => null)
    expect(l.presence).toEqual([2, 1])
    expect(l.players.map((x) => x.connected)).toEqual([null, null, null, null])
    expect(l.players.filter((x) => x.anticheat).map((x) => x.nick)).toEqual([
      "a3",
    ])
    expect(l.one_chat).toBe(true)
  })
  it("sin el dato del anticheat (API anterior) no muestra ninguno", () => {
    const b = { ...match.booking!, anticheat: undefined }
    expect(
      pcwToLobby({ ...match, booking: b }, "a1", () => null).players.some(
        (x) => x.anticheat
      )
    ).toBe(false)
  })
})
