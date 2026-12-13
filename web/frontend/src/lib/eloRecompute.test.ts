import { describe, expect, it } from "vitest"

import { eloRecomputeError } from "./eloRecompute"

describe("eloRecomputeError", () => {
  it("los cortes esperados en castellano y los demás tal cual", () => {
    expect(
      eloRecomputeError("canceling statement due to lock timeout")
    ).toMatch(/ocupado/)
    expect(
      eloRecomputeError("canceling statement due to statement timeout")
    ).toMatch(/10 minutos/)
    expect(eloRecomputeError("Se cortó sin terminar")).toBe(
      "Se cortó sin terminar"
    )
    expect(eloRecomputeError("division by zero")).toBe(
      "Error de la base: division by zero"
    )
    expect(eloRecomputeError(null)).toBe("Error desconocido")
  })
})
