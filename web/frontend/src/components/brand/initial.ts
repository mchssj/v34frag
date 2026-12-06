/** Inicial de un alias o nombre, en mayúscula; "?" si está vacío. Con `Array.from`, un emoji no se parte a la mitad. */
export const initialOf = (name: string) =>
  (Array.from(name.trim())[0] ?? "").toUpperCase() || "?"
