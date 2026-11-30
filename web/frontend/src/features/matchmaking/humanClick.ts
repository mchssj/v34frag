// Aceptar la partida a mano (replanteo 169, bitácora 2026-11-29-aceptar-a-mano). Un clic hecho por código (`click()` o
// `dispatchEvent`, lo que usan las extensiones de auto-aceptar) llega con `isTrusted` en false, aunque lo mande una
// extensión. Un clic real, Enter o espacio llegan con true. Las pruebas lo reemplazan (src/test/setup.ts), porque los
// eventos de Testing Library tampoco son de confianza.

/** Llama a `fn` solo si el evento lo hizo una persona. */
export function onlyHuman(fn: () => void) {
  return (e: { isTrusted: boolean }) => {
    if (e.isTrusted) fn()
  }
}
