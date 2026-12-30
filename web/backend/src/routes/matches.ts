import { createRoute, z } from '@hono/zod-openapi';
import { currentUser, isAdmin, optionalUser, requireAdmin, requireUser } from '../lib/auth';
import { levelOf, must, mustHave, notFound, searchTerm } from '../lib/db';
import { STEAM64 } from '../schemas/claim';
import { notModified } from '../lib/etag';
import { AppError, fromPostgrest } from '../lib/errors';
import { envelope, runList } from '../lib/list';
import { createRouter } from '../lib/router';
import { serviceClient, type Db } from '../lib/supabase';
import { bearer, errorResponses, json } from '../schemas/common';
import {
  ChatBody,
  ChatMessage,
  ChatPage,
  ChatParam,
  ChatQuery,
  GameCandidate,
  GameCandidateList,
  GameCandidateQuery,
  GameReviewBody,
  MatchGameParam,
  MatchDetail,
  MatchList,
  MatchListQuery,
  MatchParam,
  MatchReportBody,
  ResultBody,
  ScheduleBody,
  SeriesMapsBody,
  VetoBody,
  type PlayerLine,
  type RosterPlayer,
} from '../schemas/matches';
import type { MixMvp } from '../schemas/live';
import { eloBySteam, eloLevel, LIVE_LIST, toLiveGame, type LiveRow } from '../services/live';
import { resolvePlayer } from '../services/players';
import { requireVip } from '../services/vip';
import { clutchesOf, demoUrl, markHistoricSides, MATCH_LIST, mixReview, sumSeries, toSummary, vetoState, type MatchRow, type StatRow } from '../services/matches';

const DETAIL = 'maps, server_id, cancel_reason, external_id, advantage_side, demo_size';

// Lo que usan los filtros del listado de un query builder de PostgREST (como Orderable en lib/list.ts).
interface Filters<Q> {
  eq(column: string, value: unknown): Q;
  in(column: string, values: readonly unknown[]): Q;
  or(filters: string): Q;
  contains(column: string, value: unknown): Q;
  ilike(column: string, pattern: string): Q;
  gte(column: string, value: unknown): Q;
  lte(column: string, value: unknown): Q;
}

const done = { 204: { description: 'Hecho' } } as const;

// ---------- rutas públicas ----------

const list = createRoute({
  method: 'get', path: '/api/v1/matches', tags: ['Partidas'], middleware: [optionalUser] as const,
  summary: 'Partidas',
  description:
    'Torneo, PCW y mixes (sin byes). Por defecto, la más nueva primero. Sin sesión, salvo `mine` y `favorites` (401) y los filtros VIP: ' +
    '`with`, `against`, `max_diff`, `demo` y los órdenes `round_diff` y `mvp_rating` (401 sin sesión, 403 `VIP_REQUIRED` sin VIP).',
  request: { query: MatchListQuery },
  responses: { 200: { description: 'Partidas', ...json(MatchList) }, ...errorResponses(400, 401, 403, 404) },
});

const detail = createRoute({
  method: 'get', path: '/api/v1/matches/{id}', tags: ['Partidas'], middleware: [optionalUser] as const,
  summary: 'Detalle de una partida',
  description:
    'Bandos, serie, mapas jugados, stats, veto, servidor y demo. Con sesión suma el código de `!match` (si corresponde) y `viewer`. ' +
    'Responde con `ETag`: mandando `If-None-Match` se puede consultar cada pocos segundos y la API contesta `304` si no cambió.',
  request: { params: MatchParam },
  responses: { 200: { description: 'Partida', ...json(MatchDetail) }, 304: { description: 'Sin cambios' }, ...errorResponses(400, 401, 404) },
});

const chat = createRoute({
  method: 'get', path: '/api/v1/matches/{id}/chat', tags: ['Partidas'], middleware: [optionalUser] as const,
  summary: 'Chat de la partida',
  description:
    'Paginación por cursor: sin parámetros, los últimos `limit`; con `before`, los anteriores a ese id (historial); ' +
    'con `after`, los nuevos desde ese id (para consultar cada pocos segundos). Siempre del más viejo al más nuevo.',
  request: { params: MatchParam, query: ChatQuery },
  responses: { 200: { description: 'Mensajes', ...json(ChatPage) }, ...errorResponses(400, 401) },
});

// ---------- con sesión ----------

const sendChat = createRoute({
  method: 'post', path: '/api/v1/matches/{id}/chat', tags: ['Partidas'], security: bearer, middleware: [requireUser] as const,
  summary: 'Escribir en el chat',
  description: 'En torneos y PCW: los integrantes de los dos equipos, el organizador y los admins. En los mixes, cualquiera con sesión. Un mensaje cada 2 segundos.',
  request: { params: MatchParam, body: { required: true, ...json(ChatBody) } },
  responses: { 201: { description: 'Enviado', ...json(ChatMessage) }, ...errorResponses(400, 401, 403) },
});

const report = createRoute({
  method: 'post', path: '/api/v1/matches/{id}/reports', tags: ['Partidas'], security: bearer, middleware: [requireUser] as const,
  summary: 'Reportar a un jugador de la partida',
  description:
    'Mix, matchmaking, PCW o torneo: quien la jugó, a otro que la jugó y tiene cuenta, hasta 72 h después de que terminó. ' +
    'Uno por jugador y partida, 20 por día. Lo revisan moderadores y admins (replanteo 176).',
  request: { params: MatchParam, body: { required: true, ...json(MatchReportBody) } },
  responses: { ...done, ...errorResponses(400, 401) },
});

const deleteChat = createRoute({
  method: 'delete', path: '/api/v1/chat/{id}', tags: ['Partidas'], security: bearer, middleware: [requireUser] as const,
  summary: 'Borrar un mensaje', description: 'El propio, o cualquiera si es admin.',
  request: { params: ChatParam },
  responses: { ...done, ...errorResponses(400, 401, 404) },
});

const veto = createRoute({
  method: 'post', path: '/api/v1/matches/{id}/veto', tags: ['Partidas'], security: bearer, middleware: [requireUser] as const,
  summary: 'Vetar o elegir un mapa',
  description: 'El capitán del equipo al que le toca. Si el mapa tiene versiones y es un pick, `version` es obligatoria.',
  request: { params: MatchParam, body: { required: true, ...json(VetoBody) } },
  responses: { ...done, ...errorResponses(400, 401, 403) },
});

// ---------- organizador o admin ----------

const schedule = createRoute({
  method: 'patch', path: '/api/v1/matches/{id}', tags: ['Torneos'], security: bearer, middleware: [requireUser] as const,
  summary: 'Hora y servidor de una partida', description: 'El organizador del torneo o un admin.',
  request: { params: MatchParam, body: { required: true, ...json(ScheduleBody) } },
  responses: { ...done, ...errorResponses(400, 401, 403) },
});

const result = createRoute({
  method: 'post', path: '/api/v1/matches/{id}/result', tags: ['Torneos'], security: bearer, middleware: [requireUser] as const,
  summary: 'Resultado a mano de una partida de torneo',
  description:
    'El organizador del torneo o un admin, cuando el resultado no llegó del servidor (caída, W.O. o corrección). ' +
    'Mandar `maps` (rondas de cada mapa; no puede haber mapas empatados), `walkover` (id del equipo que gana) o `clear: true`. ' +
    '`played_at`, con `maps` o `walkover`: la fecha en que se jugó (por ejemplo, en un torneo histórico). ' +
    'Si cambia el ganador, la llave se corrige sola; falla si ya se jugaron partidas que dependían de esta.',
  request: { params: MatchParam, body: { required: true, ...json(ResultBody) } },
  responses: { ...done, ...errorResponses(400, 401, 403) },
});

const candidates = createRoute({
  method: 'get', path: '/api/v1/matches/{id}/games/candidates', tags: ['Torneos'], security: bearer, middleware: [requireUser] as const,
  summary: 'Mixes para vincular a una partida de torneo',
  description:
    'Admin, moderador u organizador del torneo. Mixes terminados de los últimos 14 días sin vincular (y los ya vinculados a esta ' +
    'partida), jugados por al menos un inscrito de alguno de los dos equipos. En un torneo histórico, cualquier mix terminado y sin ' +
    'vincular. Primero los vinculados y después los que más inscritos tienen. `side1` dice qué bando del mix fue el equipo 1 (sin ' +
    'inscritos que lo decidan, lo elige quien vincula). Filtros por fecha, mapa y servidor, y paginado (hasta 100 por página).',
  request: { params: MatchParam, query: GameCandidateQuery },
  responses: { 200: { description: 'Mixes', ...json(GameCandidateList) }, ...errorResponses(400, 401, 403, 404) },
});

const seriesMaps = createRoute({
  method: 'put', path: '/api/v1/matches/{id}/maps', tags: ['Torneos'], security: bearer, middleware: [requireUser] as const,
  summary: 'Mapas de una serie de torneo: mix vinculado o resultado a mano',
  description:
    'Admin, moderador u organizador del torneo. Reemplaza los mapas de la serie, en orden. Cada uno lleva `game_id` (vincula un mix ya ' +
    'jugado: el mapa, las rondas y las stats salen de él; `side1` opcional) o `map`, `r1` y `r2` (resultado a mano: la página de la ' +
    'partida dice "Sin detalle de la partida" en ese mapa; `played_at` opcional). Lo que vincula un organizador queda por aprobar: ' +
    'cuenta en la llave, pero sus stats no se ven hasta que lo apruebe un admin o moderador. Si la serie queda definida, se cierra y la llave avanza; si no, queda en ' +
    'curso con esos mapas. Los mixes que salen de la lista se desvinculan. `409` si un mix ya está vinculado a otra partida; `400` si ' +
    'un mapa termina empatado, hay más mapas que el BO o ya se armó lo que dependía de esta partida.',
  request: { params: MatchParam, body: { required: true, ...json(SeriesMapsBody) } },
  responses: { ...done, ...errorResponses(400, 401, 403, 404, 409) },
});

const resetVeto = createRoute({
  method: 'delete', path: '/api/v1/matches/{id}/veto', tags: ['Torneos'], security: bearer, middleware: [requireUser] as const,
  summary: 'Reiniciar el veto', description: 'El organizador del torneo o un admin.',
  request: { params: MatchParam },
  responses: { ...done, ...errorResponses(400, 401, 403) },
});

const gameReview = createRoute({
  method: 'post', path: '/api/v1/matches/{id}/games/{gameId}/review', tags: ['Torneos'], security: bearer, middleware: [requireUser] as const,
  summary: 'Aprobar o rechazar un mix vinculado',
  description:
    'Admin o moderador, para un mix que vinculó un organizador. Aprobado: sus stats se ven y la serie puede sumar al ranking. ' +
    'Rechazado: se desvincula y el mapa queda con el mismo marcador como resultado a mano (la llave no cambia). Al organizador le ' +
    'llega el aviso `game_reviewed`. `409` si ya estaba aprobado.',
  request: { params: MatchGameParam, body: { required: true, ...json(GameReviewBody) } },
  responses: { ...done, ...errorResponses(400, 401, 403, 404, 409) },
});

const adminDelete = createRoute({
  method: 'delete', path: '/api/v1/admin/matches/{id}', tags: ['Admin'], security: bearer, middleware: [requireUser, requireAdmin] as const,
  summary: 'Borrar una partida', description: 'Para partidas huérfanas (de torneos borrados) o cargadas por error. Un mix con stats no se borra.',
  request: { params: MatchParam },
  responses: { ...done, ...errorResponses(400, 401, 403, 404) },
});

type DetailRow = {
  maps: unknown; server_id: string | null; cancel_reason: string | null; external_id: string | null;
  advantage_side: number | null; demo_size: number | null;
};

/** Las filas del listado: el resumen, el MVP de los mixes (E17, sale de mix_list) y si está entre las favoritas (replanteo 140). */
async function listItems(sb: Db, rows: MatchRow[], signedIn: boolean) {
  const mixIds = rows.filter((r) => r.kind === 'mix').map((r) => r.id);
  const mvps = new Map<string, z.infer<typeof MixMvp>>();
  const [found, favorites] = await Promise.all([
    mixIds.length
      ? sb.from('mix_list').select('match_id, mvp_player_id, mvp_alias, mvp_game_nick, mvp_elo, mvp_rating').in('match_id', mixIds).then(mustHave)
      : [],
    signedIn && rows.length
      ? // La RLS deja ver solo las propias.
        sb.from('match_favorites' as 'match_player_stats').select('match_id').in('match_id', rows.map((r) => r.id)).then(mustHave)
      : [],
  ]);
  for (const m of found) {
    if (!m.match_id || (m.mvp_player_id === null && m.mvp_game_nick === null)) continue;
    mvps.set(m.match_id, {
      player_id: m.mvp_player_id,
      alias: m.mvp_alias,
      game_nick: m.mvp_game_nick,
      elo: m.mvp_elo,
      level: levelOf(m.mvp_elo),
      rating: m.mvp_rating === null ? null : Number(m.mvp_rating),
    });
  }
  const mine = new Set(favorites.map((f) => f.match_id));
  return rows.map((r) => ({ ...toSummary(r), mvp: mvps.get(r.id) ?? null, favorite: mine.has(r.id) }));
}

export const matches = createRouter()
  .openapi(list, async (c) => {
    const p = c.req.valid('query');
    const sb = c.var.sb;
    let me: string | null = null;
    if (p.mine) {
      const user = currentUser(c);
      if (!user) throw new AppError(401, 'UNAUTHORIZED', 'Para ver tus partidas tienes que iniciar sesión.');
      me = must(await sb.from('players').select('id').eq('user_id', user.id).maybeSingle())?.id ?? null;
      if (!me) return c.json({ ...envelope([], 0, p), counts: { all: 0, mix: 0, pcw: 0, official: 0 } }, 200);
    }
    // (replanteo 141) Lo que no sale filtrando match_list lo busca match_search. Los filtros avanzados son para VIP.
    const vipSort = p.sort === 'round_diff' || p.sort === 'mvp_rating';
    const vipFilter = vipSort || !!p.with || !!p.against || p.max_diff !== undefined || p.demo !== undefined;
    if ((p.with || p.against) && !p.player) throw new AppError(400, 'VALIDATION_ERROR', 'Elige primero el jugador.');
    if (vipFilter) await requireVip(c, 'Los filtros avanzados son para los VIP.');
    if (p.favorites && !currentUser(c)) throw new AppError(401, 'UNAUTHORIZED', 'Para ver tus favoritas tienes que iniciar sesión.');
    const refs = async (ref: string | undefined) => (ref ? resolvePlayer(sb, ref) : null);
    const [player, mate, rival] = await Promise.all([refs(p.player), refs(p.with), refs(p.against)]);
    if (vipFilter || p.favorites) {
      const term = searchTerm(p.q);
      const filters = {
        ...(p.kind ? { kind: p.kind } : {}), ...(p.status ? { status: p.status } : {}), ...(p.review ? { review: p.review } : {}),
        ...(p.event ? { event: p.event } : {}), ...(p.team ? { team: p.team } : {}), ...(p.server ? { server: p.server } : {}),
        ...(player ? { player } : {}), ...(me ? { me } : {}), ...(mate ? { with: mate } : {}), ...(rival ? { against: rival } : {}),
        ...(p.map ? { map: searchTerm(p.map) ?? '' } : {}), ...(p.from ? { from: p.from } : {}), ...(p.to ? { to: p.to } : {}),
        ...(p.max_diff !== undefined ? { max_diff: p.max_diff } : {}), ...(p.demo !== undefined ? { demo: p.demo } : {}),
        ...(p.favorites ? { favorites: true } : {}), ...(term ? { q: term } : {}), ...(p.game ? { game: p.game } : {}),
      };
      const found = mustHave(
        await sb.rpc('match_search' as never, { p: filters, p_sort: p.sort, p_order: p.order, p_limit: p.per, p_offset: (p.page - 1) * p.per } as never),
      ) as unknown as { ids: string[]; total: number; counts: { all: number; mix: number; pcw: number; official: number } };
      const rows = found.ids.length
        ? (mustHave(await sb.from('match_list').select(MATCH_LIST).in('id', found.ids)) as unknown as MatchRow[])
        : [];
      const at = new Map(found.ids.map((id, i) => [id, i]));
      rows.sort((x, y) => at.get(x.id)! - at.get(y.id)!);
      return c.json({ ...envelope(await listItems(sb, rows, !!currentUser(c)), found.total, p), counts: found.counts }, 200);
    }
    // Los mismos filtros para la página y para los contadores por tipo (E16), que no filtran por `kind`.
    const filtered = <Q extends Filters<Q>>(q: Q): Q => {
      let r = q.eq('bye', false);
      if (p.game) r = r.eq('game', p.game);
      if (p.status) r = r.in('status', p.status);
      if (p.review) r = r.eq('review', p.review);
      if (p.event) r = r.eq('event_id', p.event);
      if (p.team) r = r.or(`team1_id.eq.${p.team},team2_id.eq.${p.team}`);
      if (player) r = r.contains('player_ids', [player]);
      if (me) r = r.contains('player_ids', [me]);
      if (p.server) r = r.eq('server_id', p.server);
      if (p.map) r = r.ilike('map', `%${searchTerm(p.map) ?? ''}%`);
      if (p.from) r = r.gte('at', p.from);
      if (p.to) r = r.lte('at', p.to);
      const term = searchTerm(p.q);
      // (E18) también por el nick de los que jugaron.
      if (term) r = r.or(`search.ilike.%${term}%,player_search.ilike.%${term}%`);
      return r;
    };
    let q = filtered(sb.from('match_list').select(MATCH_LIST, { count: 'exact' }));
    if (p.kind) q = q.eq('kind', p.kind);
    const countOf = async (kind?: 'mix' | 'pcw' | 'official') => {
      let cq = filtered(sb.from('match_list').select('id', { count: 'exact', head: true }));
      if (kind) cq = cq.eq('kind', kind);
      const r = await cq;
      if (r.error) throw fromPostgrest(r.error);
      return r.count ?? 0;
    };
    // El total de la página ya es uno de los contadores: ese no se vuelve a pedir.
    const [{ rows, total }, all, mix, pcw, official] = await Promise.all([
      runList<MatchRow, typeof q>(q, p, {}),
      p.kind ? countOf() : null,
      p.kind === 'mix' ? null : countOf('mix'),
      p.kind === 'pcw' ? null : countOf('pcw'),
      p.kind === 'official' ? null : countOf('official'),
    ]);
    const counts = { all: all ?? total, mix: mix ?? total, pcw: pcw ?? total, official: official ?? total };
    return c.json({ ...envelope(await listItems(sb, rows, !!currentUser(c)), total, p), counts }, 200);
  })
  .openapi(detail, async (c) => {
    const { id } = c.req.valid('param');
    const { sb, config } = c.var;
    const [base, extra] = await Promise.all([
      sb.from('match_list').select(MATCH_LIST).eq('id', id).maybeSingle().then(must),
      sb.from('matches').select(DETAIL).eq('id', id).maybeSingle().then(must),
    ]);
    if (!base || !extra) throw notFound('esa partida');
    const m = { ...(base as unknown as MatchRow), ...(extra as unknown as DetailRow) };
    const user = currentUser(c);
    const series = m.kind !== 'mix';
    // (replanteo 80) Quien gestiona el torneo ve también los mixes vinculados que esperan aprobación.
    const canManage = user ? !!(m.event_id ? must(await sb.rpc('can_manage_event', { p_event: m.event_id })) : await isAdmin(c)) : false;

    const [ev, games, stats, vetos, pool, server, caps, liveGame] = await Promise.all([
      m.event_id ? sb.from('events').select('config').eq('id', m.event_id).maybeSingle().then(must) : Promise.resolve(null),
      series
        ? sb
            .from('matches')
            .select('id, status, map, score1, score2, played_at, kind, external_id, demo_status, demo_size, parent_side1, parent_approved')
            .eq('parent_match_id', id)
            .order('played_at')
            .then(mustHave)
            .then((gs) => gs.filter((g) => canManage || (g as { parent_approved?: boolean | null }).parent_approved !== false))
        : Promise.resolve([]),
      series
        ? Promise.resolve([])
        : sb.from('match_player_stats').select('player_id, steam_id, nick, team, kills, deaths, assists, headshots, damage, rounds, rating, elo_delta, k2, k3, k4, k5, first_kills, first_deaths, plants, defuses').eq('match_id', id).then(mustHave),
      series ? sb.from('match_vetos').select('seq, team_id, map, action, version').eq('match_id', id).then(mustHave) : Promise.resolve([]),
      // Pool del veto de la partida: el del torneo, el de la PCW o el pool por defecto (replanteo 30).
      series ? sb.rpc('match_map_pool', { p_match: id }).select('name, versions').then(mustHave) : Promise.resolve([]),
      m.server_id ? sb.from('game_servers_public').select('id, name').eq('id', m.server_id).maybeSingle().then(must) : Promise.resolve(null),
      series && (m.team1_id || m.team2_id)
        ? sb.from('teams').select('id, captain_id, guests, parent_team_id').in('id', [m.team1_id, m.team2_id].filter((x): x is string => !!x)).then(mustHave)
        : Promise.resolve([]),
      // Torneo o PCW: el juego vinculado con !match que se está jugando ahora (mixes en vivo, replanteo 16).
      series
        ? sb.from('live_match_list').select(LIVE_LIST).eq('parent_match_id', id).order('updated_at', { ascending: false }).limit(1).maybeSingle().then(must)
        : Promise.resolve(null),
    ]);

    // Planteles: en torneo, los inscritos; en PCW, el roster del bando (con invitados) y todo su equipo oficial (replanteo 199).
    const roster = async (team: string | null, guests: string[]): Promise<z.infer<typeof RosterPlayer>[]> => {
      if (!team) return [];
      // Torneo histórico: los jugadores sin ficha de la inscripción van como invitados (replanteo 113).
      if (m.event_id) {
        const reg = must(await sb.from('tournament_registrations').select('guest_names').eq('event_id', m.event_id).eq('team_id', team).maybeSingle());
        guests = reg?.guest_names ?? [];
      }
      const ids = m.event_id
        ? mustHave(await sb.from('tournament_registration_players').select('player_id').eq('event_id', m.event_id).eq('team_id', team)).map((r) => r.player_id)
        : mustHave(
            await sb.from('team_members').select('player_id')
              .in('team_id', [team, caps.find((x) => x.id === team)?.parent_team_id].filter((x): x is string => !!x)).is('left_at', null),
          ).map((r) => r.player_id);
      const [people, recent] = ids.length
        ? await Promise.all([
            sb.from('players').select('id, nick').in('id', ids).then(mustHave),
            // Rating de las últimas 4 semanas en 5v5, del juego de la serie: el de la serie lo da series_players cuando hay
            // juegos con stats.
            sb.rpc('player_recent_rating', { p_players: ids, p_game: m.game ?? 'v34' }).then(mustHave),
          ])
        : [[], []];
      const ratingOf = new Map(recent.map((r) => [r.player_id, r.rating === null ? null : Number(r.rating)]));
      return [
        ...people
          .map((p) => ({ player_id: p.id, alias: p.nick, guest: false, rating: ratingOf.get(p.id) ?? null }))
          .sort((a, b) => a.alias.localeCompare(b.alias)),
        ...guests.map((g) => ({ player_id: null, alias: g, guest: true, rating: null })),
      ];
    };
    const guestsOf = (t: string | null) => (caps.find((x) => x.id === t)?.guests as string[] | undefined) ?? [];
    const [roster1, roster2] = series ? await Promise.all([roster(m.team1_id, guestsOf(m.team1_id)), roster(m.team2_id, guestsOf(m.team2_id))]) : [[], []];

    // Clutches ganados del mix (replanteo 29); sin datos de clutch, null en cada jugador.
    const [clutchRows, clutchInfo] = series
      ? [[], null]
      : await Promise.all([
          sb.from('match_clutches').select('steam_id, vs, won').eq('match_id', id).then(mustHave),
          sb.from('match_clutch_data').select('clutch_data').eq('match_id', id).maybeSingle().then(must),
        ]);
    const clutchData = !series && !!clutchInfo?.clutch_data;

    // Torneo o PCW: stats de la serie, sumadas sobre los juegos terminados y en los lados de la serie (E21).
    // Cada juego también por separado, con su Δ ELO y sus clutches (página de la serie, 2026-11-01).
    const finished = games.filter((g) => g.status === 'finished');
    const finishedIds = finished.map((g) => g.id);
    const flipped = new Map(finished.map((g) => [g.id, g.parent_side1 === 2]));
    const [gameRows, gameClutches, gameClutchInfo] = finished.length
      ? await Promise.all([
          sb
            .from('match_player_stats')
            .select('match_id, player_id, steam_id, nick, team, kills, deaths, assists, headshots, damage, rounds, rating, elo_delta, k2, k3, k4, k5, first_kills, first_deaths, plants, defuses')
            .in('match_id', finishedIds)
            .then(mustHave),
          sb.from('match_clutches').select('match_id, steam_id, vs, won').in('match_id', finishedIds).then(mustHave),
          sb.from('match_clutch_data').select('match_id, clutch_data').in('match_id', finishedIds).then(mustHave),
        ])
      : [[], [], []];
    const withClutches = new Set(gameClutchInfo.filter((x) => x.clutch_data).map((x) => x.match_id));
    const seriesStats = finished.length ? sumSeries(gameRows, flipped) : [];

    // Stats del mix (o de la serie) con el alias y el ELO actual de cada jugador (con ficha, el de su SteamID principal).
    const linked = [...stats, ...seriesStats].map((s) => s.player_id).filter((x): x is string => !!x);
    const fichas = linked.length ? mustHave(await sb.from('players').select('id, nick, steam_id, photo_url, user_id').in('id', linked)) : [];
    // La misma foto del perfil: la de la ficha o la de la cuenta, que la RLS oculta si el perfil es privado.
    const users = fichas.filter((p) => !p.photo_url && p.user_id).map((p) => p.user_id!);
    const avatars = new Map(
      users.length ? mustHave(await sb.from('profile_details').select('user_id, avatar_url').in('user_id', users)).map((d) => [d.user_id, d.avatar_url]) : [],
    );
    const photos = new Map(fichas.map((p) => [p.id, p.photo_url ?? avatars.get(p.user_id ?? '') ?? null]));
    const aliases = new Map(fichas.map((p) => [p.id, p.nick]));
    const primary = new Map(fichas.map((p) => [p.id, p.steam_id]));
    const steamOf = (s: { player_id: string | null; steam_id: string }) => 
      // (replanteo 190) En CS:GO el ELO va con la cuenta de Steam con la que jugó, no con el SteamID de v34 de la ficha.
      s.player_id && m.game !== 'csgo' ? primary.get(s.player_id) : s.steam_id;
    const elos = await eloBySteam(sb, [...stats, ...seriesStats].map(steamOf), m.game);
    const lineOf = (s: StatRow, clutches: z.infer<typeof PlayerLine>['clutches']): z.infer<typeof PlayerLine> => ({
      player_id: s.player_id, alias: s.player_id ? (aliases.get(s.player_id) ?? null) : null,
      photo_url: s.player_id ? (photos.get(s.player_id) ?? null) : null, game_nick: s.nick, side: s.team,
      // Sin ficha: el SteamID64 enlaza a su perfil sin reclamar (bots y NOSTEAM no tienen).
      steam_id: m.game !== 'csgo' && !s.player_id && STEAM64.test(s.steam_id) ? s.steam_id : null,
      kills: s.kills, deaths: s.deaths, assists: s.assists, headshots: s.headshots, damage: s.damage, rounds: s.rounds,
      rating: s.rating, elo_delta: s.elo_delta,
      ...eloLevel(elos, steamOf(s)),
      k2: s.k2, k3: s.k3, k4: s.k4, k5: s.k5, first_kills: s.first_kills, first_deaths: s.first_deaths, plants: s.plants, defuses: s.defuses,
      clutches,
    });
    const bySideAndRating = (a: z.infer<typeof PlayerLine>, b: z.infer<typeof PlayerLine>) => (a.side ?? 0) - (b.side ?? 0) || (b.rating ?? 0) - (a.rating ?? 0);
    const players = stats
      .map((s) => lineOf(s, clutchData ? clutchesOf(clutchRows.filter((r) => r.steam_id === s.steam_id)) : null))
      .sort(bySideAndRating);
    // Juego por juego, en los lados de la serie. La clave del jugador es la misma de sumSeries.
    const keyOf = (s: { player_id: string | null; steam_id: string; team: number }) => `${s.player_id ?? s.steam_id}:${s.team}`;
    const gamePlayers = new Map(
      finished.map((g) => {
        const rows = gameRows.filter((r) => r.match_id === g.id);
        // Una ficha puede haber jugado con más de un SteamID: sus clutches se buscan por todos.
        const steamsOf = (s: StatRow) => new Set(rows.filter((r) => (r.player_id ?? r.steam_id) === (s.player_id ?? s.steam_id)).map((r) => r.steam_id));
        const lines = sumSeries(rows, flipped).map((s) => {
          const steams = steamsOf(s);
          return { key: keyOf(s), line: lineOf(s, withClutches.has(g.id) ? clutchesOf(gameClutches.filter((c) => c.match_id === g.id && c.steam_id && steams.has(c.steam_id))) : null) };
        });
        return [g.id, lines] as const;
      }),
    );
    // Clutches de la serie: la suma de los juegos con datos de clutch (null si ninguno tiene).
    const seriesClutches = (key: string) => {
      const found = [...gamePlayers.values()].flat().filter((x) => x.key === key && x.line.clutches).map((x) => x.line.clutches!);
      if (!found.length) return null;
      const out = { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 };
      for (const c of found) for (const k of Object.keys(out) as (keyof typeof out)[]) out[k] += c[k] ?? 0;
      return out;
    };
    const series_players = seriesStats.map((s) => lineOf(s, withClutches.size ? seriesClutches(keyOf(s)) : null)).sort(bySideAndRating);
    const mvp = players.filter((p) => (p.rounds ?? 0) > 0).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))[0] ?? null;

    // Lo que puede hacer quien consulta.
    let viewer = null;
    let link_code: string | null = null;
    const veto = series
      ? vetoState(pool, vetos, m.best_of, m.team1_id, m.team2_id, ((ev?.config as Record<string, unknown> | undefined)?.decider_versions as Record<string, string>) ?? {})
      : null;
    if (user) {
      const [code, canChat, participant, report] = await Promise.all([
        series ? sb.rpc('match_link_code', { p_match: id }).then(must) : Promise.resolve(null),
        sb.rpc('match_chat_can_write', { p_match: id }).then(must),
        sb.rpc('is_match_participant', { p_match: id }).then(must),
        sb.rpc('match_report_state' as never, { p_match: id } as never).then(must),
      ]);
      link_code = (code as string | null) ?? null;
      const turnTeam = veto?.next?.team_id ?? null;
      viewer = {
        can_veto: !!turnTeam && m.status === 'upcoming' && caps.some((t) => t.id === turnTeam && t.captain_id === user.id),
        can_chat: !!canChat,
        can_manage: !!canManage,
        is_participant: !!participant,
        report: (report as { until: string; targets: string[]; done: string[] } | null) ?? null,
      };
    }

    // (replanteo 177) La dirección, solo para quien juega la partida, el moderador y el admin. game_servers_public no se
    // la da a un jugador: se lee con el cliente de servicio.
    const address =
      server?.id && user && must(await sb.rpc('can_see_match_server', { p_match: id }))
        ? ((must(await (serviceClient(config) ?? sb).from('game_servers_public').select('connect_address').eq('id', server.id).maybeSingle()) as { connect_address: string | null } | null)?.connect_address ?? null)
        : null;
    const shown = new Set(games.map((g) => g.id));
    const approvedOf = new Map(games.map((g) => [g.id, (g as { parent_approved?: boolean | null }).parent_approved ?? true]));
    const [summaryWithHistoric] = await markHistoricSides(sb, [toSummary(m)]);
    const body = {
      ...summaryWithHistoric,
      stage: m.stage,
      phase: m.phase,
      grp: m.grp,
      round: m.round,
      advantage_side: m.advantage_side,
      cancel_reason: m.cancel_reason,
      server: m.server_id ? { id: server?.id ?? null, name: server?.name ?? null, address } : null,
      demo_url: demoUrl(config, m),
      demo_size: m.demo_size ?? null,
      clutch_data: clutchData,
      link_code,
      roster1,
      roster2,
      maps_detail: Array.isArray(m.maps)
        ? (m.maps as { map?: string; r1?: number; r2?: number; game_id?: string; played_at?: string }[]).map((x) => {
            const game = x.game_id && shown.has(x.game_id) ? x.game_id : null;
            return {
              map: x.map ?? null, r1: x.r1 ?? null, r2: x.r2 ?? null, game_id: game,
              approved: x.game_id ? (game ? (approvedOf.get(game) ?? true) : false) : null,
              played_at: x.played_at ?? null,
            };
          })
        : [],
      games: games.map((g) => {
        // Las rondas del mix van en el orden de los bandos de la partida (parent_side1 dice cuál bando del mix es el equipo 1).
        const flip = g.parent_side1 === 2;
        return {
          id: g.id, map: g.map, score1: flip ? g.score2 : g.score1, score2: flip ? g.score1 : g.score2, played_at: g.played_at,
          demo_url: demoUrl(config, g), demo_size: g.demo_size ?? null, demo_status: g.demo_status,
          players: (gamePlayers.get(g.id) ?? []).map((x) => x.line).sort(bySideAndRating),
        };
      }),
      players,
      series_players,
      mvp,
      veto,
      review_detail: mixReview(m),
      live: liveGame ? toLiveGame(liveGame as unknown as LiveRow) : null,
      viewer,
    };
    if (await notModified(c, body)) return c.body(null, 304);
    return c.json(body, 200);
  })
  .openapi(chat, async (c) => {
    const { id } = c.req.valid('param');
    const { after, before, limit } = c.req.valid('query');
    if (after !== undefined && before !== undefined) throw new AppError(400, 'VALIDATION_ERROR', 'Manda `after` o `before`, no los dos.');
    let q = c.var.sb.from('match_chat_public').select('id, user_id, alias, message, created_at, side' as 'id, user_id, alias, message, created_at').eq('match_id', id);
    if (after !== undefined) q = q.gt('id', after);
    if (before !== undefined) q = q.lt('id', before);
    // Con `after` se leen los más viejos primero; si no, los más nuevos y se dan vuelta.
    const rows = mustHave(await q.order('id', { ascending: after !== undefined }).limit(limit + 1));
    const has_more = rows.length > limit;
    const page = rows.slice(0, limit);
    if (after === undefined) page.reverse();
    return c.json(
      {
        items: page.map((r) => ({ id: r.id!, user_id: r.user_id, alias: r.alias ?? 'Usuario', message: r.message ?? '', created_at: r.created_at!, side: (r as { side?: number | null }).side ?? null })),
        has_more,
        limit,
      },
      200,
    );
  })
  .openapi(sendChat, async (c) => {
    const { id } = c.req.valid('param');
    const { sb, user } = c.var;
    const { message, team_only } = c.req.valid('json');
    const side = team_only ? must(await sb.rpc('mm_my_team' as never, { p_match: id } as never)) : null;
    const r = await sb.from('match_chat').insert({ match_id: id, user_id: user.id, message, side } as never).select('id').single();
    if (r.error?.code === '42501') throw new AppError(403, 'FORBIDDEN', 'En esta partida escriben solo los dos equipos, el organizador y los admins.');
    const row = mustHave(r);
    const msg = mustHave(await sb.from('match_chat_public').select('id, user_id, alias, message, created_at').eq('id', row.id).single());
    return c.json({ id: msg.id!, user_id: msg.user_id, alias: msg.alias ?? 'Usuario', message: msg.message ?? '', created_at: msg.created_at! }, 201);
  })
  .openapi(report, async (c) => {
    const b = c.req.valid('json');
    must(await c.var.sb.rpc('mm_report_match' as never, { p_match: c.req.valid('param').id, p_player: b.player_id, p_reason: b.reason, p_note: b.note ?? null } as never));
    return c.body(null, 204);
  })
  .openapi(deleteChat, async (c) => {
    const gone = mustHave(await c.var.sb.from('match_chat').delete().eq('id', c.req.valid('param').id).select('id'));
    if (!gone.length) throw notFound('ese mensaje (o no es tuyo)');
    return c.body(null, 204);
  })
  .openapi(veto, async (c) => {
    const { map, version } = c.req.valid('json');
    must(await c.var.sb.rpc('veto_act', { p_match: c.req.valid('param').id, p_map: map, p_version: version }));
    return c.body(null, 204);
  })
  .openapi(schedule, async (c) => {
    const { id } = c.req.valid('param');
    const body = c.req.valid('json');
    const cur = must(await c.var.sb.from('matches').select('starts_at, server_id').eq('id', id).maybeSingle());
    if (!cur) throw notFound('esa partida');
    must(
      await c.var.sb.rpc('match_schedule', {
        p_match: id,
        p_starts_at: (body.starts_at !== undefined ? body.starts_at : cur.starts_at) as string,
        p_server: (body.server_id !== undefined ? body.server_id : cur.server_id) as string,
      }),
    );
    return c.body(null, 204);
  })
  .openapi(result, async (c) => {
    const { maps, walkover, clear, played_at } = c.req.valid('json');
    const id = c.req.valid('param').id;
    must(
      await c.var.sb.rpc('event_set_result', {
        p_match: id,
        p_maps: (maps ?? null) as never,
        p_walkover_winner: walkover,
        p_clear: clear ?? false,
      }),
    );
    if (played_at && !clear) must(await c.var.sb.rpc('match_set_played_at', { p_match: id, p_at: played_at }));
    return c.body(null, 204);
  })
  .openapi(candidates, async (c) => {
    const p = c.req.valid('query');
    const rows = mustHave(
      await c.var.sb.rpc('match_game_candidates', {
        p_match: c.req.valid('param').id,
        p_from: p.from ?? null, p_to: p.to ?? null, p_map: p.map ?? null, p_server: p.server ?? null,
        p_limit: p.per, p_offset: (p.page - 1) * p.per,
      } as never),
    ) as unknown as (z.infer<typeof GameCandidate> & { total: number })[];
    const total = rows[0]?.total ?? 0;
    return c.json(envelope(rows.map(({ total: _t, ...r }) => r), Number(total), p), 200);
  })
  .openapi(seriesMaps, async (c) => {
    must(await c.var.sb.rpc('match_set_maps', { p_match: c.req.valid('param').id, p_maps: c.req.valid('json').maps as never }));
    return c.body(null, 204);
  })
  .openapi(gameReview, async (c) => {
    must(await c.var.sb.rpc('match_review_game', { p_game: c.req.valid('param').gameId, p_approve: c.req.valid('json').approve }));
    return c.body(null, 204);
  })
  .openapi(resetVeto, async (c) => {
    must(await c.var.sb.rpc('veto_reset', { p_match: c.req.valid('param').id }));
    return c.body(null, 204);
  })
  .openapi(adminDelete, async (c) => {
    const { id } = c.req.valid('param');
    const { count } = await c.var.sb.from('match_player_stats').select('id', { count: 'exact', head: true }).eq('match_id', id);
    if (count) throw new AppError(400, 'BUSINESS_RULE', 'Esa partida tiene stats de jugadores: no se borra (se puede cancelar).');
    const gone = mustHave(await c.var.sb.from('matches').delete().eq('id', id).select('id'));
    if (!gone.length) throw notFound('esa partida');
    return c.body(null, 204);
  });
