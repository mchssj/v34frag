import { describe, expect, it } from "vitest"

import type { MmLobby, MmMatch, MmVeto } from "../types"
import { isDraw, roomSide, suggestBan } from "./roomData"

const match = (o: Partial<MmMatch>) =>
  ({ score1: 8, score2: 8, winner: null, stats: [], ...o }) as MmMatch
const lobby = (status: MmLobby["status"], m: MmMatch | null) =>
  ({ status, match: m, players: [] }) as unknown as MmLobby

describe("pool de mapas ausente", () => {
  it("no sugiere un baneo si el veto llega con pool null", () => {
    const veto: MmVeto = { pool: null, bans: [], turn: null, deadline: null }
    expect(suggestBan(veto, 1)).toBeNull()
  })

  it("con pool vacío tampoco sugiere un baneo", () => {
    const veto: MmVeto = { pool: [], bans: [], turn: null, deadline: null }
    expect(suggestBan(veto, 1)).toBeNull()
  })
})

describe("empate de un 2 vs 2 sin prórroga", () => {
  it("terminada 8-8 es empate para los dos", () => {
    const l = lobby("finished", match({}))
    expect(isDraw(l)).toBe(true)
    expect(roomSide(l, l.match!, 1).result).toBe("draw")
    expect(roomSide(l, l.match!, 2).result).toBe("draw")
  })
  it("en vivo 8-8 se sigue jugando", () => {
    const l = lobby("live", match({}))
    expect(isDraw(l)).toBe(false)
    expect(roomSide(l, l.match!, 1).result).toBe("playing")
  })
  it("con ganador no es empate", () => {
    const l = lobby("finished", match({ score1: 9, score2: 5, winner: 1 }))
    expect(isDraw(l)).toBe(false)
    expect(roomSide(l, l.match!, 2).result).toBe("loss")
  })
})
