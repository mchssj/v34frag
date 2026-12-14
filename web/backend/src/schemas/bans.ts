import { z } from '@hono/zod-openapi';
import { BAN_REASON_CODES } from '../lib/ban-reasons';
import { Envelope, listQuery } from '../lib/list';
import { STEAM64 } from './claim';
import { Game, gameFilter, GameOrAll } from './servers';

// Baneos de los servidores gestionados desde la web (plan docs/bitacora/2026-10-25-baneos-web, replanteo 31).

const liftReason = z.string().trim().min(1, 'El motivo es obligatorio').max(200, 'Hasta 200 caracteres');
const reasonCode = z.enum([...BAN_REASON_CODES]).openapi({ description: 'Motivo del dropdown (replanteo 170)' });
const description = z.string().trim().max(200, 'Hasta 200 caracteres')
  .openapi({ description: 'Detalle libre del caso concreto. Opcional, salvo con `reason_code = "other"`. `""` al cambiar: borra la descripción' });

/** Techo técnico de `minutes`: el máximo de `site_config` no pasa de un día. El tope real lo pone la base (replanteo 121). */
export const BAN_LIMIT_MAX_MINUTES = 1440;
const supportMinutes = z.number().int().min(1, 'Al menos 1 minuto').max(BAN_LIMIT_MAX_MINUTES, 'Hasta 1440 minutos').openapi({
  description:
    'Duración en minutos, desde ahora. Es como banea el soporte (replanteo 117), que no puede usar `expires_at` ni `permanent`, ' +
    'y no pasa del máximo de `/admin/bans/limits` (replanteo 121)',
});

export const Ban = z
  .object({
    id: z.uuid(),
    player: z.object({ id: z.uuid(), alias: z.string() }).nullable().openapi({
      description: 'Ficha alcanzada: la baneada o, si se baneó un SteamID sin ficha, la que lo tenga hoy. `null`: SteamID sin ficha',
    }),
    nick: z.string().nullable().openapi({ description: 'Alias de la ficha o último nick conocido del SteamID' }),
    steam_id: z.string().nullable().openapi({
      description: 'SteamID baneado. Sin ficha es público (como los perfiles sin reclamar); con ficha, solo para moderadores y admins. `null`: ficha sin SteamID (replanteo 147)',
    }),
    game: GameOrAll,
    reason: z.string().openapi({ description: 'Texto público: `<label>: <descripción>`, o la descripción sola si viene sin código. Los baneos puestos antes del replanteo 170 lo tienen tal cual' }),
    reason_code: reasonCode.nullable().openapi({ description: 'Código del dropdown. `null`: los baneos viejos y los que llegaron por `!ban` del juego' }),
    description: z.string().nullable().openapi({ description: 'La descripción como la escribió el moderador' }),
    created_at: z.string(),
    expires_at: z.string().nullable().openapi({ description: '`null`: permanente' }),
    permanent: z.boolean(),
    status: z.enum(['active', 'expired', 'lifted']),
    source: z.enum(['web', 'server', 'import', 'evasion', 'anticheat']).openapi({ description: '`web`, `server` (`!ban` del juego), `import` (los `banned_user.cfg` viejos), `evasion` (otra cuenta en una máquina baneada) o `anticheat` (cheat conocido detectado por el anticheat)' }),
    server: z.object({ id: z.uuid(), name: z.string() }).nullable().openapi({ description: 'Servidor donde se puso con `!ban`' }),
    created_by: z
      .object({ id: z.uuid().nullable(), alias: z.string().nullable() })
      .nullable()
      .openapi({ description: 'Cuenta de la web (`id`) o admin del juego (solo `alias`, el nombre que tenía)' }),
    lifted: z
      .object({
        at: z.string(),
        reason: z.string().nullable(),
        by: z.object({ id: z.uuid().nullable(), alias: z.string().nullable() }).nullable(),
        replaced_by: z.uuid().nullable().openapi({ description: 'Baneo nuevo que lo reemplazó' }),
      })
      .nullable()
      .openapi({ description: 'Si se levantó: cuándo, por qué y quién' }),
  })
  .openapi('Ban');

const filters = {
  status: z.enum(['active', 'expired', 'lifted']).optional().openapi({ description: 'Activos, vencidos o levantados' }),
  source: z.enum(['web', 'server', 'import', 'evasion', 'anticheat']).optional(),
  game: gameFilter('Solo los que valen en este juego: los suyos y los de todos los juegos (replanteo 183)'),
};

export const BanQuery = listQuery(['created_at', 'expires_at'], { sort: 'created_at', order: 'desc' }).extend({
  ...filters,
  q: z.string().max(60).optional().openapi({
    description: 'Busca en el nick y el motivo, y en el SteamID de los baneos sin ficha (moderadores y admins: en todos)',
  }),
  server: z.uuid().optional().openapi({ description: 'Solo los puestos en este servidor' }),
});
export const BanList = Envelope(Ban).openapi('BanList');

export const PlayerBanQuery = listQuery(['created_at', 'expires_at'], { sort: 'created_at', order: 'desc' }).extend(filters);

export const BanIdParam = z.object({ id: z.uuid().openapi({ param: { name: 'id', in: 'path' } }) });

export const BanCreate = z
  .object({
    player_id: z.uuid().optional().openapi({ description: 'Ficha a banear: todos sus SteamID y los que sume después. Sin SteamID también (replanteo 147): no puede buscar partida, y el baneo les llega a los servidores cuando vincule uno' }),
    steam_id: z.string().regex(STEAM64, 'SteamID64 inválido').optional().openapi({
      description: 'SteamID64 sin ficha. Si tiene ficha, se banea la ficha',
    }),
    reason_code: reasonCode.optional(),
    description: description.optional(),
    expires_at: z.iso.datetime({ offset: true }).optional().openapi({ description: 'Vencimiento, futuro' }),
    permanent: z.literal(true).optional().openapi({ description: 'Sin vencimiento. Solo un admin' }),
    minutes: supportMinutes.optional(),
    game: Game.nullable().optional().openapi({ description: 'Dónde vale (replanteo 183). `null`: en todos los juegos. Sin el campo, `v34`' }),
  })
  .superRefine((v, ctx) => {
    if ((v.player_id === undefined) === (v.steam_id === undefined))
      ctx.addIssue({ code: 'custom', path: ['player_id'], message: 'Elige una ficha (`player_id`) o un SteamID (`steam_id`), uno de los dos' });
    if ([v.expires_at, v.permanent, v.minutes].filter((x) => x !== undefined).length !== 1)
      ctx.addIssue({ code: 'custom', path: ['expires_at'], message: 'Elige un vencimiento (`expires_at`), `minutes` o `permanent`, uno solo' });
    // Al menos un motivo. La base vuelve a validar y, con `other`, pide la descripción (replanteo 170).
    if (v.reason_code === undefined && (v.description === undefined || v.description === ''))
      ctx.addIssue({ code: 'custom', path: ['reason_code'], message: 'Elige un motivo o escribe una descripción' });
    if (v.reason_code === 'other' && (v.description === undefined || v.description === ''))
      ctx.addIssue({ code: 'custom', path: ['description'], message: 'Con "Otros" la descripción es obligatoria' });
  })
  .openapi('BanCreate');

export const BanPatch = z
  .object({
    reason_code: reasonCode.optional(),
    description: description.optional(),
    expires_at: z.iso.datetime({ offset: true }).optional().openapi({ description: 'Nuevo vencimiento, futuro' }),
    permanent: z.literal(true).optional().openapi({ description: 'Sin vencimiento. Solo un admin' }),
    minutes: supportMinutes.optional().openapi({
      description: 'Nuevo vencimiento en minutos desde ahora. El del soporte no pasa del máximo de `/admin/bans/limits` desde que se puso (replanteos 117 y 121)',
    }),
  })
  .superRefine((v, ctx) => {
    if (v.reason_code === undefined && v.description === undefined && v.expires_at === undefined
      && v.permanent === undefined && v.minutes === undefined)
      ctx.addIssue({ code: 'custom', path: ['reason_code'], message: 'No hay nada que cambiar' });
    if ([v.expires_at, v.permanent, v.minutes].filter((x) => x !== undefined).length > 1)
      ctx.addIssue({ code: 'custom', path: ['expires_at'], message: 'Elige un vencimiento, `minutes` o `permanent`, uno solo' });
    if (v.reason_code === 'other' && v.description === '')
      ctx.addIssue({ code: 'custom', path: ['description'], message: 'Con "Otros" la descripción es obligatoria' });
  })
  .openapi('BanPatch');

export const BanLift = z.object({ reason: liftReason.openapi({ description: 'Por qué se levanta' }) }).openapi('BanLift');

// ---------- Soporte (replanteo 117) ----------

export const SupportQuotaQuery = z
  .object({
    player_id: z.uuid().optional().openapi({ description: 'Ficha' }),
    steam_id: z.string().regex(STEAM64, 'SteamID64 inválido').optional().openapi({ description: 'SteamID64 sin ficha' }),
    game: gameFilter('Si ya está baneado en este juego (`banned`). Sin esto, en cualquiera. El cupo se cuenta siempre por jugador'),
  })
  .superRefine((v, ctx) => {
    if ((v.player_id === undefined) === (v.steam_id === undefined))
      ctx.addIssue({ code: 'custom', path: ['player_id'], message: 'Elige una ficha (`player_id`) o un SteamID (`steam_id`), uno de los dos' });
  });
export const SupportQuota = z
  .object({
    used: z.number().int().openapi({ description: 'Baneos de soporte en los últimos `window_days` días (los levantados también cuentan)' }),
    max: z.number().int().openapi({ description: 'Baneos de soporte por jugador en la ventana (replanteo 121)' }),
    remaining: z.number().int(),
    window_days: z.number().int().openapi({ description: 'Días de la ventana (replanteo 121)' }),
    max_minutes: z.number().int().openapi({ description: 'Minutos máximos de un baneo del soporte (replanteo 121)' }),
    banned: z.boolean().openapi({ description: 'Si ya tiene un baneo activo (de quien sea): el soporte no lo puede banear' }),
    banned_until: z.string().nullable().openapi({ description: 'Hasta cuándo, si está baneado. `null` también si es permanente' }),
    permanent: z.boolean(),
  })
  .openapi('SupportQuota');

// ---------- Límites del soporte (replanteo 121) ----------

export const BanLimitsInput = z
  .object({
    max_minutes: z.number().int().min(1, 'De 1 a 1440 minutos').max(BAN_LIMIT_MAX_MINUTES, 'De 1 a 1440 minutos').openapi({
      description: 'Minutos máximos de un baneo del soporte, desde que se pone',
    }),
    max_bans: z.number().int().min(1, 'De 1 a 20 baneos').max(20, 'De 1 a 20 baneos').openapi({
      description: 'Baneos de soporte por jugador dentro de la ventana',
    }),
    window_days: z.number().int().min(1, 'De 1 a 90 días').max(90, 'De 1 a 90 días').openapi({ description: 'Días de la ventana' }),
  })
  .openapi('BanLimitsInput');
export const BanLimits = BanLimitsInput.extend({
  updated_at: z.string().nullable().openapi({ description: 'Último cambio. `null`: nunca se cambiaron (los valores de la 121)' }),
  updated_by: z.object({ id: z.uuid(), alias: z.string().nullable() }).nullable().openapi({ description: 'Quién los cambió por última vez' }),
}).openapi('BanLimits');

export const SUPPORT_ACTIONS = ['ban', 'ban_update', 'ban_lift', 'clip_reprocess', 'clip_approve', 'clip_reject', 'photo_remove', 'logo_remove',
  'comment_delete', 'comment_report', 'penalty_lift', 'cover_remove', 'tierlist_comment_delete', 'tierlist_report', 'conn_block_lift'] as const; // (replanteo 137) tierlists; (162) bloqueos de KACR
const Ref = z.object({ id: z.uuid(), alias: z.string() });
export const SupportAction = z
  .object({
    id: z.number().int(),
    action: z.enum(SUPPORT_ACTIONS),
    created_at: z.string(),
    actor: Ref.nullable().openapi({ description: 'La ficha de quien lo hizo (null si ya no tiene)' }),
    player: Ref.nullable().openapi({ description: 'El jugador alcanzado, si hay' }),
    team: z.object({ id: z.uuid(), name: z.string() }).nullable().openapi({ description: 'El equipo, en `logo_remove`' }),
    reason: z.string().nullable(),
    target: z.record(z.string(), z.unknown()).openapi({
      description: 'Detalle: `ban_id`, `expires_at`, `clip_id`, `match_id`, `comment_id`, `body` (el comentario), `decision`, las URL de la foto o el logo…',
    }),
  })
  .openapi('SupportAction');
export const SupportActionQuery = listQuery(['created_at'], { sort: 'created_at', order: 'desc' }).extend({
  actor: z.uuid().optional().openapi({ description: 'La cuenta de soporte (su id de usuario)' }),
  action: z.enum(SUPPORT_ACTIONS).optional(),
  from: z.iso.datetime({ offset: true }).optional().openapi({ description: 'Desde (incluido)' }),
  to: z.iso.datetime({ offset: true }).optional().openapi({ description: 'Hasta (sin incluir)' }),
});
export const SupportActionList = Envelope(SupportAction).openapi('SupportActionList');
