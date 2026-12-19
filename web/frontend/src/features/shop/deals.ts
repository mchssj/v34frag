/** "en 1 d 9 h", "en 5 h 12 min", "en 3 min" o "en menos de un minuto". */
export function timeLeft(ms: number) {
  const min = Math.floor(ms / 60_000)
  if (min < 1) return "en menos de un minuto"
  const d = Math.floor(min / 1440)
  const h = Math.floor((min % 1440) / 60)
  if (d) return h ? `en ${d} d ${h} h` : `en ${d} d`
  const m = min % 60
  if (h) return m ? `en ${h} h ${m} min` : `en ${h} h`
  return `en ${m} min`
}
