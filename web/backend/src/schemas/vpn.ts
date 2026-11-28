import { z } from '@hono/zod-openapi';
import { boolParam, dateParam, Envelope, listQuery } from '../lib/list';

// Freno de VPN (replanteo 165, plan docs/bitacora/2026-11-28-bloqueo-vpn). Solo admins.

export const VpnCategory = z.enum(['vpn', 'datacenter', 'relevo']).openapi({
  description: '`vpn`: proveedor de VPN. `datacenter`: hosting o nube (incluye proxies). `relevo`: Cloudflare WARP o iCloud Private Relay',
});
export const VpnMode = z.enum(['marcar', 'frenar']).openapi({ description: '`marcar`: solo marca las cuentas. `frenar`: además no deja crear cuentas ni usar el matchmaking' });
export const VpnAction = z.enum(['signup', 'queue', 'party', 'accept']).openapi({
  description: '`signup`: crear una cuenta. `queue`: entrar a la cola. `party`: unirse a un grupo o armarlo. `accept`: aceptar una partida',
});

export const VpnSource = z
  .object({
    source: z.string(),
    category: VpnCategory,
    ranges: z.number().int(),
    updated_at: z.string().nullable().openapi({ description: 'La última carga que cambió los rangos' }),
    checked_at: z.string().openapi({ description: 'La última vez que el timer la bajó' }),
    status: z.string().openapi({ description: '`ok` o por qué quedó como estaba' }),
  })
  .openapi('VpnSource');

export const VpnStatus = z
  .object({
    mode: VpnMode,
    block_relays: z.boolean().openapi({ description: 'Con `frenar`, frena también los relevos' }),
    updated_at: z.string(),
    updated_by_alias: z.string().nullable(),
    sources: z.array(VpnSource),
  })
  .openapi('VpnStatus');

export const VpnConfigBody = z
  .object({ mode: VpnMode, block_relays: z.boolean() })
  .openapi('VpnConfigBody');

const Period = z
  .object({
    accounts: z.number().int().openapi({ description: 'Cuentas que usaron la web' }),
    marked: z.record(z.string(), z.number().int()).openapi({ description: 'De ellas, las marcadas en cada categoría' }),
    blocks: z.number().int().openapi({ description: 'Intentos frenados' }),
  })
  .openapi('VpnStatsPeriod');
export const VpnStats = z.object({ '7': Period, '14': Period }).openapi('VpnStats');

export const VpnException = z
  .object({
    id: z.uuid(),
    player_id: z.uuid().nullable(),
    user_id: z.uuid().nullable(),
    alias: z.string().nullable(),
    note: z.string().nullable(),
    created_at: z.string(),
    created_by_alias: z.string().nullable(),
  })
  .openapi('VpnException');
export const VpnExceptionQuery = listQuery(['created_at', 'alias'], { sort: 'created_at', order: 'desc' }).extend({
  q: z.string().max(60).optional().openapi({ description: 'Busca en el alias' }),
});
export const VpnExceptionList = Envelope(VpnException).openapi('VpnExceptionList');
export const VpnExceptionBody = z
  .object({
    player_id: z.uuid().optional(),
    user_id: z.uuid().optional(),
    note: z.string().trim().max(300).optional(),
  })
  .refine((b) => !b.player_id !== !b.user_id, { message: 'Una ficha (`player_id`) o una cuenta (`user_id`), no las dos' })
  .openapi('VpnExceptionBody');

export const VpnAccount = z
  .object({
    user_id: z.uuid(),
    player_id: z.uuid().nullable(),
    alias: z.string().nullable(),
    ip: z.string(),
    category: VpnCategory,
    source: z.string(),
    first_seen_at: z.string(),
    last_seen_at: z.string(),
    times: z.number().int(),
    excepted: z.boolean().openapi({ description: 'Tiene una excepción (por la cuenta o por la ficha)' }),
  })
  .openapi('VpnAccount');
export const VpnAccountQuery = listQuery(['last_seen_at', 'first_seen_at', 'alias'], { sort: 'last_seen_at', order: 'desc' }).extend({
  q: z.string().max(60).optional().openapi({ description: 'Busca en el alias' }),
  category: VpnCategory.optional(),
  excepted: boolParam('Con o sin excepción'),
  from: dateParam('Vistas desde esta fecha'),
});
export const VpnAccountList = Envelope(VpnAccount).openapi('VpnAccountList');

export const VpnBlock = z
  .object({
    id: z.number().int(),
    user_id: z.uuid().nullable().openapi({ description: '`null`: al crear una cuenta' }),
    player_id: z.uuid().nullable(),
    alias: z.string().nullable(),
    ip: z.string(),
    action: VpnAction,
    category: VpnCategory,
    source: z.string(),
    created_at: z.string(),
  })
  .openapi('VpnBlock');
export const VpnBlockQuery = listQuery(['created_at'], { sort: 'created_at', order: 'desc' }).extend({
  q: z.string().max(60).optional().openapi({ description: 'Busca en el alias' }),
  action: VpnAction.optional(),
  category: VpnCategory.optional(),
  from: dateParam('Desde esta fecha'),
});
export const VpnBlockList = Envelope(VpnBlock).openapi('VpnBlockList');
