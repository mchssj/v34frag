/**
 * (replanteo 187) El error del recálculo del ELO viene de Postgres, en inglés. Los dos que se esperan (el bloqueo de
 * player_elo que no se liberó en 2 minutos y el corte de 10 minutos) se dicen en castellano; los demás, tal cual
 * (el "Se cortó sin terminar" ya lo escribe la base en castellano).
 */
export function eloRecomputeError(msg: string | null | undefined): string {
  if (!msg) return "Error desconocido"
  if (/lock timeout/i.test(msg))
    return "El ELO estaba ocupado por otra operación y no se liberó en 2 minutos"
  if (/statement timeout/i.test(msg))
    return "Tardó más de 10 minutos y se cortó"
  if (msg.startsWith("Se cortó")) return msg // lo escribe elo_recompute_take
  return `Error de la base: ${msg}`
}
