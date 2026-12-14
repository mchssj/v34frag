import { createRoute, z } from '@hono/zod-openapi';
import { optionalUser, requireAdmin, requireUser } from '../lib/auth';
import { mustHave } from '../lib/db';
import { createRouter } from '../lib/router';
import { bearer, errorResponses, json } from '../schemas/common';

// Juegos habilitables (replanteo 189, bitácora docs/bitacora/2026-12-14-juegos-habilitables). Un juego deshabilitado no se
// elige en la web (salvo un admin) y la base rechaza su matchmaking y su tienda. CS:S v34 siempre queda habilitado.

const Game = z
  .object({
    code: z.string(),
    name: z.string(),
    enabled: z.boolean().openapi({ description: 'Se puede jugar. false: la web no lo deja elegir y la base rechaza su cola y su tienda' }),
    changed_at: z.string().nullable().openapi({ description: 'Cuándo se habilitó o deshabilitó por última vez' }),
  })
  .openapi('Game');
const GameList = z
  .object({ items: z.array(Game), total: z.number().int(), page: z.number().int(), per: z.number().int() })
  .openapi('GameList');
const GameListQuery = z.object({
  enabled: z.enum(['true', 'false']).optional().openapi({ description: 'Solo los habilitados (`true`) o los deshabilitados' }),
  page: z.coerce.number().int().min(1).max(100).default(1),
  per: z.coerce.number().int().min(1).max(50).default(20),
});
const GameParams = z.object({
  code: z.string().regex(/^[a-z0-9]{2,8}$/, 'Juego inválido').openapi({ param: { name: 'code', in: 'path' } }),
});
const GamePut = z.object({ enabled: z.boolean() }).openapi('GamePut');
const GameChanged = Game.extend({
  notified: z.boolean().openapi({ description: 'Se avisó a todos (como máximo un aviso de cada tipo por juego y por día)' }),
}).openapi('GameChanged');

const list = createRoute({
  method: 'get', path: '/api/v1/games', tags: ['Juegos'], middleware: [optionalUser] as const,
  summary: 'Los juegos de la liga',
  description: 'Con si está habilitado. Público. En el orden del menú.',
  request: { query: GameListQuery },
  responses: { 200: { description: 'Juegos', ...json(GameList) }, ...errorResponses(400) },
});
const put = createRoute({
  method: 'put', path: '/api/v1/admin/games/{code}', tags: ['Admin'], security: bearer,
  middleware: [requireUser, requireAdmin] as const,
  summary: 'Habilitar o deshabilitar un juego',
  description:
    'Solo admin. CS:S v34 no se deshabilita. Deshabilitar saca de la cola a quien buscaba partida en ese juego (las salas en ' +
    'curso siguen). Avisa a todos con una notificación, como máximo una de cada tipo por juego y por día.',
  request: { params: GameParams, body: { content: { 'application/json': { schema: GamePut } }, required: true } },
  responses: { 200: { description: 'Cómo quedó', ...json(GameChanged) }, ...errorResponses(400, 401, 403, 404) },
});

type Row = { code: string; name: string; enabled: boolean; enabled_changed_at: string | null };

export const games = createRouter()
  .openapi(list, async (c) => {
    const q = c.req.valid('query');
    let s = c.var.sb.from('games').select('code, name, enabled, enabled_changed_at', { count: 'exact' });
    if (q.enabled) s = s.eq('enabled', q.enabled === 'true');
    const from = (q.page - 1) * q.per;
    const res = await s.order('sort').order('code').range(from, from + q.per - 1);
    const rows = mustHave(res) as unknown as Row[];
    return c.json(
      {
        items: rows.map((r) => ({ code: r.code, name: r.name, enabled: r.enabled, changed_at: r.enabled_changed_at })),
        total: res.count ?? rows.length, page: q.page, per: q.per,
      },
      200,
    );
  })
  .openapi(put, async (c) => {
    const { code } = c.req.valid('param');
    const r = mustHave(
      await c.var.sb.rpc('admin_set_game_enabled', { p_game: code, p_enabled: c.req.valid('json').enabled }),
    ) as unknown as z.infer<typeof GameChanged>;
    return c.json(r, 200);
  });
