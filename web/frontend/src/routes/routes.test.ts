import { expect, it } from "vitest"

// El router separa la página de su ruta solo si la ruta no usa nada más de ese archivo. Una lista de pestañas importada
// desde la página la mete entera en la primera carga de todos (docs/bitacora/2027-01-01-primera-carga): va en su lib/.
const routes = import.meta.glob<string>("./**/*.tsx", {
  query: "?raw",
  import: "default",
  eager: true,
})

it("las rutas solo importan componentes de los archivos de página", () => {
  const malas = Object.entries(routes).flatMap(([file, src]) =>
    [...src.matchAll(/import \{([^}]*)\} from "[^"]*\/pages\/[^"]*"/g)].flatMap(
      (m) =>
        m[1]
          .split(",")
          .map((n) => n.trim())
          .filter((n) => n && !/^type |^[A-Z][a-z]/.test(n))
          .map((n) => `${file}: ${n}`)
    )
  )
  expect(Object.keys(routes).length).toBeGreaterThan(50)
  expect(malas).toEqual([])
})
