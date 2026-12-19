import { createRoute } from '@hono/zod-openapi';
import { requireAdmin, requireUser } from '../lib/auth';
import { must, mustHave } from '../lib/db';
import { AppError } from '../lib/errors';
import { envelope, runList } from '../lib/list';
import { rateLimit, RATE_RULES } from '../lib/ratelimit';
import { createRouter } from '../lib/router';
import { loginUrl, returnUrl, verifySteamLogin } from '../lib/steam-openid';
import { serviceClient, type Db } from '../lib/supabase';
import type { Config } from '../env';
import { IdParam } from '../schemas/admin';
import { bearer, errorResponses, json } from '../schemas/common';
import {
  AdminSteamAccountBody,
  AdminSteamRemoveBody,
  MySteamAccount,
  SteamAccountLogList,
  SteamAccountLogQuery,
  SteamLinkCompleteBody,
  SteamLinkStart,
  steamAccountId,
  type STEAM_ACTIONS,
  type STEAM_SOURCES,
} from '../schemas/steam';

// La cuenta oficial de Steam de cada jugador, para CS:GO (docs/bitacora/2026-12-18-steam-oficial-csgo). El SteamID de
// ClientMod y su !claim siguen en claim.ts: no son lo mismo.

const done = { 204: { description: 'Hecho' } } as const;
const ACCOUNT = 'steam_id, source, linked_at';
const perAccount = rateLimit(RATE_RULES.steamLink, (c) => `user:${c.var.user.id}`);

// Solo el servidor guarda una cuenta: la base no deja hacerlo con la sesión del usuario.
const service = (cfg: Config): Db => {
  const sb = serviceClient(cfg);
  if (!sb) throw new AppError(501, 'NOT_AVAILABLE', 'La vinculación con Steam no está configurada.');
  return sb;
};
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const sha256 = async (s: string) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));

async function accountOf(sb: Db, playerId: string) {
  const row = must(await sb.from('player_steam_accounts').select(ACCOUNT).eq('player_id', playerId).maybeSingle());
  return row ? { ...row, source: row.source as (typeof STEAM_SOURCES)[number] } : null;
}
async function myAccount(sb: Db, userId: string) {
  const player = must(await sb.from('players').select('id').eq('user_id', userId).limit(1).maybeSingle());
  return { account: player ? await accountOf(sb, player.id) : null };
}

const mine = createRoute({
  method: 'get', path: '/api/v1/steam/account', tags: ['Mi cuenta'], security: bearer, middleware: [requireUser] as const,
  summary: 'Mi cuenta de Steam (CS:GO)',
  responses: { 200: { description: 'La cuenta, o `null` si no hay', ...json(MySteamAccount) }, ...errorResponses(401) },
});
const start = createRoute({
  method: 'post', path: '/api/v1/steam/link', tags: ['Mi cuenta'], security: bearer, middleware: [requireUser, perAccount] as const,
  summary: 'Empezar a vincular la cuenta de Steam',
  description: 'Devuelve la dirección del inicio de sesión de Steam. Vale 10 minutos y una sola vez, para esta cuenta.',
  responses: { 200: { description: 'A dónde ir', ...json(SteamLinkStart) }, ...errorResponses(401, 429, 501) },
});
const complete = createRoute({
  method: 'post', path: '/api/v1/steam/link/complete', tags: ['Mi cuenta'], security: bearer, middleware: [requireUser, perAccount] as const,
  summary: 'Terminar de vincular la cuenta de Steam',
  description: 'Recibe lo que trajo Steam al volver, lo confirma con Steam y guarda la cuenta. `STEAM_ACCOUNT_TAKEN`: ya es de otro jugador.',
  request: { body: { required: true, ...json(SteamLinkCompleteBody) } },
  responses: { 200: { description: 'Vinculada', ...json(MySteamAccount) }, ...errorResponses(400, 401, 409, 429, 501) },
});

const adminGet = createRoute({
  method: 'get', path: '/api/v1/admin/players/{id}/steam-account', tags: ['Admin'], security: bearer, middleware: [requireUser, requireAdmin] as const,
  summary: 'La cuenta de Steam (CS:GO) de una ficha', request: { params: IdParam },
  responses: { 200: { description: 'La cuenta, o `null`', ...json(MySteamAccount) }, ...errorResponses(400, 401, 403) },
});
const adminLog = createRoute({
  method: 'get', path: '/api/v1/admin/players/{id}/steam-account/log', tags: ['Admin'], security: bearer, middleware: [requireUser, requireAdmin] as const,
  summary: 'Cambios de la cuenta de Steam de una ficha', request: { params: IdParam, query: SteamAccountLogQuery },
  responses: { 200: { description: 'Registro', ...json(SteamAccountLogList) }, ...errorResponses(400, 401, 403) },
});
const adminSet = createRoute({
  method: 'put', path: '/api/v1/admin/players/{id}/steam-account', tags: ['Admin'], security: bearer, middleware: [requireUser, requireAdmin] as const,
  summary: 'Poner o cambiar la cuenta de Steam de una ficha',
  description: 'Al cambiarla, las partidas y el ELO de CS:GO siguen en la ficha.',
  request: { params: IdParam, body: { required: true, ...json(AdminSteamAccountBody) } },
  responses: { 200: { description: 'La cuenta nueva', ...json(MySteamAccount) }, ...errorResponses(400, 401, 403, 404, 409) },
});
const adminRemove = createRoute({
  method: 'post', path: '/api/v1/admin/players/{id}/steam-account/remove', tags: ['Admin'], security: bearer, middleware: [requireUser, requireAdmin] as const,
  summary: 'Quitar la cuenta de Steam de una ficha',
  description: 'Para cuando la cuenta era de otra persona: sus partidas y su ELO de CS:GO quedan con la cuenta, no con la ficha.',
  request: { params: IdParam, body: { required: true, ...json(AdminSteamRemoveBody) } },
  responses: { ...done, ...errorResponses(400, 401, 403, 404) },
});

type LogRow = {
  id: number; at: string; action: string; source: string; old_steam_id: string | null; new_steam_id: string | null; reason: string | null;
  actor: { id: string; tag: string | null } | null;
};

export const steam = createRouter()
  .openapi(mine, async (c) => c.json(await myAccount(c.var.sb, c.var.user.id), 200))
  .openapi(start, async (c) => {
    const state = hex(crypto.getRandomValues(new Uint8Array(32)));
    must(await service(c.var.config).rpc('steam_link_begin', { p_user: c.var.user.id, p_state_hash: await sha256(state) }));
    c.header('Cache-Control', 'no-store');
    return c.json({ url: loginUrl(c.var.config.FRONTEND_URL, state) }, 200);
  })
  .openapi(complete, async (c) => {
    const { state, openid } = c.req.valid('json');
    const admin = service(c.var.config);
    // El estado tiene que ser de esta misma sesión: si no, con un link armado se podría vincular una cuenta en la de otro.
    const ok = must(await admin.rpc('steam_link_take', { p_user: c.var.user.id, p_state_hash: await sha256(state) }));
    if (!ok) throw new AppError(400, 'INVALID_LINK', 'Este intento de vincular venció o ya se usó. Empieza de nuevo.');
    const steamId = await verifySteamLogin(openid, returnUrl(c.var.config.FRONTEND_URL, state));
    must(await admin.rpc('steam_link_save', { p_user: c.var.user.id, p_steam: steamId }));
    return c.json(await myAccount(c.var.sb, c.var.user.id), 200);
  })
  .openapi(adminGet, async (c) => c.json({ account: await accountOf(c.var.sb, c.req.valid('param').id) }, 200))
  .openapi(adminLog, async (c) => {
    const p = c.req.valid('query');
    let q = c.var.sb
      .from('steam_account_log')
      .select('id, at, action, source, old_steam_id, new_steam_id, reason, actor:profiles!steam_account_log_actor_id_fkey(id, tag)', { count: 'exact' })
      .eq('player_id', c.req.valid('param').id);
    if (p.action) q = q.eq('action', p.action);
    const { rows, total } = await runList<LogRow, typeof q>(q, p, {});
    const items = rows.map(({ actor, ...r }) => ({
      ...r,
      action: r.action as (typeof STEAM_ACTIONS)[number],
      source: r.source as (typeof STEAM_SOURCES)[number],
      actor: actor ? { id: actor.id, alias: actor.tag } : null,
    }));
    return c.json(envelope(items, total, p), 200);
  })
  .openapi(adminSet, async (c) => {
    const { id } = c.req.valid('param');
    const { steam: account, reason } = c.req.valid('json');
    const steamId = steamAccountId(account);
    if (!steamId) throw new AppError(400, 'VALIDATION_ERROR', 'Esa cuenta de Steam no es válida: usa el SteamID64 (17 números) o el link del perfil que termina en ese número.');
    must(await c.var.sb.rpc('admin_set_steam_account', { p_player: id, p_steam: steamId, p_reason: reason }));
    return c.json({ account: mustHave({ data: await accountOf(c.var.sb, id), error: null }) }, 200);
  })
  .openapi(adminRemove, async (c) => {
    must(await c.var.sb.rpc('admin_remove_steam_account', { p_player: c.req.valid('param').id, p_reason: c.req.valid('json').reason }));
    return c.body(null, 204);
  });
