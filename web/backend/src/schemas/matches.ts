import { z } from '@hono/zod-openapi';
import { boolParam, dateParam, Envelope, listQuery } from '../lib/list';
import { Clutches, ReviewStatus } from './common';
import { LiveGameRef, MixMvp } from './live';
import { TeamRef } from './players';
import { Game, gameFilter } from './servers';

const num = z.number().nullable();

export const MatchKind = z.enum(['mix', 'pcw', 'official']);

export const MatchStatus = z.enum(['upcoming', 'live', 'finished', 'cancelled']);

/** Revisión de un mix interrumpido por una caída: pendiente, ELO aplicado o descartado. */
export { ReviewStatus };

export const MatchListQuery = listQuery(['played_at', 'starts_at', 'round_diff', 'mvp_rating'], { sort: 'played_at', order: 'desc' }).extend({
  kind: MatchKind.optional().openapi({ description: '`official` (torneo), `pcw` o `mix`. Sin filtro: todas' }),
  status: z
    .string()
    .transform((v, ctx) => {
      const list = [...new Set(v.split(',').map((s) => s.trim()).filter(Boolean))];
      const bad = list.filter((s) => !MatchStatus.safeParse(s).success);
      if (!list.length || bad.length) {
        ctx.addIssue({ code: 'custom', message: `Estado no válido: ${bad.join(', ') || '(vacío)'}. Usa upcoming, live, finished o cancelled.` });
        return z.NEVER;
      }
      return list as z.infer<typeof MatchStatus>[];
    })
    .optional()
    .openapi({
      type: 'string',
      example: 'finished,cancelled',
      description: 'Uno o varios estados separados por comas: `upcoming`, `live`, `finished` o `cancelled`. Sin filtro: todos',
    }),
  mine: boolParam('`true`: solo las partidas donde jugó el usuario (pide sesión; sin ficha, la lista viene vacía)'),
  event: z.uuid().optional().openapi({ description: 'Partidas de un torneo' }),
  team: z.uuid().optional().openapi({ description: 'Partidas de un equipo' }),
  player: z.string().trim().min(1).max(40).optional().openapi({ description: 'Partidas donde jugó un jugador, por id o nick (en una serie, en alguno de sus mapas)' }),
  with: z.string().trim().min(1).max(40).optional().openapi({ description: 'VIP. Con `player`: en las que este otro jugó en su mismo bando (id o nick)' }),
  against: z.string().trim().min(1).max(40).optional().openapi({ description: 'VIP. Con `player`: en las que este otro jugó en el bando contrario (id o nick)' }),
  max_diff: z.coerce.number().int().min(0).max(30).optional().openapi({ description: 'VIP. Diferencia de rondas máxima (en una serie, en todos sus mapas)' }),
  demo: boolParam('VIP. `true`: solo con demo para descargar'),
  favorites: boolParam('`true`: solo mis favoritas (pide sesión)'),
  server: z.uuid().optional().openapi({ description: 'Partidas de un servidor (`GET /api/v1/servers/status` da los ids)' }),
  map: z.string().max(40).optional().openapi({ description: 'Mapa (contiene)' }),
  from: dateParam('Desde (fecha jugada, o programada si no se jugó)'),
  to: dateParam('Hasta (fecha jugada, o programada si no se jugó)'),
  q: z.string().max(60).optional().openapi({ description: 'Busca en equipos, bandos, torneo y nombres de los jugadores' }),
  review: ReviewStatus.optional().openapi({ description: 'Mixes interrumpidos por una caída: `pending` (falta que un admin decida), `applied` o `discarded`' }),
  game: gameFilter('Solo las partidas de este juego (replanteo 184). Sin esto, las de todos'),
});

const Side = z
  .object({
    name: z.string().nullable().openapi({ description: 'Nombre del equipo o del bando del mix' }),
    team: TeamRef.nullable().openapi({ description: 'Equipo (torneo o PCW); null en un mix o si todavía no se definió' }),
    score: num.openapi({ description: 'Mapas ganados (serie) o rondas (mix)' }),
  })
  .openapi('MatchSide');

export const MatchSummary = z
  .object({
    id: z.uuid(),
    kind: MatchKind,
    status: z.enum(['upcoming', 'live', 'finished', 'cancelled']),
    label: z.string().nullable().openapi({ description: 'Fase en un torneo ("Semifinal", "Grupo A · fecha 2"…)' }),
    event: z.object({ id: z.uuid(), name: z.string() }).nullable(),
    side1: Side,
    side2: Side,
    winner_side: z.number().int().nullable().openapi({ description: '1, 2 o null (sin terminar o empate)' }),
    best_of: z.number().int(),
    map: z.string().nullable(),
    starts_at: z.string().nullable(),
    played_at: z.string().nullable(),
    end_reason: z.string().nullable().openapi({ description: '`surrender` (rendición), `walkover` (W.O.) o `crash` (mix interrumpido con el ELO aprobado)' }),
    cancel_reason: z.string().nullable().openapi({ description: 'Cancelada: `admin`, `map_change`, `abandoned` o `crash` (interrumpida por una caída)' }),
    review: ReviewStatus.nullable().openapi({ description: 'Mix interrumpido por una caída: estado de la revisión del ELO; null en el resto' }),
    demo_status: z.string(),
    parent_match_id: z.uuid().nullable().openapi({ description: 'Mix vinculado con !match: la partida de torneo o PCW a la que pertenece' }),
    game: Game.openapi({ description: 'El juego de la partida (replanteo 184)' }),
  })
  .openapi('MatchSummary');

// (E17) Fila del listado de /matches: el resumen más el MVP de los mixes.
export const MatchListItem = MatchSummary.extend({
  mvp: MixMvp.nullable().openapi({ description: 'Mix: el de mejor rating (como en `/mixes`); null en el resto' }),
  favorite: z.boolean().openapi({ description: 'Si la marcó como favorita quien consulta (`false` sin sesión; replanteo 140)' }),
}).openapi('MatchListItem');

// (E16) Cuántas hay de cada tipo con los mismos filtros, salvo `kind`.
export const MatchCounts = z
  .object({ all: z.number().int(), mix: z.number().int(), pcw: z.number().int(), official: z.number().int() })
  .openapi('MatchCounts');

export const MatchList = Envelope(MatchListItem)
  .extend({ counts: MatchCounts.openapi({ description: 'Partidas por tipo con los filtros de la consulta salvo `kind` (para los chips)' }) })
  .openapi('MatchList');

export const RosterPlayer = z
  .object({
    player_id: z.uuid().nullable(),
    alias: z.string(),
    guest: z.boolean().openapi({ description: 'Invitado sin ficha: en PCW, un invitado; en un torneo histórico, un jugador cargado solo con el nombre (replanteo 113)' }),
    rating: z.number().nullable().openapi({
      description: 'Rating de las últimas 4 semanas en partidas 5v5 de cualquier tipo (replanteo 44). null sin partidas o si es invitado',
    }),
  })
  .openapi('RosterPlayer');

export const PlayerLine = z
  .object({
    player_id: z.uuid().nullable(),
    alias: z.string().nullable().openapi({ description: 'Alias si está vinculado; si no, null' }),
    photo_url: z.string().nullable().openapi({ description: 'La foto de su perfil; null sin ficha, sin foto o si es un perfil privado sin foto de jugador' }),
    game_nick: z.string().nullable(),
    steam_id: z.string().nullable().openapi({ description: 'Solo si no tiene ficha: enlaza a `/api/v1/players/steam/{steamid}` (perfil sin reclamar)' }),
    side: z.number().int().nullable(),
    kills: num, deaths: num, assists: num, headshots: num, damage: num, rounds: num, rating: num,
    elo_delta: num,
    elo: z.number().int().nullable().openapi({ description: 'ELO actual (no el de esa partida); null sin ELO (bots, NOSTEAM)' }),
    level: z.number().int().min(1).max(10).nullable().openapi({ description: 'Nivel del ELO actual, para la insignia' }),
    // (replanteo 29) estadísticas estilo HLTV: totales; los cocientes los calcula el frontend.
    k2: num, k3: num, k4: num, k5: num,
    first_kills: num.openapi({ description: 'Duelos de entrada ganados (primera kill de la ronda)' }),
    first_deaths: num.openapi({ description: 'Duelos de entrada perdidos (primera muerte de la ronda)' }),
    plants: num, defuses: num,
    clutches: Clutches.nullable().openapi({ description: 'Clutches ganados; null si la partida no tiene datos de clutch (`clutch_data`)' }),
  })
  .openapi('PlayerLine');

export const GameRef = z
  .object({
    id: z.uuid(),
    map: z.string().nullable(),
    score1: num.openapi({ description: 'Rondas del bando 1 de la partida' }),
    score2: num,
    played_at: z.string().nullable(),
    demo_url: z.string().nullable(),
    demo_size: z.number().int().nullable().openapi({ description: 'Tamaño de la demo en bytes (null si no hay)' }),
    demo_status: z.string().openapi({ description: 'Estado de la demo del juego (`pending`, `uploaded`, `failed`…)' }),
    players: z.array(PlayerLine).openapi({
      description: 'Juego terminado: stats de cada jugador en ese mapa, en los lados de la serie, con su `elo_delta` y sus clutches. Vacío si no terminó',
    }),
  })
  .openapi('GameRef');

export const VetoState = z
  .object({
    pool: z.array(z.object({ name: z.string(), versions: z.array(z.string()) })),
    actions: z.array(z.object({ seq: z.number().int(), team_id: z.uuid().nullable(), map: z.string(), action: z.enum(['ban', 'pick']), version: z.string().nullable() })),
    sequence: z.array(z.enum(['ban', 'pick'])).openapi({ description: 'Orden de acciones según el BO' }),
    next: z.object({ team_id: z.uuid().nullable(), action: z.enum(['ban', 'pick']) }).nullable().openapi({ description: 'null si el veto terminó' }),
    maps_to_play: z.array(z.object({ map: z.string(), version: z.string(), decider: z.boolean() })).openapi({ description: 'Cuando termina: los picks en orden y el decisivo' }),
  })
  .openapi('VetoState');

export const MixReview = z
  .object({
    status: ReviewStatus,
    max_rounds: z.number().int().openapi({ description: 'Rondas del mix (sin prórroga)' }),
    rounds_played: z.number().int(),
    min_rounds: z.number().int().openapi({ description: '35 % de max_rounds, hacia arriba' }),
    can_apply: z.boolean().openapi({ description: 'Pendiente, con el mínimo de rondas y sin empate' }),
    blocked_reason: z.string().nullable().openapi({ description: 'Por qué no se puede aprobar (si está pendiente)' }),
  })
  .openapi('MixReview');

export const MatchDetail = MatchSummary.extend({
  stage: z.string().nullable(),
  phase: z.number().int().nullable(),
  grp: z.number().int().nullable(),
  round: z.number().int().nullable(),
  advantage_side: z.number().int().nullable().openapi({ description: 'Gran final con mapa de ventaja: bando que empezó 1-0' }),
  server: z.object({ id: z.uuid().nullable(), name: z.string().nullable(), address: z.string().nullable().openapi({ description: 'Dirección (`host:puerto`). Solo para quien juega la partida, el moderador y el admin (replanteo 177); null para los demás' }) }).nullable(),
  demo_url: z.string().nullable().openapi({ description: 'Mix con la demo subida: link de descarga' }),
  demo_size: z.number().int().nullable().openapi({ description: 'Tamaño de la demo en bytes (null si no hay)' }),
  link_code: z.string().nullable().openapi({ description: 'Código de !match: solo para los dos equipos, el organizador y los admins' }),
  roster1: z.array(RosterPlayer),
  roster2: z.array(RosterPlayer),
  maps_detail: z
    .array(
      z.object({
        map: z.string().nullable(), r1: num, r2: num,
        game_id: z.uuid().nullable().openapi({ description: 'Mix vinculado. null: resultado a mano, o un mix por aprobar visto por quien no gestiona el torneo' }),
        approved: z.boolean().nullable().openapi({ description: 'Mix vinculado: si ya lo aprobó un admin o moderador (los que vincula un organizador esperan aprobación). null: resultado a mano' }),
        played_at: z.string().nullable().openapi({ description: 'Cuándo se jugó el mapa (la del mix, o la que se cargó a mano). null si no la tiene' }),
      }),
    )
    .openapi({ description: 'Torneo o PCW: mapas de la serie' }),
  games: z.array(GameRef).openapi({ description: 'Torneo o PCW: mixes vinculados con !match (cada uno con sus stats en su propio detalle)' }),
  players: z.array(PlayerLine).openapi({ description: 'Mix: stats de cada jugador' }),
  series_players: z.array(PlayerLine).openapi({ description: 'Torneo o PCW: stats de la serie, sumadas sobre los juegos vinculados terminados, en los lados de la serie; `rating` ponderado por rondas, `elo_delta` sumado (cada juego mueve el ELO) y `clutches` sumados de los juegos con datos de clutch (null si ninguno tiene). Vacío en los mixes y si no se terminó ningún juego' }),
  clutch_data: z.boolean().openapi({ description: 'Mix: si hay datos de clutch (los mixes anteriores al registro de jugadas no tienen)' }),
  mvp: PlayerLine.nullable().openapi({ description: 'Mix: el de mejor rating' }),
  veto: VetoState.nullable().openapi({ description: 'Torneo o PCW' }),
  review_detail: MixReview.nullable().openapi({ description: 'Mix interrumpido por una caída: lo que necesita el admin para decidir' }),
  live: LiveGameRef.nullable().openapi({ description: 'Torneo o PCW: el juego vinculado con !match que se está jugando ahora' }),
  viewer: z
    .object({
      can_veto: z.boolean(), can_chat: z.boolean(), can_manage: z.boolean(), is_participant: z.boolean(),
      report: z
        .object({
          until: z.string().openapi({ description: 'Hasta cuándo se puede reportar (72 h después de que terminó)' }),
          targets: z.array(z.uuid()).openapi({ description: 'Fichas (`player_id`) que se pueden reportar: jugaron la partida y tienen cuenta' }),
          done: z.array(z.uuid()).openapi({ description: 'Fichas que quien consulta ya reportó en esta partida' }),
        })
        .nullable()
        .openapi({ description: 'Reportar a un jugador (replanteo 176). null si quien consulta no la jugó, si no terminó o si pasaron 72 h' }),
    })
    .nullable()
    .openapi({ description: 'Qué puede hacer quien consulta (null sin sesión)' }),
}).openapi('MatchDetail');

export const ChatMessage = z
  .object({ id: z.number().int(), user_id: z.uuid().nullable(), alias: z.string(), message: z.string(), created_at: z.string(), side: z.number().int().nullable().optional() })
  .openapi('ChatMessage');

export const ChatQuery = z.object({
  after: z.coerce.number().int().optional().openapi({ description: 'Los mensajes con id mayor (los nuevos), del más viejo al más nuevo' }),
  before: z.coerce.number().int().optional().openapi({ description: 'Los mensajes con id menor (los anteriores, para cargar historial)' }),
  limit: z.coerce.number().int().min(1).max(100).default(50).openapi({ description: 'Cuántos (máximo 100)' }),
});

export const ChatPage = z
  .object({
    items: z.array(ChatMessage).openapi({ description: 'Del más viejo al más nuevo' }),
    has_more: z.boolean().openapi({ description: 'Hay más en la dirección pedida (anteriores sin `after`; nuevos con `after`)' }),
    limit: z.number().int(),
  })
  .openapi('ChatPage');

export const ChatBody = z.object({ message: z.string().trim().min(1).max(300), team_only: z.boolean().optional().openapi({ description: 'En una sala de matchmaking: solo a tu equipo' }) }).openapi('ChatBody');
// (replanteo 176) Los mismos motivos que el reporte desde la sala del matchmaking.
export const MatchReportBody = z
  .object({
    player_id: z.uuid().openapi({ description: 'La ficha del jugador reportado' }),
    reason: z.enum(['afk', 'toxic', 'cheat', 'abandon', 'other']),
    note: z.string().trim().max(500).optional(),
  })
  .openapi('MatchReportBody');
export const VetoBody = z
  .object({ map: z.string().min(1).max(40), version: z.string().min(1).max(40).optional() })
  .openapi('VetoBody');

export const ScheduleBody = z
  .object({
    starts_at: z.iso.datetime({ offset: true }).nullable().optional(),
    server_id: z.uuid().nullable().optional(),
  })
  .refine((b) => b.starts_at !== undefined || b.server_id !== undefined, { message: 'No hay nada para actualizar.' })
  .openapi('ScheduleBody');

export const MapScore = z.object({
  map: z.string().trim().max(40).optional(),
  r1: z.number().int().min(0).max(99),
  r2: z.number().int().min(0).max(99),
});

export const ResultBody = z
  .object({
    maps: z.array(MapScore).min(1).max(5).optional().openapi({ description: 'Mapas jugados con las rondas de cada equipo' }),
    walkover: z.uuid().optional().openapi({ description: 'W.O.: id del equipo que gana (el que se presentó)' }),
    clear: z.literal(true).optional().openapi({ description: 'Anula el resultado y la partida vuelve a pendiente' }),
    played_at: z.iso.date().or(z.iso.datetime({ offset: true })).optional().openapi({ description: 'Con `walkover` o `maps`: cuándo se jugó (por ejemplo, el W.O. de un torneo histórico)' }),
  })
  .refine((b) => [b.maps, b.walkover, b.clear].filter((x) => x !== undefined).length === 1, { message: 'Manda maps, walkover o clear (uno solo).' })
  .openapi('ResultBody');

export const GameCandidate = z
  .object({
    game_id: z.uuid(),
    map: z.string().nullable(),
    played_at: z.string().nullable(),
    score1: z.number().int().nullable().openapi({ description: 'Rondas del bando 1 del mix' }),
    score2: z.number().int().nullable(),
    server_name: z.string().nullable(),
    players: z.number().int().openapi({ description: 'Jugadores con rondas en el mix' }),
    registered: z.number().int().openapi({ description: 'Cuántos de ellos son inscritos de alguno de los dos equipos' }),
    side1: z.number().int().openapi({ description: 'Bando del mix que jugó como el equipo 1 (deducido por los inscritos, o el guardado si ya está vinculado)' }),
    linked: z.boolean().openapi({ description: 'Ya está vinculado a esta partida' }),
    approved: z.boolean().nullable().openapi({ description: 'Vinculado a esta partida: si ya está aprobado. null si no está vinculado' }),
  })
  .openapi('GameCandidate');

// `relevance`: primero los ya vinculados, después los que más inscritos tienen y después los más nuevos.
export const GameCandidateQuery = listQuery(['relevance'], { sort: 'relevance', order: 'desc' }, 100).extend({
  from: dateParam('Jugados desde esta fecha'),
  to: dateParam('Jugados hasta esta fecha (exclusivo)'),
  map: z.string().max(40).optional().openapi({ description: 'Parte del nombre del mapa' }),
  server: z.uuid().optional().openapi({ description: 'Servidor' }),
});
export const GameCandidateList = Envelope(GameCandidate).openapi('GameCandidateList');

export const SeriesMap = z
  .object({
    game_id: z.uuid().optional().openapi({ description: 'Mix vinculado: las rondas y el mapa salen del mix' }),
    side1: z.union([z.literal(1), z.literal(2)]).optional().openapi({ description: 'Con `game_id`: bando del mix que es el equipo 1. Si falta, se deduce' }),
    map: z.string().max(40).nullable().optional().openapi({ description: 'Resultado a mano: el mapa' }),
    r1: z.number().int().min(0).max(99).optional().openapi({ description: 'Resultado a mano: rondas del equipo 1' }),
    r2: z.number().int().min(0).max(99).optional(),
    played_at: z.iso.date().or(z.iso.datetime({ offset: true })).optional().openapi({ description: 'Resultado a mano: cuándo se jugó (AAAA-MM-DD o fecha y hora). En un histórico, si falta, la del comienzo del torneo' }),
  })
  .refine((x) => (x.game_id ? x.r1 === undefined && x.r2 === undefined : x.r1 !== undefined && x.r2 !== undefined), {
    message: 'Cada mapa lleva `game_id` (mix vinculado) o `r1` y `r2` (resultado a mano).',
  })
  .openapi('SeriesMap');

export const SeriesMapsBody = z
  .object({ maps: z.array(SeriesMap).max(5).openapi({ description: 'Los mapas de la serie en orden. Lista vacía: sin resultado' }) })
  .openapi('SeriesMapsBody');

export const MatchParam = z.object({ id: z.uuid().openapi({ param: { name: 'id', in: 'path' } }) });
export const MatchGameParam = MatchParam.extend({ gameId: z.uuid().openapi({ param: { name: 'gameId', in: 'path' } }) });
export const GameReviewBody = z
  .object({ approve: z.boolean().openapi({ description: '`true` aprueba el mix vinculado; `false` lo rechaza: se desvincula y el mapa queda con su marcador como resultado a mano' }) })
  .openapi('GameReviewBody');
export const ChatParam = z.object({ id: z.coerce.number().int().openapi({ param: { name: 'id', in: 'path' } }) });
