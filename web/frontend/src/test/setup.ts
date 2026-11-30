import "@testing-library/jest-dom/vitest"
import { cleanup } from "@testing-library/react"
import { afterEach, vi } from "vitest"

// Los eventos de Testing Library no son de confianza (isTrusted en false): en las pruebas, Aceptar responde a todos.
// La de verdad se prueba en humanClick.test.ts.
vi.mock("@/features/matchmaking/humanClick", () => ({
  onlyHuman: (fn: () => void) => () => fn(),
}))

// Sin globals de Vitest, Testing Library no desmonta solo entre pruebas.
afterEach(() => cleanup())

// jsdom no trae ResizeObserver y Radix lo usa (Checkbox, Select).
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

// Radix Select usa la captura del puntero y scrollIntoView al abrirse; jsdom no los trae.
Element.prototype.hasPointerCapture ??= () => false
Element.prototype.releasePointerCapture ??= () => {}
Element.prototype.scrollIntoView ??= () => {}
