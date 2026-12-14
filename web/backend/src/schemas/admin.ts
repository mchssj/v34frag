import { z } from '@hono/zod-openapi';
import { boolParam, Envelope, listQuery } from '../lib/list';
import { Game, gameFilter, GameOrAll } from './servers';
import { VipStatus } from './vip';

const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .optional()
    .transform((v) => (v === '' ? null : v))
    .openapi({ type: ['string', 'null'], description: '`null` o `""` lo borra' });

const force = z
  .boolean()
  .default(false)
  .openapi({ description: 'Guardar aunque el nombre contenga una palabra bloqueada (por un falso positivo)' });

export const Nick = z.string().trim().min(2).max(24).regex(/^[^<>]+$/, 'Sin < ni >');

export const AdminPlayerCreate = z
  .object({
    nick: Nick.openapi({ description: 'Nombre de un jugador sin cuenta. Si se vincula una cuenta, manda su alias' }),
    user_id: z.uuid().nullable().optional().openapi({ description: 'Cuenta a vincular (su alias pasa a ser el nombre)' }),
    privacy: z.enum(['public', 'private']).optional(),
    bio: optText(500),
    achievements: optText(500),
    team_history: optText(500),
    force,
  })
  .openapi('AdminPlayerCreate');

export const AdminPlayerPatch = z
  .object({
    nick: Nick.optional().openapi({ description: 'Solo en jugadores sin cuenta: en los vinculados manda el alias' }),
    user_id: z.uuid().nullable().optional().openapi({ description: 'Vincular (`uuid`) o desvincular (`null`) una cuenta' }),
    privacy: z.enum(['public', 'private']).optional(),
    bio: optText(500),
    achievements: optText(500),
    team_history: optText(500),
    force,
  })
  .refine((o) => Object.entries(o).some(([k, v]) => k !== 'force' && v !== undefined), { message: 'No hay nada para actualizar.' })
  .openapi('AdminPlayerPatch');

export const AdminPlayer = z
  .object({
    id: z.uuid(),
    nick: z.string(),
    user_id: z.uuid().nullable(),
    steam_id: z.string().nullable(),
    photo_url: z.string().nullable(),
    privacy: z.string(),
    bio: z.string().nullable(),
    achievements: z.string().nullable(),
    team_history: z.string().nullable(),
  })
  .openapi('AdminPlayer');

// (replanteo 79) Ya no lleva emoji: una definición manual y, si hace falta, su título (el nombre del torneo).
export { MedalGrant as MedalBody } from './medals';

export const SteamUnlinked = z
  .object({ steam_id: z.string(), last_nick: z.string().nullable(), matches: z.number().int(), last_played: z.string().nullable() })
  .openapi('SteamUnlinked');

// IPs de una ficha (replanteo 38, plan docs/bitacora/2026-10-29-ips-jugadores). Solo admin.
export const PlayerIp = z
  .object({
    ip: z.string(),
    steam_id: z.string().openapi({ description: 'SteamID64 de la ficha desde el que entró' }),
    first_seen_at: z.string(),
    last_seen_at: z.string(),
    times: z.number().int().openapi({ description: 'Veces que entró al servidor con ese SteamID desde esa IP' }),
    last_nick: z.string().nullable().openapi({ description: 'Nick con el que entró la última vez' }),
    others: z.array(z.object({ id: z.uuid(), alias: z.string() })).openapi({ description: 'Otras fichas que entraron desde la misma IP' }),
    others_unlinked: z.number().int().openapi({ description: 'SteamID sin ficha que entraron desde la misma IP' }),
  })
  .openapi('PlayerIp');
export const PlayerIpList = z.object({ items: z.array(PlayerIp) }).openapi('PlayerIpList');

export const SteamLinkBody = z
  .object({
    steam_id: z.string().trim().min(1).max(120).openapi({ description: 'SteamID64, STEAM_0:X:Y o link del perfil' }),
    player_id: z.uuid().nullable().openapi({ description: '`null` desvincula ese SteamID de su jugador' }),
  })
  .openapi('SteamLinkBody');

export const AdminUser = z
  .object({
    id: z.uuid(),
    alias: z.string(),
    role: z.string(),
    alias_changed_at: z.string().nullable(),
    player_id: z.uuid().nullable(),
    steam_id: z.string().nullable(),
    vip: VipStatus.nullable().openapi({ description: '`null` si nunca fue VIP' }),
    streamer: z.boolean().openapi({ description: 'Tiene la marca de streamer del HUD' }),
  })
  .openapi('AdminUser');

export const AdminAliasBody = z
  .object({ alias: Nick, force })
  .openapi('AdminAliasBody');

export const BlockedWord = z
  .object({ id: z.uuid(), word: z.string().openapi({ description: 'Normalizada: minúsculas, sin tildes, espacios ni leetspeak' }), created_at: z.string() })
  .openapi('BlockedWord');

export const BlockedWordBody = z.object({ word: z.string().trim().min(2).max(40) }).openapi('BlockedWordBody');

export const BlockedHit = z
  .object({
    kind: z.enum(['alias', 'player', 'team']).openapi({ description: '`alias` de una cuenta, `player` sin cuenta o `team` (nombre o sigla)' }),
    id: z.uuid().openapi({ description: 'Id del usuario, del jugador o del equipo' }),
    name: z.string(),
    word: z.string(),
  })
  .openapi('BlockedHit');

export const AdminTeamCreate = z
  .object({
    name: z.string().trim().min(2).max(40),
    tag: z.string().trim().min(1).max(6).transform((v) => v.toUpperCase()),
    game: Game.default('v34').openapi({ description: 'El juego del equipo: no se cambia después (replanteo 183)' }),
    captain_player_id: z.uuid().optional().openapi({ description: 'Jugador con cuenta: queda como dueño, capitán y primer miembro' }),
    force,
  })
  .openapi('AdminTeamCreate');

const reason = z.string().trim().max(300).optional().openapi({ description: 'Motivo (opcional): lo ve el líder en el aviso y queda en el historial' });

export const AdminTeamPatch = z
  .object({
    name: z.string().trim().min(2).max(40).optional(),
    tag: z.string().trim().min(1).max(6).transform((v) => v.toUpperCase()).optional(),
    captain_player_id: z.uuid().optional().openapi({ description: 'Nuevo líder, del plantel y con cuenta (solo admin)' }),
    force,
    reason,
  })
  .refine((o) => o.name !== undefined || o.tag !== undefined || o.captain_player_id !== undefined, { message: 'No hay nada para actualizar.' })
  .openapi('AdminTeamPatch');

export const MemberBody = z
  .object({ player_id: z.uuid(), role: z.enum(['player', 'sub', 'coach']).default('player'), reason })
  .openapi('MemberBody');

export const RoleBody = z.object({ role: z.enum(['player', 'sub', 'coach']), reason }).openapi('RoleBody');

export const ReasonBody = z.object({ reason }).openapi('ReasonBody');

/** Quitar la foto de perfil (replanteo 117): el motivo es obligatorio y le llega al jugador. */
export const PhotoRemoveBody = z
  .object({ reason: z.string().trim().min(3, 'Escribe el motivo (3 caracteres o más)').max(300).openapi({ description: 'Le llega al jugador en el aviso' }) })
  .openapi('PhotoRemoveBody');

export const AdminTeamQuery = listQuery(['name', 'last_change', 'members'], { sort: 'name', order: 'asc' }).extend({
  q: z.string().max(60).optional().openapi({ description: 'Busca en el nombre, la sigla y los jugadores del plantel' }),
  game: gameFilter(),
  filter: z.enum(['blocked', 'incomplete', 'no_leader', 'in_event', 'reported', 'draft']).optional().openapi({
    description:
      '`blocked`: nombre o sigla con una palabra bloqueada; `incomplete`: menos de 5 jugadores o suplentes; `no_leader`: sin líder; ' +
      '`in_event`: inscrito en un torneo abierto o en curso; `reported`: con reportes de nombre abiertos; `draft`: equipos de un draft de capitanes. Sin `draft` ni `reported`, la lista ' +
      'trae solo los equipos oficiales (replanteo 175: los de draft llenaban la lista)',
  }),
});

export const AdminTeamRow = z
  .object({
    id: z.uuid(),
    game: Game,
    name: z.string(),
    tag: z.string().nullable(),
    logo_url: z.string().nullable(),
    founded_at: z.string().nullable(),
    captain: z.object({ player_id: z.uuid(), alias: z.string() }).nullable(),
    members: z.number().int(),
    players: z.number().int().openapi({ description: 'Jugadores y suplentes (sin el coach)' }),
    events_active: z.number().int().openapi({ description: 'Torneos abiertos o en curso en los que está inscrito' }),
    blocked: z.boolean().openapi({ description: 'El nombre o la sigla tiene una palabra bloqueada' }),
    last_change_at: z.string().nullable(),
    kind: z.enum(['official', 'draft']).openapi({ description: '`draft`: lo armó un draft de capitanes (replanteo 173)' }),
    name_reports_open: z.number().int().openapi({ description: 'Reportes de nombre sin resolver' }),
  })
  .openapi('AdminTeamRow');
export const AdminTeamList = Envelope(AdminTeamRow).openapi('AdminTeamList');

export const TeamAuditEntry = z
  .object({
    id: z.number().int(),
    at: z.string(),
    actor: z.object({ user_id: z.uuid().nullable(), alias: z.string().nullable() }),
    actor_role: z.enum(['team', 'support', 'moderator', 'admin', 'system']),
    action: z.string().openapi({
      description: '`created`, `renamed`, `logo_changed`, `logo_removed`, `captain_changed`, `member_added`, `member_removed`, `member_left`, `role_changed` o `dissolved`',
    }),
    data: z.record(z.string(), z.unknown()).openapi({ description: 'Detalle: nombres de antes y después, jugador, rol…' }),
    reason: z.string().nullable(),
  })
  .openapi('TeamAuditEntry');
export const TeamAuditQuery = listQuery(['at'], { sort: 'at', order: 'desc' });
export const TeamAuditList = Envelope(TeamAuditEntry).openapi('TeamAuditList');

export const RankingConfig = z
  .object({
    win_official: z.number().int().min(0).max(1000).openapi({ description: 'Puntos por partida de torneo ganada' }),
    win_pcw: z.number().int().min(0).max(1000).openapi({ description: 'Puntos por PCW ganada (jugada como el equipo)' }),
  })
  .openapi('RankingConfig');

export const IdParam = z.object({ id: z.uuid().openapi({ param: { name: 'id', in: 'path' } }) });
export const TeamPlayerParam = IdParam.extend({ playerId: z.uuid().openapi({ param: { name: 'playerId', in: 'path' } }) });

// ---------- listados ----------

export const SteamUnlinkedQuery = listQuery(['last_played', 'matches', 'last_nick'], { sort: 'last_played', order: 'desc' }).extend({
  q: z.string().max(60).optional().openapi({ description: 'Busca en el último nombre y en el SteamID' }),
});
export const SteamUnlinkedList = Envelope(SteamUnlinked).openapi('SteamUnlinkedList');

export const AdminAccountStatus = z
  .object({
    confirmed: z.boolean().openapi({ description: 'Confirmó su correo' }),
    last_sign_in_at: z.string().nullable(),
    email: z.string().nullable().openapi({ description: 'Correo de la cuenta, solo lectura. Dato personal: solo admin' }),
  })
  .openapi('AdminAccountStatus');
export const AdminRandomPassword = z
  .object({
    password: z.string().openapi({ description: 'Se muestra una sola vez: no se guarda en ningún lado' }),
    sessions_closed: z.boolean().openapi({ description: 'Si se cerraron las sesiones que tenía abiertas' }),
  })
  .openapi('AdminRandomPassword');

export const AdminUserQuery = listQuery(['alias', 'role'], { sort: 'alias', order: 'asc' }).extend({
  q: z.string().max(60).optional().openapi({ description: 'Busca en el alias' }),
  role: z.enum(['user', 'organizer', 'support', 'moderator', 'admin']).optional(),
  has_player: boolParam('Con o sin jugador vinculado'),
  has_steam: boolParam('Con o sin SteamID vinculado'),
  streamer: boolParam('Con o sin la marca de streamer del HUD'),
});
export const AdminUserList = Envelope(AdminUser).openapi('AdminUserList');

export const BlockedWordQuery = listQuery(['word', 'created_at'], { sort: 'word', order: 'asc' }).extend({
  q: z.string().max(40).optional(),
});
export const BlockedWordList = Envelope(BlockedWord).openapi('BlockedWordList');

export const BlockedHitQuery = listQuery(['kind', 'name'], { sort: 'kind', order: 'asc' }).extend({
  kind: z.enum(['alias', 'player', 'team']).optional(),
});
export const BlockedHitList = Envelope(BlockedHit).openapi('BlockedHitList');


// ---------- correos temporales bloqueados (replanteo 148, docs/bitacora/2026-11-26-correos-bloqueados) ----------

export const EmailDomain = z
  .object({
    domain: z.string().openapi({ description: 'En minúsculas. Bloquearlo bloquea también sus subdominios' }),
    source: z.enum(['lista', 'admin']).openapi({ description: '`lista`: la lista pública de correos temporales. `admin`: lo agregó un admin' }),
    blocked: z.boolean().openapi({ description: '`false`: un admin lo sacó de la lista pública (excepción)' }),
    reason: z.string().nullable(),
    created_at: z.string(),
    updated_at: z.string(),
  })
  .openapi('EmailDomain');

export const EmailDomainBody = z
  .object({
    domain: z.string().trim().min(3).max(260).openapi({ description: 'Dominio (`anonmart.com`); también acepta `@anonmart.com` o un correo' }),
    reason: z.string().trim().max(200).optional(),
  })
  .openapi('EmailDomainBody');

export const EmailDomainParam = z.object({
  domain: z.string().trim().min(3).max(253).openapi({ param: { name: 'domain', in: 'path' }, example: 'anonmart.com' }),
});

export const EmailDomainUnblocked = z
  .object({
    domain: z.string(),
    removed: z.boolean().openapi({ description: '`true`: era de un admin y se borró. `false`: era de la lista y queda como excepción' }),
  })
  .openapi('EmailDomainUnblocked');

export const EmailDomainQuery = listQuery(['domain', 'updated_at'], { sort: 'domain', order: 'asc' }).extend({
  q: z.string().max(253).optional().openapi({ description: 'Parte del dominio' }),
  source: z.enum(['lista', 'admin']).optional(),
  blocked: boolParam('`true`: bloqueados. `false`: excepciones'),
});
export const EmailDomainList = Envelope(EmailDomain).openapi('EmailDomainList');

export const EmailDomainAccount = z
  .object({
    user_id: z.uuid(),
    email: z.string(),
    alias: z.string().nullable(),
    domain: z.string(),
    created_at: z.string(),
    confirmed: z.boolean().openapi({ description: 'Confirmó el correo' }),
    player_id: z.uuid().nullable(),
    banned: z.boolean().openapi({ description: 'Su ficha tiene un baneo activo' }),
  })
  .openapi('EmailDomainAccount');
export const EmailDomainAccountQuery = listQuery(['created_at', 'email'], { sort: 'created_at', order: 'desc' });
export const EmailDomainAccountList = Envelope(EmailDomainAccount).openapi('EmailDomainAccountList');

// ---------- baneo por IP (replanteo 149, docs/bitacora/2026-11-26-baneo-por-ip) ----------

const Other = z.object({ player_id: z.uuid().nullable(), alias: z.string().nullable() });

export const IpCandidate = z
  .object({
    ip: z.string(),
    sources: z.array(z.enum(['servidor', 'web'])).openapi({ description: 'Dónde se vio: en los servidores (por sus SteamID) o en la web' }),
    first_seen_at: z.string(),
    last_seen_at: z.string(),
    others: z.array(Other).openapi({ description: 'Otras fichas o cuentas que usaron la misma IP' }),
    banned: z.boolean().openapi({ description: 'Ya está baneada (sola o dentro de un rango)' }),
    vpn: z.enum(['vpn', 'datacenter', 'relevo']).nullable().openapi({ description: '(replanteo 165) Cae en una lista de VPN, datacenters o relevos de privacidad' }),
  })
  .openapi('IpCandidate');
export const IpCandidateQuery = listQuery(['last_seen_at'], { sort: 'last_seen_at', order: 'desc' }).extend({
  player_id: z.uuid().optional(),
  user_id: z.uuid().optional().openapi({ description: 'Para una cuenta sin ficha' }),
});
export const IpCandidateList = Envelope(IpCandidate).openapi('IpCandidateList');

export const IpRangeAccount = z
  .object({
    player_id: z.uuid().nullable(),
    user_id: z.uuid().nullable().openapi({ description: 'La cuenta (para exceptuar una cuenta sin ficha)' }),
    alias: z.string().nullable(),
    sources: z.array(z.enum(['servidor', 'web'])),
    ips: z.number().int().openapi({ description: 'Cuántas IPs distintas del rango usó' }),
    last_seen_at: z.string(),
    banned: z.boolean().openapi({ description: 'Su ficha tiene un baneo activo' }),
  })
  .openapi('IpRangeAccount');
export const IpRangeAccountQuery = listQuery(['last_seen_at'], { sort: 'last_seen_at', order: 'desc' }).extend({
  range: z.string().trim().min(3).max(60).openapi({ description: 'IP o rango (`181.45.0.0/16`, `181.45.10.0/24`)' }),
});
export const IpRangeAccountList = Envelope(IpRangeAccount).openapi('IpRangeAccountList');

export const BanIp = z
  .object({
    id: z.uuid(),
    ip: z.string().openapi({ description: 'IP suelta (`1.2.3.4`) o rango (`1.2.3.0/24`)' }),
    expires_at: z.string().nullable().openapi({ description: 'null = permanente (replanteo 153)' }),
    created_at: z.string(),
    created_by_alias: z.string().nullable(),
    active: z.boolean(),
    exceptions: z
      .array(z.object({ id: z.uuid(), player_id: z.uuid().nullable(), user_id: z.uuid().nullable(), alias: z.string().nullable() }))
      .openapi({ description: 'Fichas o cuentas que siguen buscando partida desde esta IP o rango (replanteo 150)' }),
  })
  .openapi('BanIp');
export const BanIpQuery = listQuery(['created_at'], { sort: 'created_at', order: 'asc' });
// Baneos por IP sin ficha: los !banip de los servidores (replanteo 151).
export const LooseBanIp = z
  .object({
    id: z.uuid(),
    game: GameOrAll,
    ip: z.string(),
    reason: z.string().nullable(),
    expires_at: z.string().nullable().openapi({ description: 'null = permanente' }),
    created_at: z.string(),
    created_by_name: z.string().nullable(),
    server_name: z.string().nullable(),
    active: z.boolean(),
    exceptions: z.array(z.object({ id: z.uuid(), player_id: z.uuid().nullable(), user_id: z.uuid().nullable(), alias: z.string().nullable() })),
  })
  .openapi('LooseBanIp');
export const LooseBanIpQuery = listQuery(['created_at'], { sort: 'created_at', order: 'desc' }).extend({
  game: gameFilter('Solo las que valen en este juego: las suyas y las de todos los juegos (replanteo 183)'),
});
export const LooseBanIpList = Envelope(LooseBanIp).openapi('LooseBanIpList');
// Banear una IP o rango sin ficha desde la web (replanteo 152): como mucho 30 días.
export const LooseBanIpBody = z
  .object({
    ip: z.string().trim().min(3).max(60).openapi({ description: 'IP o rango (hasta /16 en IPv4 o /32 en IPv6)' }),
    reason: z.string().trim().min(1).max(200),
    game: Game.nullable().optional().openapi({ description: 'Dónde vale (replanteo 183). `null`: en todos los juegos. Sin el campo, `v34`' }),
    minutes: z.number().int().min(0).max(43200).openapi({ description: 'Duración: de 1 minuto a 30 días (43 200); 0 = permanente (replanteo 153)' }),
    except_players: z.array(z.uuid()).max(100).optional().openapi({ description: 'Fichas exceptuadas' }),
    except_users: z.array(z.uuid()).max(100).optional().openapi({ description: 'Cuentas sin ficha exceptuadas' }),
  })
  .openapi('LooseBanIpBody');
export const BanIpList = Envelope(BanIp).openapi('BanIpList');
export const BanIpsBody = z
  .object({
    ips: z.array(z.string().trim().min(3).max(60)).max(20).openapi({
      description: 'Las IPs o rangos que quedan baneados con este baneo (reemplaza la lista). Rangos de hasta /16 en IPv4 o /32 en IPv6',
    }),
  })
  .openapi('BanIpsBody');
export const BanIpsResult = z.object({ count: z.number().int() }).openapi('BanIpsResult');

// Excepciones de los baneos por IP (replanteo 150).
export const BanIpAddBody = z
  .object({
    ip: z.string().trim().min(3).max(60).openapi({ description: 'IP o rango (hasta /16 en IPv4 o /32 en IPv6)' }),
    except_players: z.array(z.uuid()).max(100).optional().openapi({ description: 'Fichas exceptuadas' }),
    except_users: z.array(z.uuid()).max(100).optional().openapi({ description: 'Cuentas sin ficha exceptuadas' }),
    full: z.boolean().optional().openapi({
      description: 'Hasta que venza el baneo (permanente si el baneo lo es). Sin esto, como mucho 30 días (replanteo 153)',
    }),
  })
  .openapi('BanIpAddBody');
export const BanIpExceptionBody = z
  .object({ player_id: z.uuid().optional(), user_id: z.uuid().optional() })
  .refine((v) => (v.player_id === undefined) !== (v.user_id === undefined), { message: 'Una ficha (`player_id`) o una cuenta (`user_id`)' })
  .openapi('BanIpExceptionBody');
export const CreatedId = z.object({ id: z.uuid() }).openapi('CreatedId');

// Bloqueos de KACR por reconexión (replanteo 162, docs/bitacora/2026-11-28-desbloqueo-kacr).
export const CONN_BLOCK_STATUS = ['active', 'lifted', 'expired'] as const;
export const ConnBlock = z
  .object({
    id: z.uuid(),
    server_id: z.uuid(),
    server_name: z.string(),
    ip: z.string().openapi({ description: 'Entera para moderadores y admins; el soporte la ve enmascarada (`181.21.x.x`)' }),
    nick: z.string().nullable(),
    steam_id: z.string().nullable().openapi({ description: 'SteamID64, si ya lo tenía validado al conectar' }),
    blocked_at: z.string(),
    expires_at: z.string(),
    lifted_at: z.string().nullable(),
    lifted_by_name: z.string().nullable(),
    lifted_via: z.enum(['web', 'server']).nullable(),
    status: z.enum(CONN_BLOCK_STATUS),
  })
  .openapi('ConnBlock');
export const ConnBlockQuery = listQuery(['blocked_at', 'expires_at'], { sort: 'blocked_at', order: 'desc' }).extend({
  status: z.enum([...CONN_BLOCK_STATUS, 'all']).default('active').openapi({ description: '`active` (por defecto), `lifted`, `expired` o `all`' }),
  server: z.uuid().optional().openapi({ description: 'Solo los de este servidor' }),
  game: gameFilter('Solo los de los servidores de este juego (replanteo 183)'),
  q: z.string().trim().max(60).optional().openapi({ description: 'Nick, IP o SteamID64' }),
});
export const ConnBlockList = Envelope(ConnBlock).openapi('ConnBlockList');

// Cuánto tarda cada jugador en aceptar la partida (replanteo 169, docs/bitacora/2026-11-29-aceptar-a-mano). Solo admin.
export const ACCEPT_SIGNALS = ['muy_rapido', 'rapido', 'parejo'] as const;
export const AcceptTime = z
  .object({
    user_id: z.uuid(),
    player_id: z.uuid(),
    nick: z.string().nullable(),
    accepts: z.number().int().openapi({ description: 'Partidas que aceptó tocando Aceptar (sin el VIP automático ni los reemplazos)' }),
    median_ms: z.number().int().nullable().openapi({ description: 'Mediana de lo que tardó, desde que se armó la sala' }),
    min_ms: z.number().int().nullable(),
    spread_ms: z.number().int().nullable().openapi({ description: 'Desvío estándar; null con una sola' }),
    fast: z.number().int().openapi({ description: 'Cuántas aceptó en menos de 1,5 s' }),
    too_fast: z.number().int().openapi({ description: 'Cuántas veces tocó Aceptar antes de 800 ms (no se contaron)' }),
    last_at: z.string(),
    signals: z.array(z.enum(ACCEPT_SIGNALS)).openapi({
      description: '`muy_rapido`: alguna antes de 800 ms. `rapido`: mediana bajo 1,5 s (con 3 o más). `parejo`: dispersión bajo 500 ms (con 5 o más)',
    }),
  })
  .openapi('AcceptTime');
export const AcceptTimeQuery = listQuery(['median_ms', 'min_ms', 'spread_ms', 'accepts', 'too_fast', 'last_at'], { sort: 'median_ms', order: 'asc' }).extend({
  days: z.coerce.number().int().refine((d) => [7, 30, 90].includes(d), 'Solo 7, 30 o 90').default(30).openapi({ description: 'Período: 7, 30 (por defecto) o 90 días' }),
  signals: boolParam('Solo los que tienen alguna señal'),
  q: z.string().trim().max(60).optional().openapi({ description: 'Nick o SteamID64' }),
  game: gameFilter('Solo las salas de este juego (replanteo 186). Sin esto, las de todos'),
});
export const AcceptTimeList = Envelope(AcceptTime).openapi('AcceptTimeList');
