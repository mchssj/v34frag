import { z } from '@hono/zod-openapi';
import { MedalDesign } from './medals';
import { boolParam, dateParam, Envelope, listQuery } from '../lib/list';
import { foundShape, playerFilterShape } from '../services/playerFilters';
import { Clutches } from './common';
import { CosmeticsFull, CosmeticsLight } from './shop';
import { Game, gameFilter, GameOrAll, gameParam, type GameCode } from './servers';

const num = z.number().nullable();

export const TeamRef = z
  .object({
    id: z.uuid(),
    name: z.string(),
    tag: z.string().nullable(),
    logo_url: z.string().nullable().optional().openapi({
      description:
        'Logo del equipo (null: sin logo, se muestra la sigla). Viene en los listados y el detalle de equipos, el ranking de equipos, ' +
        'las inscripciones y el campeón de un torneo, los lados de una partida y las invitaciones; en el resto puede faltar',
    }),
    historic: z.boolean().optional().openapi({
      description: '`true`: equipo histórico (no está en la plataforma y no tiene página). Viene en los torneos (inscripciones, partidas y campeón) y en el detalle de una partida de torneo',
    }),
    game: Game.optional().openapi({ description: 'El juego del equipo (replanteo 183). Viene donde puede haber equipos de más de un juego' }),
  })
  .openapi('TeamRef');

export const PlayerListQuery = listQuery(['elo', 'alias', 'elo_matches', 'rating', 'kd', 'wins'], { sort: 'elo', order: 'desc' }).extend({
  q: z.string().max(60).optional().openapi({ description: 'Busca en el alias y en los equipos actuales, sin distinguir mayúsculas ni tildes' }),
  team: z.uuid().optional().openapi({ description: 'Jugadores activos de un equipo oficial' }),
  has_account: boolParam('Con o sin cuenta en la web'),
  has_steam: boolParam('Con o sin SteamID vinculado'),
  verified: boolParam('Con o sin insignia de verificado (replanteo 94)'),
  elo_min: z.coerce.number().int().optional(),
  elo_max: z.coerce.number().int().optional(),
  game: gameParam('El ELO, las estadísticas y los equipos de este juego (replanteo 184). Sin esto, CS:S v34'),
});

export const PlayerSummary = z
  .object({
    id: z.uuid(),
    alias: z.string().openapi({ description: 'Alias de la cuenta, o el nick que puso el admin si no tiene cuenta' }),
    has_account: z.boolean(),
    has_steam: z.boolean().openapi({ description: 'Si tiene SteamID vinculado (hace falta para entrar a un equipo)' }),
    photo_url: z.string().nullable(),
    elo: z.number().int().nullable().openapi({ description: 'null si todavía no jugó con su SteamID' }),
    level: z.number().int().min(1).max(10).nullable().openapi({ description: 'Nivel 1 a 10 según el ELO' }),
    elo_matches: z.number().int(),
    maps: num,
    rating: num,
    kd: num,
    wins: num,
    losses: num,
    teams: z.array(TeamRef).openapi({ description: 'Equipos oficiales donde está hoy (puede ser más de uno)' }),
    vip: z.boolean().openapi({ description: 'Es VIP hoy (solo el estado; las fechas, en Mi perfil y en el admin)' }),
    verified: z.enum(['gray', 'gold']).nullable().openapi({ description: 'Insignia de verificado (replanteo 90); null si no tiene' }),
    cosmetics: CosmeticsLight.nullable().openapi({ description: 'Marco y efecto de nombre equipados (replanteo 113); null si no tiene ninguno' }),
  })
  .openapi('PlayerSummary');

export const PlayerList = Envelope(PlayerSummary).openapi('PlayerList');

export const PlayerStats = z
  .object({
    maps: num, rounds: num, kills: num, deaths: num, assists: num, damage: num,
    rating: num, kd: num, hs: num, adr: num, wins: num, losses: num,
  })
  .openapi('PlayerStats');

// (replanteo 29) La ficha suma los totales de "Estilo de juego"; el perfil sin reclamar sigue con PlayerStats.
export const PlayerStatsDetail = PlayerStats.extend({
  k2: num, k3: num, k4: num, k5: num, first_kills: num, first_deaths: num, plants: num, defuses: num,
  clutches: Clutches.openapi({ description: 'Clutches ganados en mixes, con todos sus SteamID' }),
}).openapi('PlayerStatsDetail');

export const PlayerMapStats = z
  .object({ map: z.string(), maps: num, rating: num, kd: num, adr: num, wins: num, losses: num })
  .openapi('PlayerMapStats');
export const MapStatsQuery = listQuery(['maps', 'rating', 'kd', 'adr', 'wins'], { sort: 'maps', order: 'desc' }).extend({
  map: z.string().max(40).optional().openapi({ description: 'Mapa (contiene)' }),
  game: gameParam(),
});
export const PlayerMapStatsList = Envelope(PlayerMapStats).openapi('PlayerMapStatsList');

export const Medal = z
  .object({
    id: z.uuid(),
    title: z.string(),
    created_at: z.string(),
    season: z
      .object({ id: z.uuid(), number: z.number().int(), name: z.string() })
      .nullable()
      .openapi({ description: 'Temporada en la que la ganó; `null` en las medallas que da el admin a mano' }),
    rank: z.number().int().nullable().openapi({ description: 'Puesto en esa temporada' }),
    source: z.enum(['admin', 'auto', 'season', 'event']).openapi({ description: 'Quién la dio: un admin, el motor, el cierre de temporada o un torneo (campeón o finalista)' }),
    event: z
      .object({ id: z.uuid(), name: z.string() })
      .nullable()
      .openapi({ description: 'El torneo de una medalla de campeón o finalista (`source = event`, replanteo 114)' }),
    design: MedalDesign.openapi({ description: 'El dibujo (replanteo 79). Sin emoji' }),
  })
  .openapi('Medal');
export const MedalQuery = listQuery(['created_at', 'title'], { sort: 'created_at', order: 'desc' }).extend({
  game: gameParam('Las medallas de este juego (replanteo 184). Sin esto, las de CS:S v34, con las de torneos'),
});
export const MedalList = Envelope(Medal).openapi('MedalList');

export const TeamStint = z
  .object({
    team: TeamRef,
    role: z.string().openapi({ description: '`player`, `sub` o `coach`' }),
    is_captain: z.boolean().openapi({ description: 'Es (o era) el líder del equipo' }),
    joined_at: z.string().nullable().openapi({ description: 'null en los planteles migrados (no había fecha)' }),
    left_at: z.string().nullable().openapi({ description: 'null = sigue en el equipo' }),
  })
  .openapi('TeamStint');
export const StintQuery = listQuery(['joined_at', 'left_at', 'name'], { sort: 'joined_at', order: 'desc' }).extend({
  active: boolParam('`true` solo los equipos actuales; `false`, los anteriores'),
  game: gameFilter(),
});
export const TeamStintList = Envelope(TeamStint).openapi('TeamStintList');

export const PublicDetails = z
  .object({
    avatar_url: z.string().nullable(),
    real_name: z.string().nullable(),
    country: z.string().nullable(),
    game_role: z.string().nullable(),
    steam: z.string().nullable(),
    faceit: z.string().nullable(),
    discord: z.string().nullable(),
    joined_at: z.string().nullable(),
    last_seen: z.string().nullable(),
  })
  .openapi('PublicDetails');

// Baneo activo (plan docs/bitacora/2026-10-25-baneos-web). El resto de los baneos está en schemas/bans.ts.
export const ActiveBan = z
  .object({
    id: z.uuid(),
    reason: z.string(),
    created_at: z.string(),
    expires_at: z.string().nullable().openapi({ description: '`null`: permanente' }),
    game: GameOrAll,
  })
  .openapi('ActiveBan', { description: 'Baneo activo en los servidores' });

/** Insignia de verificado (replanteo 90): la pone un admin. */
export const PlayerVerification = z
  .object({
    kind: z.enum(['gray', 'gold']).openapi({ description: 'gray: verificado; gold: verificado destacado' }),
    note: z.string().nullable().openapi({ description: 'El motivo que se lee en el tooltip (por ejemplo, "Verificación de identidad")' }),
  })
  .openapi('PlayerVerification');

/** La insignia de la fila de `players` (verified y verified_note), o null. */
export const verificationOf = (kind: string | null, note: string | null): z.infer<typeof PlayerVerification> | null =>
  kind === 'gray' || kind === 'gold' ? { kind, note } : null;

export const PlayerDetail = PlayerSummary.extend({
  cosmetics: CosmeticsFull.nullable().openapi({ description: 'Todo lo equipado (replanteo 113); null si no tiene nada' }),
  cover_url: z.string().nullable().openapi({ description: 'Portada del perfil (3:1; las subidas antes del 2026-11-15, 4:1); null si no tiene o si su perfil es privado' }),
  verification: PlayerVerification.nullable().openapi({ description: 'Insignia de verificado; null si no tiene' }),
  steam_id: z.string().nullable().openapi({ description: 'SteamID principal. Solo para el dueño y los admins: para los demás, null' }),
  steam_ids: z.array(z.string()).openapi({ description: 'Todos sus SteamID, el principal primero. Solo para el dueño y los admins: para los demás, vacío' }),
  bio: z.string().nullable(),
  achievements: z.string().nullable(),
  team_history_text: z.string().nullable().openapi({ description: 'Historial cargado a mano por el admin (texto libre)' }),
  privacy: z.enum(['public', 'private']),
  peak_elo: z.number().int().nullable(),
  stats: PlayerStatsDetail.nullable().openapi({ description: 'null si no jugó partidas terminadas' }),
  details: PublicDetails.nullable().openapi({ description: 'Datos personales. null si no tiene cuenta o si su perfil es privado' }),
  private: z.boolean().openapi({ description: 'true si los datos personales están ocultos por privacidad' }),
  ban: ActiveBan.nullable().openapi({ description: 'Baneo activo en los servidores; null si no está baneado. Con más de uno (uno por juego), el que vence último. Historial: /players/{id}/bans' }),
  bans: ActiveBan.array().openapi({ description: 'Todos sus baneos activos: a lo sumo uno por juego y uno de todos los juegos (replanteo 183)' }),
}).openapi('PlayerDetail', {
  description: 'Stats por mapa, medallas, historial de equipos y partidas van en sus listados: /players/{id}/map-stats, /medals, /teams y /matches',
});

export const PlayerMatch = z
  .object({
    match_id: z.uuid(),
    kind: z.enum(['mix', 'pcw', 'official']),
    played_at: z.string().nullable(),
    map: z.string().nullable(),
    side1_name: z.string().nullable(),
    side2_name: z.string().nullable(),
    score1: num,
    score2: num,
    side: z.number().int().nullable().openapi({ description: 'Bando del jugador (1 o 2)' }),
    won: z.boolean().nullable().openapi({ description: 'null si empató' }),
    parent_match_id: z.uuid().nullable().openapi({ description: 'Partida de torneo o PCW a la que pertenece este mapa (`!match`)' }),
    game_nick: z.string().nullable().openapi({ description: 'Nombre que usó en el juego' }),
    kills: num, deaths: num, assists: num, headshots: num, damage: num, rounds: num, rating: num,
    elo_before: num, elo_after: num, elo_delta: num,
    demo_status: z.string().nullable(),
    event: z.object({ id: z.uuid(), name: z.string() }).nullable().openapi({
      description: 'Torneo de la partida (en un mapa jugado con `!match`, el de su partida). null en mixes y PCW',
    }),
    label: z.string().nullable().openapi({ description: 'Fase en el torneo ("Final", "Grupo A · fecha 2"…). null fuera de un torneo' }),
  })
  .openapi('PlayerMatch');

export const PlayerMatchQuery = listQuery(['played_at', 'rating', 'kills', 'elo_delta'], { sort: 'played_at', order: 'desc' }).extend({
  kind: z.enum(['mix', 'pcw', 'official']).optional(),
  result: z.enum(['won', 'lost', 'draw']).optional(),
  map: z.string().max(40).optional().openapi({ description: 'Mapa (contiene)' }),
  from: dateParam('Jugadas desde'),
  to: dateParam('Jugadas hasta'),
  game: gameFilter('Solo las de este juego (replanteo 184). Sin esto, las de todos'),
});
export const PlayerMatchList = Envelope(PlayerMatch).openapi('PlayerMatchList');

/** Las rutas públicas de un jugador aceptan su id o su nick (sin distinguir mayúsculas). */
/** La ficha vista en un juego: su ELO, sus estadísticas y sus equipos (replanteo 184). */
export const PlayerGameQuery = z.object({ game: gameParam() });

export const IdParam = z.object({
  id: z
    .string()
    .trim()
    .min(1)
    .max(40)
    .openapi({ param: { name: 'id', in: 'path' }, description: 'Id de la ficha o su nick (sin distinguir mayúsculas)', example: 'Mecha' }),
});

// ---------- historial de ELO, palmarés y medallas agrupadas (plan docs/bitacora/2026-10-24-api-mixes-perfil-ranking) ----------

export const EloHistoryQuery = listQuery(['at'], { sort: 'at', order: 'desc' }).extend({
  per: z.coerce.number().int().min(1).max(100).default(30).openapi({ description: 'Elementos por página (máximo 100)' }),
  game: gameParam(),
});
export const EloPoint = z
  .object({
    match_id: z.uuid(),
    map: z.string().nullable(),
    at: z.string().nullable(),
    elo_before: num,
    elo_after: z.number().int(),
    elo_delta: num,
  })
  .openapi('EloPoint');
export const EloHistoryList = Envelope(EloPoint).openapi('EloHistoryList', {
  description: 'Un punto por mix que movió su ELO. Por defecto los 30 más recientes, del más nuevo al más viejo',
});

export const TITLE_RESULTS = ['champion', 'runner_up'] as const;
export const TitleQuery = listQuery(['at', 'event'], { sort: 'at', order: 'desc' }).extend({
  result: z.enum(TITLE_RESULTS).optional().openapi({ description: '`champion` o `runner_up`' }),
});
export const Title = z
  .object({
    event: z.object({ id: z.uuid(), name: z.string() }),
    result: z.enum(TITLE_RESULTS).openapi({ description: '`champion` (campeón) o `runner_up` (perdió la final)' }),
    team: TeamRef.openapi({ description: 'Equipo con el que estaba inscrito' }),
    at: z.string().nullable().openapi({ description: 'Fecha de la final (o del último partido, en una liga sin final)' }),
  })
  .openapi('Title');
export const TitleList = Envelope(Title).openapi('TitleList');

export const MedalSummaryQuery = listQuery(['count', 'last_at', 'title'], { sort: 'count', order: 'desc' }).extend({
  game: gameParam('Las medallas de este juego (replanteo 184). Sin esto, las de CS:S v34, con las de torneos'),
});
export const MedalSummary = z
  .object({
    title: z.string(),
    count: z.number().int(),
    design: MedalDesign,
    last_at: z.string().openapi({ description: 'La más reciente' }),
    definition_id: z.uuid().openapi({ description: 'La definición: con `title` y `rank` identifica el logro (replanteo 123)' }),
    rank: z.number().int().nullable().openapi({ description: 'Puesto, en las de temporada' }),
  })
  .openapi('MedalSummary');
export const MedalSummaryList = Envelope(MedalSummary).openapi('MedalSummaryList', {
  description: 'Medallas agrupadas por título y definición, con la cantidad. El detalle de cada una está en `/players/{id}/medals`',
});

// ---------- ranking de jugadores y comparador ----------

export const LEVEL_RANGES = ['10', '7-9', '1-6'] as const;
export const RankingPlayerQuery = listQuery(['position', 'rating', 'kd', 'matches'], { sort: 'position', order: 'asc' }).extend({
  q: z.string().max(60).optional().openapi({ description: 'Busca en el alias y en los equipos actuales' }),
  level: z.enum(LEVEL_RANGES).optional().openapi({ description: 'Nivel: `10`, `7-9` o `1-6`' }),
  team: z.uuid().optional().openapi({ description: 'Jugadores activos de un equipo oficial' }),
  game: gameParam('El ranking de este juego: su ELO, sus estadísticas y sus equipos (replanteo 184). Sin esto, CS:S v34'),
  ...playerFilterShape,
});
export const RankingPlayer = z
  .object({
    position: z.number().int().openapi({ description: 'Posición global por ELO (no cambia al filtrar; empatados comparten posición)' }),
    player: z.object({
      id: z.uuid(), alias: z.string(), photo_url: z.string().nullable(), vip: z.boolean(), verified: z.enum(['gray', 'gold']).nullable(),
      cosmetics: CosmeticsLight.nullable().openapi({ description: 'Marco y efecto de nombre (replanteo 113)' }),
    }),
    level: z.number().int().min(1).max(10).nullable(),
    elo: z.number().int(),
    teams: z.array(TeamRef),
    rating: num,
    kd: num,
    matches: z.number().int().openapi({ description: 'Partidas terminadas (mixes, PCW y torneos)' }),
    elo_matches: z.number().int().openapi({ description: 'Mixes que movieron su ELO' }),
    country: z.string().nullable().openapi({ description: 'null si el perfil es privado o no tiene cuenta' }),
    game_role: z.string().nullable().openapi({ description: 'Puesto preferido; null si el perfil es privado o no tiene cuenta' }),
    elo_trend: z.array(z.number().int()).openapi({ description: 'ELO después de cada uno de sus últimos 30 mixes, del más viejo al más nuevo' }),
    ...foundShape,
  })
  .openapi('RankingPlayer');
export const RankingPlayerList = Envelope(RankingPlayer).openapi('RankingPlayerList');

export const CompareQuery = z.object({
  a: z.string().trim().min(1).max(40).openapi({ description: 'Jugador A: id o nick' }),
  b: z.string().trim().min(1).max(40).openapi({ description: 'Jugador B: id o nick' }),
  c: z.string().trim().min(1).max(40).optional().openapi({ description: 'Tercer jugador (VIP)' }),
  d: z.string().trim().min(1).max(40).optional().openapi({ description: 'Cuarto jugador (VIP)' }),
  e: z.string().trim().min(1).max(40).optional().openapi({ description: 'Quinto jugador (VIP)' }),
  game: gameParam('Compara en este juego (replanteo 184). Sin esto, CS:S v34'),
});
export const ComparePlayer = z
  .object({
    player: z.object({
      id: z.uuid(), alias: z.string(), photo_url: z.string().nullable(), vip: z.boolean(), verified: z.enum(['gray', 'gold']).nullable(),
      cosmetics: CosmeticsLight.nullable().openapi({ description: 'Marco y efecto de nombre (replanteo 113)' }),
    }),
    teams: z.array(TeamRef),
    game_role: z.string().nullable(),
    level: z.number().int().min(1).max(10).nullable(),
    elo: z.number().int().nullable(),
    rating: num,
    kd: num,
    hs: num.openapi({ description: '% de kills con headshot' }),
    adr: num,
    win_rate: num.openapi({ description: '% de victorias (0 a 100)' }),
    matches: z.number().int().openapi({ description: 'Partidas terminadas' }),
    elo_matches: z.number().int(),
    elo_history: z.array(z.number().int()).openapi({ description: 'ELO después de cada uno de sus últimos 30 mixes, del más viejo al más nuevo' }),
  })
  .openapi('ComparePlayer');
const CompareTogether = z.object({
  same_team: z.object({ matches: z.number().int(), wins: z.number().int() }).openapi({ description: 'Mixes en el mismo bando y cuántos ganaron' }),
  against: z.object({ matches: z.number().int(), a_wins: z.number().int() }).openapi({ description: 'Mixes como rivales y cuántos ganó A' }),
});
export const Compare = z
  .object({
    a: ComparePlayer,
    b: ComparePlayer,
    together: CompareTogether,
    others: z
      .array(z.object({ player: ComparePlayer, together: CompareTogether }))
      .openapi({ description: 'El tercero, el cuarto y el quinto (VIP), en el orden pedido, con sus mixes contra y junto a A. Vacío con dos jugadores' }),
  })
  .openapi('Compare');

// ---------- widget para streamers (replanteo 110, bitácora 2026-11-10-widget-streamers-en-main) ----------

export const WIDGET_PERIODS = ['today', '24h', 'season', 'all'] as const;

export const WidgetQuery = z
  .object({
    period: z.enum(WIDGET_PERIODS).optional().openapi({
      description:
        '`today`: desde `since` (la medianoche de la PC del streamer); `24h`: las últimas 24 horas; `season`: desde el comienzo de la temporada activa; `all`: todo. ' +
        'Sin esto, el que guardó el dueño (`v=` de `settings`, replanteo 112) y, si no guardó nada, `today`',
    }),
    since: z.iso.datetime({ offset: true }).optional().openapi({
      description: 'Con `today` o sin `period`: desde cuándo cuenta "hoy". Hasta 48 horas atrás. Sin esto, las últimas 24 horas',
      example: '2026-11-10T03:00:00.000Z',
    }),
    game: gameParam('El ELO, los puestos, el equipo y los mixes de este juego (replanteo 184). Sin esto, CS:S v34'),
  })
  .refine((q) => !q.since || !q.period || q.period === 'today', { message: '`since` solo va con `period=today` o sin `period`', path: ['since'] })
  .refine(
    (q) => {
      if (!q.since) return true;
      const t = Date.parse(q.since);
      return t <= Date.now() + 60_000 && t >= Date.now() - 48 * 3600_000;
    },
    { message: '`since` tiene que estar entre hace 48 horas y ahora', path: ['since'] },
  );

const int = z.number().int();
export const WidgetPeriodStats = z.object({
  v: int, d: int, e: int,
  elo: int.openapi({ description: 'ELO ganado o perdido en el período' }),
  kills: int, deaths: int, rounds: int, damage: int, headshots: int,
  k3: int, k4: int, k5: int,
  sniper: int.openapi({ description: 'Kills con AWP y Scout (reporter 2.7.0 en adelante)' }),
  knife: int,
  clutches: int.openapi({ description: 'Clutches ganados, 1v1 a 1v5 (reporter 2.7.0 en adelante)' }),
  entries: int.openapi({ description: 'Primeras kills de la ronda' }),
  pistols: int.openapi({ description: 'Rondas de pistola ganadas (reporter 2.7.0 en adelante)' }),
  rating: num,
});

export const WidgetData = z
  .object({
    id: z.uuid(),
    game: Game.optional().openapi({ description: 'El juego de los datos (replanteo 184)' }),
    nick: z.string(),
    team_tag: z.string().nullable().openapi({ description: 'Sigla de su primer equipo oficial; null sin equipo o si el equipo no tiene sigla' }),
    country: z.string().nullable().openapi({ description: 'País del perfil; null si no tiene o si el perfil es privado' }),
    photo_url: z.string().nullable().openapi({ description: 'Foto del perfil público (replanteo 111); null si no tiene' }),
    elo: int,
    peak_elo: int,
    rank: int.nullable().openapi({ description: 'Puesto en el ranking general; null sin ELO' }),
    country_rank: int.nullable().openapi({ description: 'Puesto entre los de su país; null sin país o sin ELO' }),
    period: WidgetPeriodStats,
    ultimos: z
      .array(z.object({ r: z.enum(['V', 'D', 'E']), elo: int.nullable() }))
      .openapi({ description: 'Últimos 10 mixes, del más nuevo al más viejo (de cualquier fecha)' }),
    settings: z.string().nullable().openapi({
      description: 'Lo que guardó el dueño (replanteo 112), con el formato de la URL del widget sin el `id` (`d=stats&v=historico`); null si no guardó nada',
      example: 'd=stats&v=historico&h=photo',
    }),
  })
  .openapi('WidgetData');

/** Lo que acepta la base en `widget_settings.query` (replanteo 112). */
const WIDGET_QUERY = /^[A-Za-z0-9=&,_%.+-]*$/;

export const WidgetSaveBody = z
  .object({
    query: z.string().max(600).regex(WIDGET_QUERY, 'Solo el texto de opciones de la URL del widget').openapi({
      description: 'Las opciones con el formato de la URL del widget, sin el `id`. Vacío = las de fábrica',
      example: 'd=stats&v=historico&h=photo',
    }),
  })
  .openapi('WidgetSaveBody');

export const WidgetSaved = z
  .object({ query: z.string(), updated_at: z.string() })
  .openapi('WidgetSaved');
