import { createRoute, z } from '@hono/zod-openapi';
import { requireAdmin, requireUser } from '../lib/auth';
import { searchTerm } from '../lib/db';
import { envelope, runList } from '../lib/list';
import { createRouter } from '../lib/router';
import { AcceptTimeList, AcceptTimeQuery } from '../schemas/admin';
import { bearer, errorResponses, json } from '../schemas/common';

// Administración › Matchmaking › Aceptaciones (replanteo 169, plan docs/bitacora/2026-11-29-aceptar-a-mano): cuánto
// tarda cada jugador en aceptar, para ver quién usa algo que acepta solo. La base vuelve a validar que sea admin.

const COLUMNS = 'user_id, player_id, nick, accepts, median_ms, min_ms, spread_ms, fast, too_fast, last_at, signals';

const list = createRoute({
  method: 'get', path: '/api/v1/admin/mm/accept-times', tags: ['Admin'], security: bearer, middleware: [requireUser, requireAdmin] as const,
  summary: 'Cuánto tarda cada jugador en aceptar la partida',
  description: 'Una fila por jugador que aceptó tocando Aceptar en el período (sin el VIP automático ni los reemplazos). '
    + 'Las señales son avisos para mirar, no sancionan.',
  request: { query: AcceptTimeQuery },
  responses: { 200: { description: 'Jugadores', ...json(AcceptTimeList) }, ...errorResponses(400, 401, 403) },
});

export const adminMmAccepts = createRouter().openapi(list, async (c) => {
  const p = c.req.valid('query');
  let q = c.var.sb.rpc('mm_admin_accept_times' as never, { p_days: p.days, p_game: p.game ?? null } as never, { count: 'exact' }).select(COLUMNS);
  if (p.signals !== undefined) q = q.eq('has_signals', p.signals);
  const term = searchTerm(p.q);
  if (term) q = q.ilike('search', `%${term}%`);
  type Row = z.infer<typeof AcceptTimeList>['items'][number];
  const { rows, total } = await runList<Row, typeof q>(q as never, p, {}, 'user_id');
  return c.json(envelope(rows, total, p), 200);
});
