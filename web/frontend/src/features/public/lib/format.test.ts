import { describe, expect, it } from "vitest"

import { SERVER_MODE } from "./format"

describe("SERVER_MODE", () => {
  it("traduce todos los modos de la API", () => {
    expect(SERVER_MODE).toEqual({
      mix: "Mix",
      competitive: "Competitivo",
      public: "Público",
      deathmatch: "Deathmatch",
      retakes: "Retakes",
      practice: "Práctica",
    })
  })
})
