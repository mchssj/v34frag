import { mustHave, sortByPrimary } from '../lib/db';
import type { Db } from '../lib/supabase';
import { GAMES, type GameCode } from '../schemas/servers';

/**
 * Los equipos de un jugador en varios juegos (replanteo 183): agrupados por juego y, en cada uno, en el orden de sortByPrimary.
 * `is_primary` marca el primero de cada juego.
 */
export function sortByGame<T extends { game: GameCode; team_id: string | null; team_name?: string | null; joined_at: string | null }>(
  rows: T[],
  primary: Partial<Record<string, string | null>>,
): (T & { is_primary: boolean })[] {
  return GAMES.flatMap((g) =>
    sortByPrimary(rows.filter((r) => r.game === g), primary[g]).map((r, i) => ({ ...r, is_primary: i === 0 })),
  );
}

/** El equipo principal que marcó en cada juego: el de v34 está en la ficha; los demás, en player_primary_teams. */
export async function primaryTeams(sb: Db, player: { id: string; primary_team_id: string | null }) {
  const rows = mustHave(await sb.from('player_primary_teams').select('game, team_id').eq('player_id', player.id));
  return { v34: player.primary_team_id, ...Object.fromEntries(rows.map((r) => [r.game, r.team_id])) } as Partial<Record<string, string | null>>;
}

/** Cuántos equipos capitanea en cada juego: el tope de `team_config.max_led` es por juego. */
export function ledByGame(teams: { game: GameCode; is_captain: boolean }[]) {
  const led: Record<string, number> = {};
  for (const t of teams) if (t.is_captain) led[t.game] = (led[t.game] ?? 0) + 1;
  return led;
}
