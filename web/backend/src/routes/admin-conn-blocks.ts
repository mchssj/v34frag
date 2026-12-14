import { createRoute, z } from '@hono/zod-openapi';
import { requireSupport, requireUser } from '../lib/auth';
import { must, searchTerm } from '../lib/db';
import { envelope, runList } from '../lib/list';
import { createRouter } from '../lib/router';
import { ConnBlockList, ConnBlockQuery, IdParam } from '../schemas/admin';
import { bearer, errorResponses, json } from '../schemas/common';

// Bloqueos de KACR por reconexión (replanteo 162, plan docs/bitacora/2026-11-28-desbloqueo-kacr). KACR banea la IP
// 1 minuto en el motor si vuelve a conectar antes de 15 s; el reporter 2.13.0 los anota y hace removeip de lo que se
// levanta acá. Soporte, moderadores y admins: la base vuelve a validar (is_support) y enmascara la IP para el soporte.

const COLUMNS = 'id, server_id, server_name, ip, nick, steam_id, blocked_at, expires_at, lifted_at, lifted_by_name, lifted_via, status';

const list = createRoute({
  method: 'get', path: '/api/v1/admin/conn-blocks', tags: ['Admin'], security: bearer, middleware: [requireUser, requireSupport] as const,
  summary: 'Los bloqueos de KACR por reconexión',
  description: 'De los últimos 30 días, en todos los servidores. Por defecto, los vigentes (duran 1 minuto).',
  request: { query: ConnBlockQuery },
  responses: { 200: { description: 'Bloqueos', ...json(ConnBlockList) }, ...errorResponses(400, 401, 403) },
});
const lift = createRoute({
  method: 'post', path: '/api/v1/admin/conn-blocks/{id}/lift', tags: ['Admin'], security: bearer, middleware: [requireUser, requireSupport] as const,
  summary: 'Levantar un bloqueo de KACR',
  description: 'El servidor hace `removeip` en menos de 5 s. Si ya venció o ya lo levantaron, 400.',
  request: { params: IdParam },
  responses: { 204: { description: 'Levantado' }, ...errorResponses(400, 401, 403, 404) },
});

export const adminConnBlocks = createRouter()
  .openapi(list, async (c) => {
    const p = c.req.valid('query');
    let q = c.var.sb.rpc('admin_conn_blocks' as never, {} as never, { count: 'exact' }).select(COLUMNS);
    if (p.status !== 'all') q = q.eq('status', p.status);
    if (p.server) q = q.eq('server_id', p.server);
    if (p.game) q = q.eq('game', p.game);
    const term = searchTerm(p.q);
    if (term) q = q.ilike('search', `%${term}%`);
    type Row = z.infer<typeof ConnBlockList>['items'][number];
    const { rows, total } = await runList<Row, typeof q>(q as never, p, {}, 'id');
    return c.json(envelope(rows, total, p), 200);
  })
  .openapi(lift, async (c) => {
    must(await c.var.sb.rpc('conn_block_lift' as never, { p_id: c.req.valid('param').id } as never));
    return c.body(null, 204);
  });
