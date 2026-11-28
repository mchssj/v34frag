import { createRoute, z } from '@hono/zod-openapi';
import { requireAdmin, requireUser } from '../lib/auth';
import { must, mustHave, searchTerm } from '../lib/db';
import { envelope, runList } from '../lib/list';
import { createRouter } from '../lib/router';
import { CreatedId, IdParam } from '../schemas/admin';
import { bearer, errorResponses, json } from '../schemas/common';
import {
  VpnAccountList,
  VpnAccountQuery,
  VpnBlockList,
  VpnBlockQuery,
  VpnConfigBody,
  VpnExceptionBody,
  VpnExceptionList,
  VpnExceptionQuery,
  VpnStats,
  VpnStatus,
} from '../schemas/vpn';

// Freno de VPN (replanteo 165, plan docs/bitacora/2026-11-28-bloqueo-vpn). Solo admins: son los únicos que ven las IPs.
// El freno en sí lo hacen la base (triggers de la cola, el grupo y aceptar) y el registro de la API.

const done = { 204: { description: 'Hecho' } } as const;

const getConfig = createRoute({
  tags: ['Admin'], security: bearer, middleware: [requireUser, requireAdmin] as const, method: 'get', path: '/api/v1/admin/vpn/config',
  summary: 'Estado del freno de VPN',
  description: 'El modo (`marcar` o `frenar`), si se frenan los relevos y cómo quedó cada lista en la última carga del timer.',
  responses: { 200: { description: 'Estado', ...json(VpnStatus) }, ...errorResponses(401, 403) },
});
const putConfig = createRoute({
  tags: ['Admin'], security: bearer, middleware: [requireUser, requireAdmin] as const, method: 'put', path: '/api/v1/admin/vpn/config',
  summary: 'Cambiar el freno de VPN',
  description: '`frenar` no deja crear cuentas, entrar a la cola, unirse a un grupo ni aceptar una partida desde una VPN, un proxy o un datacenter. Los relevos solo con `block_relays`.',
  request: { body: { required: true, ...json(VpnConfigBody) } },
  responses: { 200: { description: 'Estado nuevo', ...json(VpnStatus) }, ...errorResponses(400, 401, 403) },
});
const stats = createRoute({
  tags: ['Admin'], security: bearer, middleware: [requireUser, requireAdmin] as const, method: 'get', path: '/api/v1/admin/vpn/stats',
  summary: 'Números para decidir el paso a frenar',
  description: 'En los últimos 7 y 14 días: cuántas cuentas usaron la web, cuántas quedaron marcadas en cada categoría y cuántos intentos se frenaron.',
  responses: { 200: { description: 'Números', ...json(VpnStats) }, ...errorResponses(401, 403) },
});
const exceptions = createRoute({
  tags: ['Admin'], security: bearer, middleware: [requireUser, requireAdmin] as const, method: 'get', path: '/api/v1/admin/vpn/exceptions',
  summary: 'Excepciones del freno de VPN', request: { query: VpnExceptionQuery },
  responses: { 200: { description: 'Excepciones', ...json(VpnExceptionList) }, ...errorResponses(400, 401, 403) },
});
const addException = createRoute({
  tags: ['Admin'], security: bearer, middleware: [requireUser, requireAdmin] as const, method: 'post', path: '/api/v1/admin/vpn/exceptions',
  summary: 'Exceptuar una ficha o una cuenta',
  description: 'Puede usar el matchmaking desde una VPN. Al crear una cuenta no hay excepción posible (todavía no hay cuenta).',
  request: { body: { required: true, ...json(VpnExceptionBody) } },
  responses: { 201: { description: 'La excepción', ...json(CreatedId) }, ...errorResponses(400, 401, 403) },
});
const removeException = createRoute({
  tags: ['Admin'], security: bearer, middleware: [requireUser, requireAdmin] as const, method: 'delete', path: '/api/v1/admin/vpn/exceptions/{id}',
  summary: 'Sacar una excepción', request: { params: IdParam },
  responses: { ...done, ...errorResponses(400, 401, 403, 404) },
});
const accounts = createRoute({
  tags: ['Admin'], security: bearer, middleware: [requireUser, requireAdmin] as const, method: 'get', path: '/api/v1/admin/vpn/accounts',
  summary: 'Cuentas marcadas por VPN',
  description: 'Una fila por cuenta e IP de la web que cayó en una lista. La marca queda 90 días, aunque la lista cambie.',
  request: { query: VpnAccountQuery },
  responses: { 200: { description: 'Cuentas', ...json(VpnAccountList) }, ...errorResponses(400, 401, 403) },
});
const blocks = createRoute({
  tags: ['Admin'], security: bearer, middleware: [requireUser, requireAdmin] as const, method: 'get', path: '/api/v1/admin/vpn/blocks',
  summary: 'Intentos frenados por VPN', description: 'Los de los últimos 90 días.', request: { query: VpnBlockQuery },
  responses: { 200: { description: 'Intentos', ...json(VpnBlockList) }, ...errorResponses(400, 401, 403) },
});

/** Filtros comunes de los listados (sobre el resultado de la función, como hace PostgREST). */
type Filterable<Q> = { ilike(c: string, v: string): Q; eq(c: string, v: unknown): Q; gte(c: string, v: string): Q };
function filtered<Q extends Filterable<Q>>(q: Q, p: { q?: string; from?: string }, dateCol: string, eqs: Record<string, unknown>): Q {
  const term = searchTerm(p.q);
  if (term) q = q.ilike('alias', `%${term}%`);
  if (p.from) q = q.gte(dateCol, p.from);
  for (const [k, v] of Object.entries(eqs)) if (v !== undefined) q = q.eq(k, v);
  return q;
}

export const adminVpn = createRouter()
  .openapi(getConfig, async (c) => c.json(mustHave(await c.var.sb.rpc('admin_vpn_status' as never)) as never, 200))
  .openapi(putConfig, async (c) => {
    const b = c.req.valid('json');
    return c.json(mustHave(await c.var.sb.rpc('admin_vpn_config_set' as never, { p_mode: b.mode, p_block_relays: b.block_relays } as never)) as never, 200);
  })
  .openapi(stats, async (c) => c.json(mustHave(await c.var.sb.rpc('admin_vpn_stats' as never)) as never, 200))
  .openapi(exceptions, async (c) => {
    const p = c.req.valid('query');
    const q = filtered(c.var.sb.rpc('admin_vpn_exceptions' as never, {} as never, { count: 'exact' }), p, 'created_at', {});
    type Row = z.infer<typeof VpnExceptionList>['items'][number];
    const { rows, total } = await runList<Row, typeof q>(q as never, p, {}, 'id');
    return c.json(envelope(rows, total, p), 200);
  })
  .openapi(addException, async (c) => {
    const b = c.req.valid('json');
    const id = must(
      await c.var.sb.rpc('admin_vpn_exception_add' as never, { p_player: b.player_id ?? null, p_user: b.user_id ?? null, p_note: b.note ?? null } as never),
    ) as unknown as string;
    return c.json({ id }, 201);
  })
  .openapi(removeException, async (c) => {
    must(await c.var.sb.rpc('admin_vpn_exception_remove' as never, { p_id: c.req.valid('param').id } as never));
    return c.body(null, 204);
  })
  .openapi(accounts, async (c) => {
    const p = c.req.valid('query');
    const q = filtered(c.var.sb.rpc('admin_vpn_accounts' as never, {} as never, { count: 'exact' }), p, 'last_seen_at', {
      category: p.category, excepted: p.excepted,
    });
    type Row = z.infer<typeof VpnAccountList>['items'][number];
    const { rows, total } = await runList<Row, typeof q>(q as never, p, {}, 'ip');
    return c.json(envelope(rows, total, p), 200);
  })
  .openapi(blocks, async (c) => {
    const p = c.req.valid('query');
    const q = filtered(c.var.sb.rpc('admin_vpn_block_log' as never, {} as never, { count: 'exact' }), p, 'created_at', {
      action: p.action, category: p.category,
    });
    type Row = z.infer<typeof VpnBlockList>['items'][number];
    const { rows, total } = await runList<Row, typeof q>(q as never, p, {}, 'id');
    return c.json(envelope(rows, total, p), 200);
  });
