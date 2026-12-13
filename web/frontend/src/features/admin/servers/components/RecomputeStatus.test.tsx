import { screen } from "@testing-library/react"
import { http, HttpResponse } from "msw"
import { setupServer } from "msw/node"
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest"

import { renderWithQuery } from "@/test/render"
import { RecomputeStatus } from "./RecomputeStatus"
import type { EloRecompute } from "../types"

// (replanteo 187) El estado del recálculo del ELO en segundo plano.
const API = "http://api.test"
const server = setupServer()
beforeAll(() => server.listen({ onUnhandledRequest: "error" }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

const base: EloRecompute = {
  state: "idle",
  requested_at: null,
  started_at: null,
  reasons: [],
  attempts: 0,
  error: null,
  error_at: null,
  last_finished_at: new Date(Date.now() - 5 * 60_000).toISOString(),
  last_duration_ms: 25771,
  last_matches: 543,
}
const show = (s: Partial<EloRecompute>) => {
  server.use(
    http.get(`${API}/api/v1/admin/elo/recompute`, () =>
      HttpResponse.json({ ...base, ...s })
    )
  )
  renderWithQuery(<RecomputeStatus />)
}

describe("RecomputeStatus", () => {
  it("sin pedidos: el último recálculo", async () => {
    show({})
    expect(
      await screen.findByText(
        /Último recálculo del ELO de todos: hace 5 minutos \(543 mixes en 25,8 s\)/
      )
    ).toBeInTheDocument()
  })

  it("pedido: cuándo empieza y por qué", async () => {
    show({
      state: "pending",
      requested_at: new Date().toISOString(),
      reasons: ["deshacer un ajuste"],
    })
    expect(
      await screen.findByText("Recálculo del ELO pedido")
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        /Empieza en menos de un minuto.*Por: deshacer un ajuste\./
      )
    ).toBeInTheDocument()
  })

  it("corriendo", async () => {
    show({
      state: "running",
      started_at: new Date().toISOString(),
      reasons: ["reglas del ELO"],
    })
    expect(
      await screen.findByText("Recalculando el ELO de todos…")
    ).toBeInTheDocument()
  })

  it("con un fallo: el error y que se reintenta", async () => {
    show({
      state: "pending",
      attempts: 2,
      error: "canceling statement due to lock timeout",
      error_at: new Date().toISOString(),
    })
    expect(
      await screen.findByText("El recálculo del ELO falló")
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        /Intento 2, .*El ELO estaba ocupado por otra operación.*Se vuelve a intentar solo cada minuto/
      )
    ).toBeInTheDocument()
  })
})
