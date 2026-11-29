import { renderHook } from "@testing-library/react"
import { afterEach, expect, test, vi } from "vitest"

import { alertMatchFound, useMatchFoundRepeat } from "./alert"

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test("repite el sonido cada 7 s, alterna el título y lo devuelve al aceptar", () => {
  vi.useFakeTimers()
  const play = vi.fn(() => Promise.resolve())
  vi.stubGlobal(
    "Audio",
    vi.fn(function () {
      return { play, pause: vi.fn(), volume: 1 }
    })
  )
  document.title = "Jugar"
  const { rerender } = renderHook(
    ({ active }) => useMatchFoundRepeat(active, "/s.mp3"),
    { initialProps: { active: true } }
  )

  vi.advanceTimersByTime(1000)
  expect(document.title).toBe("¡Partida encontrada! · CM League")
  vi.advanceTimersByTime(6000)
  expect(play).toHaveBeenCalledTimes(1)
  vi.advanceTimersByTime(7000)
  expect(play).toHaveBeenCalledTimes(2)

  rerender({ active: false })
  expect(document.title).toBe("Jugar")
  vi.advanceTimersByTime(14000)
  expect(play).toHaveBeenCalledTimes(2)
})

test("en el launcher, aceptar la partida sin el foco no rompe la página (Notification de Tauri sin close)", () => {
  // El reemplazo de window.Notification que pone el plugin de Tauri: un objeto sin close().
  const tauriNotification = vi.fn(function (this: object) {
    return this
  })
  Object.defineProperty(tauriNotification, "permission", { value: "granted" })
  vi.stubGlobal("Notification", tauriNotification)
  vi.stubGlobal("__TAURI_INTERNALS__", {
    invoke: vi.fn(() => Promise.resolve()),
  })
  vi.stubGlobal(
    "Audio",
    vi.fn(function () {
      return { play: () => Promise.resolve(), pause: vi.fn(), volume: 1 }
    })
  )
  vi.spyOn(document, "hasFocus").mockReturnValue(false)

  const { unmount } = renderHook(() => useMatchFoundRepeat(true, null))
  alertMatchFound(null)
  // El aviso de Windows lo da el launcher (window_attention): la web no crea el suyo.
  expect(tauriNotification).not.toHaveBeenCalled()
  expect(() => unmount()).not.toThrow()
})

test("cerrar una notificación sin close() no tira error (fuera del launcher)", () => {
  const plain = vi.fn(function (this: object) {
    return this
  })
  Object.defineProperty(plain, "permission", { value: "granted" })
  vi.stubGlobal("Notification", plain)
  vi.stubGlobal(
    "Audio",
    vi.fn(function () {
      return { play: () => Promise.resolve(), pause: vi.fn(), volume: 1 }
    })
  )
  vi.spyOn(document, "hasFocus").mockReturnValue(false)

  const { unmount } = renderHook(() => useMatchFoundRepeat(true, null))
  alertMatchFound(null)
  expect(plain).toHaveBeenCalledTimes(1)
  expect(() => unmount()).not.toThrow()
})
