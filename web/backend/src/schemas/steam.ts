import { z } from '@hono/zod-openapi';
import { Envelope, listQuery } from '../lib/list';

// La cuenta oficial de Steam, para CS:GO (docs/bitacora/2026-12-18-steam-oficial-csgo). No es el SteamID de ClientMod.

export const STEAM_SOURCES = ['openid', 'admin'] as const;
export const SteamAccount = z
  .object({
    steam_id: z.string().openapi({ description: 'SteamID64 de la cuenta oficial de Steam', example: '76561198000000001' }),
    source: z.enum(STEAM_SOURCES).openapi({ description: '`openid`: desde la web; `admin`: la puso un admin' }),
    linked_at: z.string(),
  })
  .openapi('SteamAccount');
export const MySteamAccount = z.object({ account: SteamAccount.nullable() }).openapi('MySteamAccount');

export const SteamLinkStart = z
  .object({ url: z.string().openapi({ description: 'A dónde mandar al navegador para iniciar sesión en Steam' }) })
  .openapi('SteamLinkStart');

export const SteamLinkCompleteBody = z
  .object({
    state: z.string().regex(/^[0-9a-f]{64}$/, 'Estado inválido').openapi({ description: 'El `state` con el que volvió Steam' }),
    openid: z
      .record(z.string().regex(/^openid\.[a-z0-9_.]{1,40}$/i), z.string().max(2048))
      .refine((o) => Object.keys(o).length <= 30, 'Demasiados datos')
      .openapi({ description: 'Los parámetros `openid.*` con los que volvió Steam, sin cambios' }),
  })
  .openapi('SteamLinkCompleteBody');

// Solo el número entero o el link con el número: un STEAM_0:… es como se ve un SteamID de ClientMod, que no es una cuenta de Steam.
const STEAM_ACCOUNT = /^(?:https?:\/\/(?:www\.)?steamcommunity\.com\/profiles\/)?(7656119\d{10}|765612\d{11})\/?$/i;
const MIN = 76561197960265728n, MAX = MIN + 0xffffffffn; // cuentas individuales
/** El SteamID64 de lo que escribió el admin, o null si no es una cuenta de Steam. */
export function steamAccountId(s: string) {
  const id = STEAM_ACCOUNT.exec(s.trim())?.[1];
  return id && BigInt(id) > MIN && BigInt(id) <= MAX ? id : null;
}

const reason = z.string().trim().min(3).max(200).openapi({ description: 'Motivo, queda en el registro' });
export const AdminSteamAccountBody = z
  .object({ steam: z.string().trim().max(200).openapi({ description: 'SteamID64 o link `steamcommunity.com/profiles/…`' }), reason })
  .openapi('AdminSteamAccountBody');
export const AdminSteamRemoveBody = z.object({ reason }).openapi('AdminSteamRemoveBody');

export const STEAM_ACTIONS = ['link', 'change', 'remove'] as const;
export const SteamAccountLogQuery = listQuery(['at'], { sort: 'at', order: 'desc' }).extend({ action: z.enum(STEAM_ACTIONS).optional() });
export const SteamAccountLogList = Envelope(
  z
    .object({
      id: z.number().int(),
      at: z.string(),
      action: z.enum(STEAM_ACTIONS),
      source: z.enum(STEAM_SOURCES),
      old_steam_id: z.string().nullable(),
      new_steam_id: z.string().nullable(),
      actor: z.object({ id: z.uuid(), alias: z.string().nullable() }).nullable(),
      reason: z.string().nullable(),
    })
    .openapi('SteamAccountLogEntry'),
).openapi('SteamAccountLogList');
