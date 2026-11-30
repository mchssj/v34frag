import { describe, expect, it, vi } from "vitest"

// La de verdad: src/test/setup.ts la reemplaza para el resto de las pruebas.
const { onlyHuman } =
  await vi.importActual<typeof import("./humanClick")>("./humanClick")

describe("onlyHuman", () => {
  it("un clic de una persona acepta", () => {
    const fn = vi.fn()
    onlyHuman(fn)({ isTrusted: true })
    expect(fn).toHaveBeenCalledOnce()
  })

  it("un clic hecho por código (una extensión) no hace nada", () => {
    const fn = vi.fn()
    onlyHuman(fn)({ isTrusted: false })
    expect(fn).not.toHaveBeenCalled()
  })

  it("un button.click() de verdad llega sin isTrusted", () => {
    const fn = vi.fn()
    const button = document.createElement("button")
    button.addEventListener("click", onlyHuman(fn))
    button.click()
    button.dispatchEvent(new MouseEvent("click", { bubbles: true }))
    expect(fn).not.toHaveBeenCalled()
  })
})
