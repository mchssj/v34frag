// El nombre de un modo con su juego, para los textos que salen de la API (Discord). El mismo criterio que modeFullLabel en la
// web: los de v34 no llevan juego ("5v5") y los demás sí ("csgo_5v5" → "CS:GO 5v5").
const GAMES: Record<string, string> = { csgo: 'CS:GO', csso: 'CS:S Offensive' };

export function modeName(mode: string) {
  const i = mode.indexOf('_');
  const game = i > 0 ? GAMES[mode.slice(0, i)] : undefined;
  return game ? `${game} ${mode.slice(i + 1)}` : mode;
}
