import { createRoute, z } from '@hono/zod-openapi';
import type { Context } from 'hono';
import { optionalUser, requireAdmin, requireModerator, requireUser } from '../lib/auth';
import { must, mustHave, searchTerm } from '../lib/db';
import { AppError } from '../lib/errors';
import { notModified } from '../lib/etag';
import { envelope, runList } from '../lib/list';
import { createRouter } from '../lib/router';
import { gameParam } from '../schemas/servers';
import type { AppEnv } from '../lib/types';
import { bearer, errorResponses, json } from '../schemas/common';
import { EventParam } from '../schemas/events';
import {
  AddSubBody,
  AnswerBody,
  CloseSignupResult,
  DraftConfig,
  DraftEntryList,
  DraftEntryQuery,
  DraftPreview,
  DraftState,
  ExtendBody,
  NameReportBody,
  NameReportList,
  NameReportQuery,
  PickBody,
  PlacementBody,
  PlayerParam,
  ResolveBody,
  ResolveResult,
  SignupBody,
  SignupResult,
} from '../schemas/events-draft';
import { Created } from '../schemas/teams';

// Torneo con draft de capitanes (replanteo 173, bitácora docs/bitacora/2026-12-03-torneo-con-draft).
// La lógica está en la base (funciones draft_*); estas rutas solo la exponen.

type C = Context<AppEnv>;
const done = { 204: { description: 'Hecho' } } as const;
const IdParam = z.object({ id: z.uuid().openapi({ param: { name: 'id', in: 'path' } }) });
const tags = ['Torneos'];

const action = (path: string, summary: string, description: string) =>
  createRoute({
    method: 'post', path: `/api/v1/events/{id}/draft/${path}`, tags, security: bearer, middleware: [requireUser] as const, summary, description,
    request: { params: EventParam },
    responses: { ...done, ...errorResponses(400, 401, 403, 404, 409) },
  });

const state = createRoute({
  method: 'get', path: '/api/v1/events/{id}/draft', tags, middleware: [optionalUser] as const,
  summary: 'Estado del draft',
  description:
    'Configuración, plazos, turno y reloj, capitanes, bombos y elecciones, y lo propio de quien mira (`me`). Antes de responder avanza los ' +
    'plazos vencidos del torneo (cierre, capitanes, turno al azar, fase de suplentes). Con ETag: se puede consultar cada 2 s.',
  request: { params: EventParam },
  responses: { 200: { description: 'Estado', ...json(DraftState) }, 304: { description: 'Sin cambios' }, ...errorResponses(400, 404) },
});

const entries = createRoute({
  method: 'get', path: '/api/v1/events/{id}/draft/entries', tags, middleware: [optionalUser] as const,
  summary: 'Anotados del draft',
  description: 'Los anotados (públicos). Quien gestiona ve también los invitados que no respondieron, los que no juegan y los que salieron del ranking.',
  request: { params: EventParam, query: DraftEntryQuery },
  responses: { 200: { description: 'Anotados', ...json(DraftEntryList) }, ...errorResponses(400) },
});

const configure = createRoute({
  method: 'put', path: '/api/v1/events/{id}/draft', tags, security: bearer, middleware: [requireUser] as const,
  summary: 'Configurar el draft',
  description:
    'Lo que falta queda como está. Con todo preparado y el torneo aprobado, abre la inscripción e invita a los del ranking. Los bombos ' +
    'se cambian hasta el cierre; el máximo de equipos, hasta que aceptan todos los capitanes (después del cierre rearma los equipos con ' +
    'los anotados, las categorías y las invitaciones a capitanes, y da 409 si no cambia la cantidad de equipos: replanteo 175); el plazo ' +
    'de los capitanes, hasta invitarlos; el modo y los relojes, hasta empezar.',
  request: { params: EventParam, body: { required: true, ...json(DraftConfig) } },
  responses: { ...done, ...errorResponses(400, 401, 403, 404, 409) },
});

const signup = createRoute({
  method: 'post', path: '/api/v1/events/{id}/draft/signup', tags, security: bearer, middleware: [requireUser] as const,
  summary: 'Anotarse o bajarse',
  description: 'Juego o No juego, hasta el cierre. Para jugar hay que estar en el ranking de la temporada.',
  request: { params: EventParam, body: { required: true, ...json(SignupBody) } },
  responses: { 200: { description: 'Respuesta guardada', ...json(SignupResult) }, ...errorResponses(400, 401, 404, 409) },
});

const preview = createRoute({
  method: 'get', path: '/api/v1/events/{id}/draft/preview', tags, security: bearer, middleware: [requireUser] as const,
  summary: 'Vista previa de capitanes, bombos y libres',
  description: 'Con la inscripción abierta, con los anotados de ahora; desde el cierre, la foto con los cambios a mano y su registro. Solo quien gestiona.',
  request: { params: EventParam },
  responses: { 200: { description: 'Vista previa', ...json(DraftPreview) }, ...errorResponses(401, 403, 404) },
});

const closeSignup = createRoute({
  method: 'post', path: '/api/v1/events/{id}/draft/close-signup', tags, security: bearer, middleware: [requireUser] as const,
  summary: 'Cerrar la inscripción ahora',
  description: '`built` con al menos 10 anotados; si no, `short` (se puede alargar o cancelar el torneo).',
  request: { params: EventParam },
  responses: { 200: { description: 'Cerrada', ...json(CloseSignupResult) }, ...errorResponses(401, 403, 409) },
});

const extend = createRoute({
  method: 'post', path: '/api/v1/events/{id}/draft/extend', tags, security: bearer, middleware: [requireUser] as const,
  summary: 'Alargar la inscripción',
  description: 'Con la inscripción abierta o cerrada sin cupo.',
  request: { params: EventParam, body: { required: true, ...json(ExtendBody) } },
  responses: { ...done, ...errorResponses(400, 401, 403, 409) },
});

const placement = createRoute({
  method: 'put', path: '/api/v1/events/{id}/draft/placements/{playerId}', tags, security: bearer, middleware: [requireUser] as const,
  summary: 'Mover a un anotado de categoría',
  description:
    'Queda fijo en la categoría; el resto se reacomoda por puntaje. `409` si la categoría ya tiene todos sus lugares fijados a mano, si ' +
    'ya aceptó ser capitán o si rechazó serlo. Desde el cierre hasta que los capitanes aceptan.',
  request: { params: PlayerParam, body: { required: true, ...json(PlacementBody) } },
  responses: { ...done, ...errorResponses(400, 401, 403, 404, 409) },
});

const unplacement = createRoute({
  method: 'delete', path: '/api/v1/events/{id}/draft/placements/{playerId}', tags, security: bearer, middleware: [requireUser] as const,
  summary: 'Volver a la categoría del puntaje',
  request: { params: PlayerParam },
  responses: { ...done, ...errorResponses(400, 401, 403, 404, 409) },
});

const captains = action('captains', 'Invitar a los capitanes', 'Manda el aviso de capitán a los N de la categoría capitanes, con el plazo configurado.');

const answer = createRoute({
  method: 'post', path: '/api/v1/events/{id}/draft/captain-answer', tags, security: bearer, middleware: [requireUser] as const,
  summary: 'Aceptar o rechazar ser capitán',
  description: 'Si rechaza, sube el siguiente del puntaje y el que rechazó sigue anotado como jugador.',
  request: { params: EventParam, body: { required: true, ...json(AnswerBody) } },
  responses: { ...done, ...errorResponses(400, 401, 404, 409) },
});

const start = action('start', 'Empezar el draft', 'Con los capitanes aceptados. Por turnos, le avisa al primer capitán.');
const pause = action('pause', 'Pausar', 'Guarda lo que le quedaba al turno.');
const resume = action('resume', 'Reanudar', 'El turno sigue con lo que le quedaba (al menos 15 s).');
const close = action('close', 'Cerrar el draft', 'En la fase de suplentes: termina y se inscriben los equipos.');

const pick = createRoute({
  method: 'post', path: '/api/v1/events/{id}/draft/picks', tags, security: bearer, middleware: [requireUser] as const,
  summary: 'Elegir (capitán en su turno)',
  description:
    'Del bombo de la ronda: 1 y 2 en las rondas 1 y 2, el 2 en las 3 y 4. Un jugador baneado no se elige (`409`). Si el turno ya ' +
    'venció, se elige al azar y responde `409 CONFLICT`.',
  request: { params: EventParam, body: { required: true, ...json(PickBody) } },
  responses: { ...done, ...errorResponses(400, 401, 404, 409) },
});

const subPick = createRoute({
  method: 'post', path: '/api/v1/events/{id}/draft/sub-picks', tags, security: bearer, middleware: [requireUser] as const,
  summary: 'Elegir un suplente',
  description: 'En la fase de suplentes, sin turnos: el primero que lo elige se lo queda (`409` "Ya lo eligió…").',
  request: { params: EventParam, body: { required: true, ...json(PickBody) } },
  responses: { ...done, ...errorResponses(400, 401, 403, 404, 409) },
});

const addSub = createRoute({
  method: 'post', path: '/api/v1/events/{id}/draft/subs', tags, security: bearer, middleware: [requireUser] as const,
  summary: 'Sumar un libre a un equipo',
  description: 'Con el draft cerrado, el organizador suma de suplente fijo a uno de los libres (hasta los suplentes del torneo).',
  request: { params: EventParam, body: { required: true, ...json(AddSubBody) } },
  responses: { ...done, ...errorResponses(400, 401, 403, 404, 409) },
});

const report = createRoute({
  method: 'post', path: '/api/v1/teams/{id}/name-reports', tags: ['Equipos'], security: bearer, middleware: [requireUser] as const,
  summary: 'Reportar el nombre de un equipo',
  description: 'Lo revisa un moderador. El equipo no ve quién lo reportó. Uno por persona y nombre; hasta 20 por día.',
  request: { params: IdParam, body: { required: true, ...json(NameReportBody) } },
  responses: { 201: { description: 'Reportado', ...json(Created) }, ...errorResponses(400, 401, 404, 409) },
});

const reports = createRoute({
  method: 'get', path: '/api/v1/admin/team-name-reports', tags: ['Admin'], security: bearer, middleware: [requireUser, requireModerator] as const,
  summary: 'Reportes de nombres de equipos',
  request: { query: NameReportQuery },
  responses: { 200: { description: 'Reportes', ...json(NameReportList) }, ...errorResponses(400, 401, 403) },
});

const resolve = createRoute({
  method: 'post', path: '/api/v1/admin/team-name-reports/{id}/resolve', tags: ['Admin'], security: bearer,
  middleware: [requireUser, requireModerator] as const,
  summary: 'Resolver un reporte de nombre',
  description: 'Vale para todos los reportes abiertos del mismo nombre. El cambio de nombre en sí es el de Moderar equipos.',
  request: { params: IdParam, body: { required: true, ...json(ResolveBody) } },
  responses: { 200: { description: 'Resueltos', ...json(ResolveResult) }, ...errorResponses(400, 401, 403, 404) },
});

const rpc = async (c: C, fn: string, args: Record<string, unknown>) => {
  // Los nombres de función y sus parámetros están en src/db/types.ts; acá van como texto para no repetir una firma por ruta.
  try {
    return must(await (c.var.sb.rpc as unknown as (f: string, a: Record<string, unknown>) => Promise<{ data: unknown; error: null }>)(fn, args));
  } catch (err) {
    // (replanteo 175) Sobre un torneo que no es de draft, cada función fallaba con su propio motivo ("La inscripción ya
    // cerró", "No existe ese torneo"…): se dice el verdadero. Solo si el torneo se ve; si no, queda el error de la base.
    if (typeof args.p_event === 'string') {
      const { data } = await c.var.sb.from('events').select('team_source').eq('id', args.p_event).maybeSingle();
      if (data && data.team_source !== 'draft') throw new AppError(409, 'CONFLICT', 'Este torneo no arma los equipos con draft');
    }
    throw err;
  }
};

const eligible = createRoute({
  method: 'get', path: '/api/v1/admin/draft-eligible', tags: ['Admin'], security: bearer, middleware: [requireUser, requireAdmin] as const,
  summary: 'Aptos para un draft y equipos recomendados',
  description:
    'Cuántos jugadores recibirían hoy la invitación a un torneo con draft (los del ranking de la temporada con cuenta y sin baneo) y el ' +
    'máximo de equipos recomendado: aptos ÷ 8, porque no todos se anotan (entre 2 y 32). Solo un admin.',
  responses: {
    200: { description: 'Aptos', ...json(z.object({ eligible: z.number().int(), recommended: z.number().int() }).openapi('DraftEligible')) },
    ...errorResponses(401, 403),
  },
  request: { query: z.object({ game: gameParam('Los aptos de este juego (replanteo 185). Sin esto, CS:S v34') }) },
});

export const eventsDraft = createRouter()
  .openapi(eligible, async (c) => {
    const n = Number(await rpc(c, 'draft_eligible_count', { p_game: c.req.valid('query').game ?? 'v34' }));
    return c.json({ eligible: n, recommended: Math.max(2, Math.min(32, Math.floor(n / 8))) }, 200);
  })
  .openapi(state, async (c) => {
    const { id } = c.req.valid('param');
    await rpc(c, 'draft_tick', { p_event: id });
    const body = (await rpc(c, 'draft_state', { p_event: id })) as z.infer<typeof DraftState>;
    // El ETag sin la hora del servidor, que cambia en cada consulta.
    if (await notModified(c, { ...body, now: null })) return c.body(null, 304);
    return c.json(body, 200);
  })
  .openapi(entries, async (c) => {
    const { id } = c.req.valid('param');
    const p = c.req.valid('query');
    let q = c.var.sb
      .from('event_draft_entry_list')
      .select('player_id, nick, photo_url, status, invited_at, answered_at', { count: 'exact' })
      .eq('event_id', id)
      .eq('status', p.status ?? 'accepted');
    const term = searchTerm(p.q);
    if (term) q = q.like('search', `%${term}%`);
    type Row = { player_id: string; nick: string; photo_url: string | null; status: 'invited' | 'accepted' | 'declined' | 'dropped'; invited_at: string; answered_at: string | null };
    const { rows, total } = await runList<Row, typeof q>(q, p, { answered_at: ['answered_at'], nick: ['nick'] }, 'player_id');
    return c.json(envelope(rows, total, p), 200);
  })
  .openapi(configure, async (c) => {
    const { id } = c.req.valid('param');
    const b = c.req.valid('json');
    await rpc(c, 'draft_configure', {
      p_event: id, p_mode: b.mode, p_max_teams: b.max_teams, p_signup_closes_at: b.signup_closes_at, p_turn_seconds: b.turn_seconds,
      p_captain_hours: b.captain_hours, p_pot_size: b.pot_size, p_subs_seconds: b.subs_seconds,
      // (replanteo 175) null quita la hora: la base lo recibe como -infinity (sin el campo, no cambia).
      p_scheduled_at: b.scheduled_at === null ? '-infinity' : b.scheduled_at,
    });
    return c.body(null, 204);
  })
  .openapi(signup, async (c) => {
    const status = (await rpc(c, 'draft_signup', { p_event: c.req.valid('param').id, p_accept: c.req.valid('json').play })) as 'accepted' | 'declined';
    return c.json({ status }, 200);
  })
  .openapi(preview, async (c) => c.json((await rpc(c, 'draft_preview', { p_event: c.req.valid('param').id })) as z.infer<typeof DraftPreview>, 200))
  .openapi(closeSignup, async (c) => {
    const status = (await rpc(c, 'draft_close_signup', { p_event: c.req.valid('param').id })) as 'built' | 'short';
    return c.json({ status }, 200);
  })
  .openapi(extend, async (c) => {
    await rpc(c, 'draft_extend_signup', { p_event: c.req.valid('param').id, p_until: c.req.valid('json').until });
    return c.body(null, 204);
  })
  .openapi(placement, async (c) => {
    const { id, playerId } = c.req.valid('param');
    await rpc(c, 'draft_set_category', { p_event: id, p_player: playerId, p_category: c.req.valid('json').category });
    return c.body(null, 204);
  })
  .openapi(unplacement, async (c) => {
    const { id, playerId } = c.req.valid('param');
    await rpc(c, 'draft_set_category', { p_event: id, p_player: playerId, p_category: null });
    return c.body(null, 204);
  })
  .openapi(captains, async (c) => {
    await rpc(c, 'draft_invite_captains', { p_event: c.req.valid('param').id });
    return c.body(null, 204);
  })
  .openapi(answer, async (c) => {
    await rpc(c, 'draft_captain_answer', { p_event: c.req.valid('param').id, p_accept: c.req.valid('json').accept });
    return c.body(null, 204);
  })
  .openapi(start, async (c) => {
    await rpc(c, 'draft_start', { p_event: c.req.valid('param').id });
    return c.body(null, 204);
  })
  .openapi(pause, async (c) => {
    await rpc(c, 'draft_pause', { p_event: c.req.valid('param').id });
    return c.body(null, 204);
  })
  .openapi(resume, async (c) => {
    await rpc(c, 'draft_resume', { p_event: c.req.valid('param').id });
    return c.body(null, 204);
  })
  .openapi(close, async (c) => {
    await rpc(c, 'draft_close', { p_event: c.req.valid('param').id });
    return c.body(null, 204);
  })
  .openapi(pick, async (c) => {
    const id = c.req.valid('param').id;
    // (replanteo 175) Si el turno ya venció, primero se resuelve (elige al azar) y se le dice al capitán: antes leía
    // "se eligió al azar" sin que se hubiera elegido, cuando nadie tenía abierto el tablero.
    if (Number(await rpc(c, 'draft_tick', { p_event: id })) > 0) {
      throw new AppError(409, 'CONFLICT', 'Se te pasó el tiempo: se eligió al azar. Mira el tablero');
    }
    await rpc(c, 'draft_pick', { p_event: id, p_player: c.req.valid('json').player_id });
    return c.body(null, 204);
  })
  .openapi(subPick, async (c) => {
    await rpc(c, 'draft_pick_sub', { p_event: c.req.valid('param').id, p_player: c.req.valid('json').player_id });
    return c.body(null, 204);
  })
  .openapi(addSub, async (c) => {
    const b = c.req.valid('json');
    await rpc(c, 'draft_add_sub', { p_event: c.req.valid('param').id, p_team: b.team_id, p_player: b.player_id });
    return c.body(null, 204);
  })
  .openapi(report, async (c) => {
    const b = c.req.valid('json');
    const id = (await rpc(c, 'team_name_report', { p_team: c.req.valid('param').id, p_reason: b.reason, p_note: b.note ?? null })) as string;
    return c.json({ id }, 201);
  })
  .openapi(reports, async (c) => {
    const p = c.req.valid('query');
    const r = (await rpc(c, 'team_name_reports_list', {
      p_status: p.status === 'all' ? null : p.status, p_q: p.q ?? null, p_limit: p.per, p_offset: (p.page - 1) * p.per,
    })) as { items: z.infer<typeof NameReportList>['items']; total: number };
    return c.json({ items: r.items, total: r.total, page: p.page, per: p.per }, 200);
  })
  .openapi(resolve, async (c) => {
    const n = mustHave(
      await (c.var.sb.rpc as unknown as (f: string, a: Record<string, unknown>) => Promise<{ data: number | null; error: null }>)(
        'team_name_report_resolve', { p_id: c.req.valid('param').id, p_action: c.req.valid('json').action },
      ),
    );
    return c.json({ resolved: n }, 200);
  });
