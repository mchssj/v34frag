import { act, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

import {
  currentGame,
  registerGameChangeGuard,
  inGame,
  inScope,
  scopeLabel,
  setBlockedGames,
  setGame,
  teamsOf,
  useGame,
} from "./game"

describe("juego elegido arriba", () => {
  afterEach(() => localStorage.clear())

  it("arranca en v34, recuerda el elegido y avisa a quien lo usa", () => {
    const { result } = renderHook(() => useGame())
    expect(result.current).toBe("v34")
    act(() => setGame("csgo"))
    expect(result.current).toBe("csgo")
    expect(localStorage.getItem("csstv.game")).toBe("csgo")
  })

  // (replanteo 189)
  it("un juego deshabilitado muestra v34 sin borrar la elección, y vuelve al habilitarse", () => {
    setGame("csgo")
    const { result } = renderHook(() => useGame())
    act(() => setBlockedGames(["csgo"]))
    expect(result.current).toBe("v34")
    expect(currentGame()).toBe("v34")
    expect(localStorage.getItem("csstv.game")).toBe("csgo")
    act(() => setGame("csgo")) // No se elige mientras está deshabilitado.
    expect(result.current).toBe("v34")
    act(() => setBlockedGames([]))
    expect(result.current).toBe("csgo")
  })

  it("un valor que no es un juego vuelve a v34", () => {
    localStorage.setItem("csstv.game", "cs2")
    const { result } = renderHook(() => useGame())
    expect(result.current).toBe("v34")
  })

  it("no cambia de juego si una pantalla bloquea el cambio para proteger su borrador", () => {
    const unregister = registerGameChangeGuard(() => false)
    try {
      setGame("csgo")
      expect(currentGame()).toBe("v34")
      expect(localStorage.getItem("csstv.game")).toBeNull()
    } finally {
      unregister()
    }

    setGame("csgo")
    expect(currentGame()).toBe("csgo")
  })
})

// (replanteo 183) Cada juego tiene lo suyo; `null` es "en todos los juegos".
describe("por juego", () => {
  it("un baneo de v34 no se ve en CS:GO; el de todos, en los dos", () => {
    const bans = [{ game: "v34" }, { game: "csgo" }, { game: null }, null]
    expect(bans.filter(inGame("v34"))).toEqual([
      { game: "v34" },
      { game: null },
    ])
    expect(bans.filter(inGame("csgo"))).toEqual([
      { game: "csgo" },
      { game: null },
    ])
  })

  it("los equipos, del juego elegido; uno sin juego es de v34", () => {
    const teams = [{ id: "a" }, { id: "b", game: "csgo" }]
    expect(teamsOf(teams, "v34").map((t) => t.id)).toEqual(["a"])
    expect(teamsOf(teams, "csgo").map((t) => t.id)).toEqual(["b"])
    expect(teamsOf(undefined, "v34")).toEqual([])
  })

  it("nombres", () => {
    expect(scopeLabel(null)).toBe("Todos los juegos")
    expect(inScope(null)).toBe("todos los juegos")
    expect(inScope("csgo")).toBe("CS:GO")
  })
})
