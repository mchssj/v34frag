import { createRoute, type z } from '@hono/zod-openapi';
import type { Context } from 'hono';
import { isAdmin, optionalUser, requireAdmin, requireUser } from '../lib/auth';
import { AppError } from '../lib/errors';
import { levelBounds, levelOf, must, mustHave, notFound, searchTerm } from '../lib/db';
import { envelope, runList } from '../lib/list';
import { createRouter } from '../lib/router';
import type { AppEnv } from '../lib/types';
import { bearer, errorResponses, json } from '../schemas/common';
import { IdParam, type TeamRef } from '../schemas/players';
import { designOf, loadDefinitionsByKey, tierDefinition } from '../services/medals';
import { applyPlayerFilters, FOUND, type FoundRow, toFound, wantsPlayerFilters } from '../services/playerFilters';
import { resolvePlayer } from '../services/players';
import { featuredItems } from './clips';
import {
  PlayerSeasonList,
  PlayerSeasonQuery,
  PreviewQuery,
  RecapParam,
  Season,
  SeasonCloseBody,
  SeasonClosed,
  SeasonConfig,
  SeasonConfigRead,
  SeasonCreate,
  SeasonGameQuery,
  SeasonIdParam,
  SeasonList,
  SeasonNumberParam,
  SeasonPatch,
  SeasonPreview,
  SeasonQuery,
  SeasonRecap,
  SeasonSummary,
  StandingList,
  StandingQuery,
  type SeasonTier,
} from '../schemas/seasons';

// Temporadas (plan docs/bitacora/2026-10-20-temporadas, replanteo 24). El cierre por fecha no tiene endpoint: lo hace
// el cron del VPS con la clave de servicio (scripts/season-tick.mts).

type C = Context<AppEnv>;
type Tier = z.infer<typeof SeasonTier>;
const SEASON = 'id, number, name, status, starts_at, ends_at, closed_at, top_n, min_matches, reset_pct, reset_floor, reset_all, tiers, champion_id, champion_nick, medals';
const STANDING = 'player_id, nick, photo_url, rank, eligible, elo, peak_elo, matches, wins, losses, elo_after, tier, icon, teams, rating, kd';
const CONFIG = 'duration_days, top_n, min_matches, reset_pct, reset_floor, reset_all, tiers, updated_at';

type SeasonRow = {
  id: string | null; number: number | null; name: string | null; status: string | null; starts_at: string | null;
  ends_at: string | null; closed_at: string | null; top_n: number | null; min_matches: number | null; reset_pct: number | null;
  reset_floor: number | null; reset_all: boolean | null; tiers: unknown; champion_id: string | null; champion_nick: string | null; medals: number | null;
};
/** Tramos como los guarda la base: el último puede venir sin `to`. */
const toTiers = (t: unknown): Tier[] => ((t ?? []) as Tier[]).map((x) => ({ ...x, to: x.to ?? null }));

const toSeason = (r: SeasonRow): z.infer<typeof Season> => ({
  id: r.id!,
  number: r.number!,
  name: r.name!,
  status: r.status as 'active' | 'closed',
  starts_at: r.starts_at!,
  ends_at: r.ends_at!,
  closed_at: r.closed_at,
  top_n: r.top_n!,
  min_matches: r.min_matches!,
  reset_pct: r.reset_pct!,
  reset_floor: r.reset_floor!,
  reset_all: !!r.reset_all,
  tiers: toTiers(r.tiers),
  champion: r.champion_id ? { id: r.champion_id, alias: r.champion_nick ?? '' } : null,
  medals: r.medals ?? 0,
});

type StandingRow = {
  player_id: string | null; nick: string | null; photo_url: string | null; rank: number | null; eligible: boolean | null;
  elo: number | null; peak_elo: number | null; matches: number | null; wins: number | null; losses: number | null;
  elo_after: number | null; tier: string | null; icon: string | null;
};
type Design = ReturnType<typeof designOf> | null;
const medal = (tier: string | null, _icon: string | null, design: Design = null) => (tier ? { name: tier, design } : null);

/** El dibujo de la medalla de cada puesto según los tramos de su temporada (replanteo 79). */
async function designs(c: C, items: { tiers: Tier[]; top_n: number; number: number; rank: number | null; tier: string | null }[]) {
  const ids = items.map((x) => (x.tier ? tierDefinition(x.tiers, x.rank, x.top_n) : null));
  const defs = await loadDefinitionsByKey(c.var.sb, ids);
  return items.map((x, i) => {
    const d = ids[i] ? defs.get(ids[i]!) : undefined;
    return d ? designOf(d, x.rank, x.number) : null;
  });
}

const stats = (r: Omit<StandingRow, 'player_id' | 'nick' | 'photo_url'>, design: Design = null) => ({
  rank: r.rank,
  eligible: !!r.eligible,
  elo: r.elo ?? 0,
  level: levelOf(r.elo),
  peak_elo: r.peak_elo ?? r.elo ?? 0,
  matches: r.matches ?? 0,
  wins: r.wins ?? 0,
  losses: r.losses ?? 0,
  elo_after: r.elo_after ?? r.elo ?? 0,
  medal: medal(r.tier, r.icon, design),
});

async function readSeason(c: C, id: string) {
  const row = must(await c.var.sb.from('season_list').select(SEASON).eq('id', id).maybeSingle());
  if (!row) throw notFound('esa temporada');
  return toSeason(row);
}

async function readConfig(c: C) {
  const row = must(await c.var.sb.from('season_config').select(CONFIG).eq('id', 1).maybeSingle());
  if (!row) throw notFound('la configuración de las temporadas');
  return { ...row, tiers: toTiers(row.tiers) };
}

// ---------- rutas públicas ----------

const list = createRoute({
  method: 'get', path: '/api/v1/seasons', tags: ['Temporadas'], middleware: [optionalUser] as const,
  summary: 'Temporadas',
  description: 'Todas las temporadas, la activa y las cerradas, con su campeón y la cantidad de medallas. Sin sesión.',
  request: { query: SeasonQuery },
  responses: { 200: { description: 'Temporadas', ...json(SeasonList) }, ...errorResponses(400, 401) },
});
const current = createRoute({
  method: 'get', path: '/api/v1/seasons/current', tags: ['Temporadas'], middleware: [optionalUser] as const,
  summary: 'Temporada activa',
  description: 'Fechas (para la cuenta regresiva), top N, mínimo de mixes, reinicio y tramos de medallas. 404 si no hay ninguna activa.',
  request: { query: SeasonGameQuery },
  responses: { 200: { description: 'Temporada', ...json(Season) }, ...errorResponses(401, 404) },
});
const standings = createRoute({
  method: 'get', path: '/api/v1/seasons/{id}/standings', tags: ['Temporadas'], middleware: [optionalUser] as const,
  summary: 'Ranking de una temporada',
  description:
    'En vivo si está activa; la foto del cierre si está cerrada (no cambia aunque después se recalcule el ELO). ' +
    'Por defecto, por puesto: primero los que llegan al mínimo de mixes y después el resto por ELO. ' +
    'Los filtros marcados VIP piden sesión (401) y VIP (403 `VIP_REQUIRED`).',
  request: { params: SeasonIdParam, query: StandingQuery },
  responses: { 200: { description: 'Ranking', ...json(StandingList) }, ...errorResponses(400, 401, 403, 404) },
});
const playerSeasons = createRoute({
  method: 'get', path: '/api/v1/players/{id}/seasons', tags: ['Jugadores'], middleware: [optionalUser] as const,
  summary: 'Temporadas de un jugador',
  description: 'Su puesto, ELO, pico, mixes y medalla en cada temporada cerrada. La activa está en `/seasons/{id}/standings`.',
  request: { params: IdParam, query: PlayerSeasonQuery },
  responses: { 200: { description: 'Temporadas', ...json(PlayerSeasonList) }, ...errorResponses(400, 401) },
});

// ---------- admin ----------

const getConfig = createRoute({
  method: 'get', path: '/api/v1/admin/seasons/config', tags: ['Admin'], security: bearer, middleware: [requireUser, requireAdmin] as const,
  summary: 'Configuración de las temporadas',
  description: 'Valores por defecto con los que se abre la próxima temporada.',
  responses: { 200: { description: 'Configuración', ...json(SeasonConfigRead) }, ...errorResponses(401, 403) },
});
const putConfig = createRoute({
  method: 'put', path: '/api/v1/admin/seasons/config', tags: ['Admin'], security: bearer, middleware: [requireUser, requireAdmin] as const,
  summary: 'Cambiar la configuración de las temporadas',
  description: 'Vale para la próxima temporada que se abra. La activa se cambia con `PATCH /admin/seasons/{id}`.',
  request: { body: { required: true, ...json(SeasonConfig) } },
  responses: { 200: { description: 'Guardada', ...json(SeasonConfigRead) }, ...errorResponses(400, 401, 403) },
});
const create = createRoute({
  method: 'post', path: '/api/v1/admin/seasons', tags: ['Admin'], security: bearer, middleware: [requireUser, requireAdmin] as const,
  summary: 'Abrir una temporada',
  description:
    'Abre la primera temporada (o la siguiente, si no hay ninguna activa) con los valores de la configuración. ' +
    'Después, cada cierre abre la siguiente solo. 409 si ya hay una activa.',
  request: { body: { required: true, ...json(SeasonCreate) } },
  responses: { 201: { description: 'Temporada', ...json(Season) }, ...errorResponses(400, 401, 403, 409) },
});
const patch = createRoute({
  method: 'patch', path: '/api/v1/admin/seasons/{id}', tags: ['Admin'], security: bearer, middleware: [requireUser, requireAdmin] as const,
  summary: 'Cambiar la temporada activa',
  description: 'Nombre, fecha de fin y parámetros del cierre. Lo que no llega no cambia. Una temporada cerrada no se cambia.',
  request: { params: SeasonIdParam, body: { required: true, ...json(SeasonPatch) } },
  responses: { 200: { description: 'Temporada', ...json(Season) }, ...errorResponses(400, 401, 403, 404) },
});
const close = createRoute({
  method: 'post', path: '/api/v1/admin/seasons/{id}/close', tags: ['Admin'], security: bearer, middleware: [requireUser, requireAdmin] as const,
  summary: 'Terminar la temporada',
  description:
    'Cierra la temporada ya: foto del ranking, medallas al top N, reinicio (del nivel 10, o de todos con `reset_all`) y apertura de la siguiente. ' +
    'Pide `confirm: "estoy seguro"` (doble confirmación en el frontend). No se deshace.',
  request: { params: SeasonIdParam, body: { required: true, ...json(SeasonCloseBody) } },
  responses: { 200: { description: 'Cerrada', ...json(SeasonClosed) }, ...errorResponses(400, 401, 403, 404) },
});
const preview = createRoute({
  method: 'get', path: '/api/v1/admin/seasons/preview', tags: ['Admin'], security: bearer, middleware: [requireUser, requireAdmin] as const,
  summary: 'Vista previa del cierre',
  description:
    'Cómo quedaría el cierre de la temporada activa si fuera ahora, con los valores de la consulta (los tramos son los de la activa). ' +
    'No cambia nada. Cada página vuelve a calcular el ranking.',
  request: { query: PreviewQuery },
  responses: { 200: { description: 'Vista previa', ...json(SeasonPreview) }, ...errorResponses(400, 401, 403) },
});

// ---------- estadísticas de la temporada (replanteo 129, bitácora 2026-11-19-estadisticas-de-temporada) ----------

const VIS = 'Temporada cerrada: la foto del cierre, para todos. Activa: calculado al momento y solo para admins (a los demás, 404).';
const recap = createRoute({
  method: 'get', path: '/api/v1/players/{id}/seasons/{number}/recap', tags: ['Jugadores'], middleware: [optionalUser] as const,
  summary: 'Recap de la temporada de un jugador',
  description: `Su temporada en cifras, con el promedio de todos y su percentil, curva de ELO, mapas, mejor partida, compañeros y sus 3 mejores clips. ${VIS}`,
  request: { params: RecapParam, query: SeasonGameQuery },
  responses: { 200: { description: 'Recap', ...json(SeasonRecap) }, ...errorResponses(400, 401, 404) },
});
const summary = createRoute({
  method: 'get', path: '/api/v1/seasons/{number}/summary', tags: ['Temporadas'], middleware: [optionalUser] as const,
  summary: 'Estadísticas de la temporada',
  description: `La web y el matchmaking en la temporada: mixes, horarios, mapas, servidores, la cola y las salas, y la comunidad. Sin rankings de jugadores. ${VIS}`,
  request: { params: SeasonNumberParam, query: SeasonGameQuery },
  responses: { 200: { description: 'Resumen', ...json(SeasonSummary) }, ...errorResponses(400, 401, 404) },
});

const unpublished = () => new AppError(404, 'NOT_FOUND', 'Las estadísticas de la temporada se publican cuando termina.');

/** La temporada por número; si está activa, solo sigue un admin. */
async function visibleSeason(c: C, number: number) {
  const s = must(await c.var.sb.from('seasons').select('id, number, status, tiers, top_n').eq('number', number).maybeSingle());
  if (!s) throw notFound('esa temporada');
  const live = s.status !== 'closed';
  if (live && !(await isAdmin(c))) throw unpublished();
  return { ...s, tiers: toTiers(s.tiers), live };
}

type Obj = Record<string, any>;
type Ref = { id: string; alias: string; photo_url: string | null };

/** Nick y foto actuales de cada ficha (las fotos guardan solo el id). La foto es la del perfil: players.photo_url
 * quedó vacía desde el replanteo 71 y player_overview la junta con profile_details.avatar_url. */
async function refs(c: C, ids: (string | null | undefined)[]) {
  const uniq = [...new Set(ids.filter((x): x is string => !!x))];
  const rows = uniq.length ? mustHave(await c.var.sb.from('player_overview').select('id, nick, photo_url').in('id', uniq)) : [];
  const map = new Map(rows.map((r) => [r.id, { id: r.id, alias: r.nick ?? '', photo_url: r.photo_url ?? null } as Ref]));
  return (id: string): Ref => map.get(id) ?? { id, alias: '', photo_url: null };
}

const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));
const person = (ref: (id: string) => Ref, p: Obj) => ({
  ...ref(p.id), level: levelOf(p.elo), elo: p.elo ?? 0, kd: Number(p.kd ?? 0), matches: p.matches ?? 0,
  ...(p.together !== undefined ? { together: p.together, won: p.won } : {}),
});
const numbers = (o: Obj) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v === null ? null : Number(v)]));

export const seasons = createRouter()
  .openapi(list, async (c) => {
    const p = c.req.valid('query');
    // (replanteo 184) El campeón y las medallas de cada juego.
    let q = c.var.sb.from('season_list_by_game').select(SEASON, { count: 'exact' }).eq('game', p.game ?? 'v34');
    if (p.status) q = q.eq('status', p.status);
    const { rows, total } = await runList<SeasonRow, typeof q>(q, p, {});
    return c.json(envelope(rows.map(toSeason), total, p), 200);
  })
  .openapi(current, async (c) => {
    const game = c.req.valid('query').game ?? 'v34';
    const row = must(await c.var.sb.from('season_list_by_game').select(SEASON).eq('status', 'active').eq('game', game).maybeSingle());
    if (!row) throw notFound('una temporada activa');
    c.header('Cache-Control', 'no-store');
    return c.json(toSeason(row), 200);
  })
  .openapi(standings, async (c) => {
    const { id } = c.req.valid('param');
    const p = c.req.valid('query');
    const season = await readSeason(c, id);
    // (replanteo 141) Con un filtro avanzado (VIP), la vista que trae esas columnas; no está en los tipos generados.
    const advanced = await wantsPlayerFilters(c, p);
    let q = c.var.sb
      .from((advanced ? 'season_standings_search' : 'season_standings_list') as 'season_standings_list')
      .select((advanced ? `${STANDING}, ${FOUND}` : STANDING) as '*', { count: 'exact' })
      .eq('season_id', id)
      .eq('game', p.game ?? 'v34');
    if (advanced) q = applyPlayerFilters(q as never, p, 'matches');
    const term = searchTerm(p.q);
    if (term) q = q.ilike('search', `%${term}%`);
    if (p.eligible !== undefined) q = q.eq('eligible', p.eligible);
    const lv = levelBounds(p.level);
    if (lv.gte !== undefined) q = q.gte('elo', lv.gte);
    if (lv.lt !== undefined) q = q.lt('elo', lv.lt);
    if (p.team) q = q.contains('teams', JSON.stringify([{ id: p.team }]));
    type Row = StandingRow & FoundRow & { teams: unknown; rating: number | null; kd: number | null };
    const { rows, total } = await runList<Row, typeof q>(q, p, { rank: ['rank', 'elo:desc'], alias: 'nick' }, 'player_id');
    const ds = await designs(c, rows.map((r) => ({ ...season, rank: r.rank, tier: r.tier })));
    return c.json(
      envelope(
        rows.map(({ player_id, nick, photo_url, teams, rating, kd, hs, last_played_at, ...r }, i) => ({
          player: { id: player_id!, alias: nick ?? '', photo_url },
          ...stats(r, ds[i]),
          teams: Array.isArray(teams) ? (teams as z.infer<typeof TeamRef>[]) : [],
          rating: rating === null ? null : Number(rating),
          kd: kd === null ? null : Number(kd),
          ...toFound({ hs, last_played_at }),
        })),
        total,
        p,
      ),
      200,
    );
  })
  .openapi(playerSeasons, async (c) => {
    const id = await resolvePlayer(c.var.sb, c.req.valid('param').id);
    const p = c.req.valid('query');
    const q = c.var.sb
      .from('player_season_list')
      .select('season_id, number, name, ended_at, players, rank, eligible, elo, peak_elo, matches, wins, losses, elo_after, tier, icon', { count: 'exact' })
      .eq('player_id', id)
      .eq('game', p.game ?? 'v34');
    type Row = Omit<StandingRow, 'player_id' | 'nick' | 'photo_url'> & {
      season_id: string | null; number: number | null; name: string | null; ended_at: string | null; players: number | null;
    };
    const { rows, total } = await runList<Row, typeof q>(q, p, {}, 'season_id');
    const ids = rows.map((r) => r.season_id!).filter(Boolean);
    const frozen = new Map(
      (ids.length ? mustHave(await c.var.sb.from('seasons').select('id, tiers, top_n').in('id', ids)) : []).map((x) => [x.id, x] as const),
    );
    const recaps = new Set(
      (ids.length ? mustHave(await c.var.sb.from('season_recaps').select('season_id').eq('player_id', id).eq('game', p.game ?? 'v34').in('season_id', ids)) : []).map(
        (x) => x.season_id,
      ),
    );
    const ds = await designs(
      c,
      rows.map((r) => {
        const f = frozen.get(r.season_id!);
        return { tiers: toTiers(f?.tiers), top_n: f?.top_n ?? 0, number: r.number ?? 0, rank: r.rank, tier: r.tier };
      }),
    );
    return c.json(
      envelope(
        rows.map(({ season_id, number, name, ended_at, players, ...r }, i) => ({
          season: { id: season_id!, number: number!, name: name ?? '', ended_at, players: players ?? 0 },
          ...stats(r, ds[i]),
          has_recap: recaps.has(season_id!),
        })),
        total,
        p,
      ),
      200,
    );
  })
  .openapi(recap, async (c) => {
    const { id: ref, number } = c.req.valid('param');
    const id = await resolvePlayer(c.var.sb, ref);
    const game = c.req.valid('query').game ?? 'v34';
    const s = await visibleSeason(c, number);
    const d = (s.live
      ? must(await c.var.sb.rpc('season_recap_live', { p_season: s.id, p_player: id, p_game: game }))
      : (must(await c.var.sb.from('season_recaps').select('data').eq('season_id', s.id).eq('player_id', id).eq('game', game).maybeSingle())?.data ?? null)) as Obj | null;
    if (!d) throw notFound('el recap de ese jugador en esa temporada (no jugó ningún mix)');
    const f = d.final as Obj;
    const ref2 = await refs(c, [id, d.mates?.most_played?.id, d.mates?.most_wins?.id]);
    const [clipItems, [design]] = await Promise.all([
      featuredItems(c, (d.clips as string[]) ?? [], false),
      designs(c, [{ tiers: s.tiers, top_n: s.top_n, number: s.number, rank: f.rank, tier: f.tier }]),
    ]);
    const body = {
      live: s.live,
      season: { ...d.season, closed_at: d.season.closed_at ?? null },
      player: person(ref2, { ...d.player, elo: f.elo ?? d.player.elo }),
      mixes: { ...d.mixes, hours: Number(d.mixes.hours), busiest_day: d.mixes.busiest_day?.date ? d.mixes.busiest_day : null },
      record: d.record,
      elo: d.elo,
      numbers: numbers(d.numbers),
      weapon: d.weapon ?? null,
      maps: (d.maps as Obj[]).map((m) => ({ ...m, kd: Number(m.kd) })),
      best_match: d.best_match ? { ...d.best_match, adr: Number(d.best_match.adr), rating: num(d.best_match.rating) } : null,
      mates: d.mates ? { most_played: person(ref2, d.mates.most_played), most_wins: person(ref2, d.mates.most_wins) } : null,
      rivals: d.rivals ?? null,
      clips: clipItems,
      compare: Object.fromEntries(Object.entries(d.compare as Obj).map(([k, v]) => [k, { avg: Number(v.avg ?? 0), pct: Number(v.pct ?? 0) }])),
      prev: d.prev ? { ...numbers(d.prev), name: d.prev.name } : null,
      final: {
        rank: f.rank ?? null, eligible: !!f.eligible, total_ranked: f.total_ranked ?? 0, elo: f.elo, level: levelOf(f.elo),
        medal: medal(f.tier ?? null, null, design ?? null), top_n: f.top_n, min_matches: f.min_matches,
      },
    };
    if (s.live) c.header('Cache-Control', 'no-store');
    return c.json(body as unknown as z.infer<typeof SeasonRecap>, 200);
  })
  .openapi(summary, async (c) => {
    const s = await visibleSeason(c, c.req.valid('param').number);
    const game = c.req.valid('query').game ?? 'v34';
    const d = (s.live
      ? must(await c.var.sb.rpc('season_summary_live', { p_season: s.id, p_game: game }))
      : (must(await c.var.sb.from('season_summaries').select('data').eq('season_id', s.id).eq('game', game).maybeSingle())?.data ?? null)) as Obj | null;
    if (!d)
      throw game === 'v34'
        ? notFound('el resumen de esa temporada')
        : new AppError(404, 'NOT_FOUND', 'Esa temporada no tiene resumen de este juego: cerró sin mixes de él.');
    const body = {
      live: s.live,
      season: { ...d.season, closed_at: d.season.closed_at ?? null },
      games: numbers(d.games),
      when: { busiest_day: d.when?.busiest_day ?? null, by_hour: d.when?.by_hour ?? [], by_weekday: d.when?.by_weekday ?? [] },
      maps: (d.maps as Obj[]).map((m) => ({ ...m, avg_rounds: Number(m.avg_rounds) })),
      servers: d.servers ?? [],
      longest: d.longest ?? null,
      matchmaking: { ...numbers(d.matchmaking), cancel_reasons: d.matchmaking.cancel_reasons ?? [] },
      community: numbers(d.community),
    };
    if (s.live) c.header('Cache-Control', 'no-store');
    return c.json(body as unknown as z.infer<typeof SeasonSummary>, 200);
  })
  .openapi(getConfig, async (c) => c.json(await readConfig(c), 200))
  .openapi(putConfig, async (c) => {
    const b = c.req.valid('json');
    must(
      await c.var.sb.rpc('set_season_config', {
        p_duration_days: b.duration_days, p_top_n: b.top_n, p_min_matches: b.min_matches,
        p_reset_pct: b.reset_pct, p_reset_floor: b.reset_floor, p_reset_all: b.reset_all, p_tiers: b.tiers,
      }),
    );
    return c.json(await readConfig(c), 200);
  })
  .openapi(create, async (c) => {
    const b = c.req.valid('json');
    const id = mustHave(await c.var.sb.rpc('season_start', { p_name: b.name, p_ends_at: b.ends_at }));
    return c.json(await readSeason(c, id), 201);
  })
  .openapi(patch, async (c) => {
    const { id } = c.req.valid('param');
    const b = c.req.valid('json');
    await readSeason(c, id);
    must(
      await c.var.sb.rpc('season_update', {
        p_id: id, p_name: b.name, p_ends_at: b.ends_at, p_top_n: b.top_n, p_min_matches: b.min_matches,
        p_reset_pct: b.reset_pct, p_reset_floor: b.reset_floor, p_reset_all: b.reset_all, p_tiers: b.tiers,
      }),
    );
    return c.json(await readSeason(c, id), 200);
  })
  .openapi(close, async (c) => {
    const { id } = c.req.valid('param');
    await readSeason(c, id);
    const r = mustHave(await c.var.sb.rpc('season_close', { p_id: id, p_confirm: c.req.valid('json').confirm }));
    return c.json(r as z.infer<typeof SeasonClosed>, 200);
  })
  .openapi(preview, async (c) => {
    const p = c.req.valid('query');
    const args = {
      p_top_n: p.top_n, p_min_matches: p.min_matches, p_reset_pct: p.reset_pct, p_reset_floor: p.reset_floor, p_reset_all: p.reset_all ?? false,
      p_game: p.game ?? 'v34',
    };
    let q = c.var.sb.rpc('season_preview', args, { count: 'exact' });
    const term = searchTerm(p.q);
    if (term) q = q.ilike('search', `%${term}%`);
    if (p.reset !== undefined) q = q.eq('reset', p.reset);
    if (p.medal !== undefined) q = p.medal ? q.not('tier', 'is', null) : q.is('tier', null);
    type Row = {
      player_id: string; nick: string | null; rank: number | null; eligible: boolean; elo: number; matches: number;
      tier: string | null; icon: string | null; elo_after: number; reset: boolean;
    };
    const [{ rows, total }, summary, active] = await Promise.all([
      runList<Row, typeof q>(q, p, { rank: ['rank', 'elo:desc'], alias: 'nick' }, 'player_id'),
      c.var.sb.rpc('season_preview_summary', args).then(mustHave),
      c.var.sb.from('seasons').select('number, tiers').eq('status', 'active').maybeSingle().then(must),
    ]);
    const ds = await designs(
      c,
      rows.map((r) => ({ tiers: toTiers(active?.tiers), top_n: p.top_n, number: active?.number ?? 0, rank: r.rank, tier: r.tier })),
    );
    return c.json(
      {
        ...envelope(
          rows.map((r, i) => ({
            rank: r.rank, player: { id: r.player_id, alias: r.nick ?? '' }, eligible: r.eligible, elo: r.elo, matches: r.matches,
            medal: medal(r.tier, r.icon, ds[i]), elo_after: r.elo_after, reset: r.reset,
          })),
          total,
          p,
        ),
        summary: summary as z.infer<typeof SeasonPreview>['summary'],
      },
      200,
    );
  });
