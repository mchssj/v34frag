import { z } from '@hono/zod-openapi';
import { boolParam, Envelope, listQuery } from '../lib/list';
import { TeamRef } from './players';
import { Game, gameFilter } from './servers';

export const RosterRole = z.enum(['player', 'sub', 'coach']).openapi({ description: '`player` (activo), `sub` (suplente) o `coach`' });

export const TeamListQuery = listQuery(['name', 'members'], { sort: 'name', order: 'asc' }).extend({
  kind: z.enum(['official', 'pcw']).default('official').openapi({ description: '`official` (por defecto) o `pcw`' }),
  q: z.string().max(60).optional().openapi({ description: 'Busca en el nombre y la sigla, sin distinguir mayúsculas ni tildes' }),
  game: gameFilter(),
  has_space: boolParam('`true`: equipos oficiales con lugar (menos miembros que el máximo que fija el admin)'),
  looking_for: z
    .string()
    .regex(/^(player|sub|coach)(,(player|sub|coach))*$/, 'Valores separados por coma: player, sub o coach.')
    .transform((v) => [...new Set(v.split(','))] as ('player' | 'sub' | 'coach')[])
    .optional()
    .openapi({ type: 'string', example: 'player,sub', description: 'Equipos que buscan alguno de estos puestos (`player`, `sub`, `coach`, separados por coma)' }),
});

const PlayerRef = z
  .object({ player_id: z.uuid(), alias: z.string() })
  .openapi('PlayerRef');

export const TeamSummary = z
  .object({
    id: z.uuid(),
    game: Game,
    name: z.string(),
    tag: z.string().nullable(),
    kind: z.enum(['official', 'pcw', 'draft']).openapi({ description: '`draft`: un equipo armado en un draft de capitanes (replanteo 175)' }),
    captain: PlayerRef.nullable().openapi({ description: 'null si el capitán no tiene jugador vinculado' }),
    members: z.number().int().openapi({ description: 'Miembros actuales (activos, suplentes y coach)' }),
    max_members: z.number().int().nullable().openapi({ description: 'Máximo de miembros de un equipo oficial (lo fija el admin; 10 por defecto); null en los bandos de PCW' }),
    plays_as: z.uuid().nullable().openapi({ description: 'Bandos de PCW: equipo oficial con el que juega (suma al ranking)' }),
    logo_url: z.string().nullable().openapi({ description: 'Logo; null: se muestra la sigla' }),
    looking_for: z.array(RosterRole).openapi({ description: 'Qué busca el equipo. Vacío si no busca o si el plantel está lleno' }),
  })
  .openapi('TeamSummary');

export const TeamList = Envelope(TeamSummary).openapi('TeamList');

export const RosterEntry = z
  .object({
    player_id: z.uuid(),
    alias: z.string(),
    photo_url: z.string().nullable(),
    has_steam: z.boolean(),
    elo: z.number().int().nullable(),
    level: z.number().int().nullable(),
    role: z.string().openapi({ description: '`player`, `sub` o `coach`' }),
    game_role: z.string().nullable().openapi({
      description:
        'Puesto que el jugador eligió en su perfil (`AWPer`, `Rifler`, `IGL`, `Support`, `Entry fragger`, `Lurker` u `Otro`). ' +
        'Se puede repetir en un equipo. null si no eligió o si su perfil es privado',
    }),
    is_captain: z.boolean(),
    joined_at: z.string().nullable(),
    left_at: z.string().nullable(),
  })
  .openapi('RosterEntry');

export const MemberQuery = listQuery(['alias', 'joined_at', 'left_at', 'elo'], { sort: 'alias', order: 'asc' }).extend({
  active: boolParam('`true` el plantel actual; `false` los ex integrantes'),
  role: z.enum(['player', 'sub', 'coach']).optional(),
});
export const MemberList = Envelope(RosterEntry).openapi('MemberList');

export const Record_ = z
  .object({
    official: z.object({ played: z.number().int(), won: z.number().int(), lost: z.number().int(), points: z.number().int() }),
    pcw: z.object({ played: z.number().int(), won: z.number().int(), lost: z.number().int(), points: z.number().int() }),
    events_played: z.number().int().openapi({ description: 'Torneos en curso o terminados en los que estuvo inscrito' }),
  })
  .openapi('TeamRecord');

export const EligibleMode = z
  .object({
    code: z.string().openapi({ example: '5v5' }),
    name: z.string(),
    players_per_team: z.number().int(),
    missing: z.number().int().openapi({ description: 'Jugadores que le faltan al equipo para ese modo; 0 = apto' }),
  })
  .openapi('EligibleMode');

export const TeamDetail = TeamSummary.extend({
  founded_at: z.string().nullable().openapi({ description: 'Cuándo se creó. En los equipos anteriores a las solicitudes, el ingreso más antiguo del plantel' }),
  record: Record_.nullable().openapi({ description: 'Récord del ranking (solo equipos oficiales)' }),
  dissolved_at: z.string().nullable().openapi({
    description: 'Equipo disuelto (archivado): conserva su historial, pero no sale en los listados ni en el ranking. null si sigue activo',
  }),
  name_changed_at: z.string().nullable().openapi({ description: 'Último cambio de nombre o sigla del capitán (los del admin no cuentan)' }),
  next_name_change_at: z.string().nullable().openapi({
    description: 'Desde cuándo el capitán puede volver a cambiar el nombre o la sigla (30 días después del último). null: ya puede',
  }),
  eligible_modes: z.array(EligibleMode).openapi({
    description: 'Para qué modos alcanza el plantel: cuentan los miembros activos jugadores o suplentes (el coach no). Solo equipos oficiales; vacío en los bandos de PCW',
  }),
  viewer: z
    .object({ is_captain: z.boolean(), is_member: z.boolean(), is_admin: z.boolean() })
    .nullable()
    .openapi({ description: 'Qué puede hacer quien consulta (null sin sesión)' }),
  draft_event: z
    .object({ id: z.uuid(), name: z.string() })
    .nullable()
    .openapi({ description: 'Equipo armado en el draft de capitanes de este torneo: no se pide entrar ni tiene ranking (replanteo 173). null en los demás' }),
}).openapi('TeamDetail', {
  description: 'El plantel y los ex integrantes van en /teams/{id}/members; las partidas, en /matches?team={id}',
});

export const Invite = z
  .object({
    id: z.uuid(),
    kind: z.enum(['invite', 'request']).openapi({ description: '`invite`: el capitán invitó; `request`: el jugador pidió entrar' }),
    status: z.string(),
    team: TeamRef,
    player: z.object({
      id: z.uuid(),
      alias: z.string(),
      photo_url: z.string().nullable(),
      elo: z.number().int().nullable(),
      level: z.number().int().nullable(),
    }),
    role: RosterRole.openapi({ description: 'Estado con el que entra al aceptar. Un pedido entra como `player`' }),
    message: z.string().nullable().openapi({ description: 'Mensaje de quien invita o pide entrar' }),
    invited_by: z
      .object({ player_id: z.uuid(), alias: z.string() })
      .nullable()
      .openapi({ description: 'Quién invitó (capitán o admin). null en los pedidos o si quien invitó no tiene ficha' }),
    created_at: z.string(),
    expires_at: z.string(),
  })
  .openapi('Invite');

export const InviteQuery = listQuery(['created_at', 'expires_at'], { sort: 'created_at', order: 'desc' }).extend({
  kind: z.enum(['invite', 'request']).optional().openapi({ description: '`invite` (invitaciones del capitán) o `request` (pedidos para entrar)' }),
  team: z.uuid().optional(),
});
export const InviteList = Envelope(Invite).openapi('InviteList');

export const InviteBody = z
  .object({
    player_id: z.uuid().optional(),
    alias: z.string().trim().min(2).max(24).optional(),
    role: RosterRole.default('player').openapi({ description: 'Estado con el que entra al aceptar (por defecto `player`)' }),
    message: z.string().trim().max(200).optional().openapi({ description: 'Mensaje opcional, hasta 200 caracteres' }),
  })
  .refine((b) => !!b.player_id !== !!b.alias, { message: 'Manda `player_id` o `alias` (uno solo).' })
  .openapi('InviteBody');

export const JoinRequestBody = z
  .object({ message: z.string().trim().max(200).optional().openapi({ description: 'Mensaje opcional para el capitán, hasta 200 caracteres' }) })
  .openapi('JoinRequestBody');

export const MemberRoleBody = z.object({ role: RosterRole }).openapi('MemberRoleBody');

export const TeamPatch = z
  .object({
    looking_for: z.array(RosterRole).max(3).optional().openapi({ description: 'Qué busca el equipo; `[]`: no busca' }),
    // (E11) Mismas reglas que la solicitud de equipo nuevo.
    name: z.string().trim().min(2).max(40).optional().openapi({ example: 'Titanes', description: 'Nombre: de 2 a 40 caracteres' }),
    tag: z
      .string()
      .trim()
      .min(1)
      .max(6)
      .transform((v) => v.toUpperCase())
      .optional()
      .openapi({ example: 'TIT', description: 'Sigla: de 1 a 6 caracteres (se guarda en mayúsculas)' }),
  })
  .refine((o) => Object.values(o).some((v) => v !== undefined), { message: 'No hay nada para actualizar.' })
  .openapi('TeamPatch');

export const ImageFile = (description: string) =>
  z
    .custom<File>((v) => typeof File !== 'undefined' && v instanceof File, { message: 'Falta el archivo (campo "file").' })
    .openapi({ type: 'string', format: 'binary', description });

export const LOGO_HELP = 'JPEG, PNG o WebP de hasta 2 MB, cuadrado, entre 128×128 y 1024×1024 (el frontend lo recorta antes de subirlo).';
export const LogoUpload = z.object({ file: ImageFile(LOGO_HELP) }).openapi('LogoUpload');
export const LogoResult = z.object({ logo_url: z.string() }).openapi('LogoResult');

export const TeamEventResult = z.enum(['champion', 'runner_up', 'semifinal', 'quarterfinal', 'groups', 'eliminated', 'in_progress', 'registered']);

export const TeamEvent = z
  .object({
    event: z.object({
      id: z.uuid(),
      name: z.string(),
      template: z.string(),
      status: z.string(),
      starts_on: z.string().nullable(),
      ends_on: z.string().nullable(),
    }),
    result: TeamEventResult.openapi({
      description:
        '`champion`, `runner_up` (perdió la final o la gran final), `semifinal` (perdió una semifinal, el 3.er puesto o la final del lower), ' +
        '`quarterfinal`, `groups` (no pasó de grupos o del suizo), `eliminated` (otra eliminación), `in_progress` (sigue en carrera) o ' +
        '`registered` (inscripciones abiertas)',
    }),
    place: z.number().int().nullable().openapi({ description: '1, 2, 3 (4 si perdió el 3.er puesto) o 5 (cuartos). null en el resto' }),
    played: z.number().int(),
    won: z.number().int(),
    lost: z.number().int(),
  })
  .openapi('TeamEvent');
export const TeamEventQuery = listQuery(['starts_on'], { sort: 'starts_on', order: 'desc' });
export const TeamEventList = Envelope(TeamEvent).openapi('TeamEventList');

export const MyTeam = z
  .object({
    id: z.uuid(),
    game: Game,
    name: z.string(),
    tag: z.string().nullable(),
    logo_url: z.string().nullable(),
    my_role: z.enum(['leader', 'player', 'sub', 'coach']).openapi({ description: '`leader` si es el capitán; si no, su estado en el roster' }),
    is_primary: z.boolean().openapi({ description: 'Su equipo principal en ese juego: el que marcó o, si no marcó ninguno, el más antiguo. Es el primero de los de su juego' }),
  })
  .openapi('MyTeam');

// (replanteo 173) Los equipos de draft donde juega: no están en Mis equipos (no se inscriben ni buscan jugadores).
export const MyDraftTeam = z
  .object({
    id: z.uuid(),
    name: z.string(),
    tag: z.string().nullable(),
    logo_url: z.string().nullable(),
    my_role: z.enum(['leader', 'player', 'sub']).openapi({ description: '`leader` si es el capitán; `sub` si entró de suplente' }),
    event: z.object({ id: z.uuid(), name: z.string(), status: z.enum(['registration', 'in_progress', 'finished', 'cancelled']) }),
  })
  .openapi('MyDraftTeam');
export const MyDraftTeamQuery = listQuery(['created_at'], { sort: 'created_at', order: 'desc' }, 50).extend({
  current: boolParam('`true` (por defecto): solo los de torneos en inscripción o en curso; `false`: todos'),
});
export const MyDraftTeamList = Envelope(MyDraftTeam).openapi('MyDraftTeamList');

export const PrimaryTeamBody = z
  .object({
    team_id: z.uuid().nullable().openapi({ description: 'Un equipo oficial en el que está. `null` vuelve al más antiguo' }),
    game: Game.default('v34').openapi({ description: 'Solo con `team_id: null`: de qué juego se quita (replanteo 183)' }),
  })
  .openapi('PrimaryTeamBody');

export const TeamConfig = z
  .object({
    max_members: z.number().int().min(2).max(30).openapi({ description: 'Máximo de miembros de un equipo oficial' }),
    max_led: z.number().int().min(1).max(10).openapi({ description: 'De cuántos equipos oficiales activos puede ser capitán una persona (1 por defecto)' }),
    rename_days: z.number().int().min(0).max(365).openapi({ description: 'Días entre cambios de nombre o sigla del capitán (0 = sin espera; 30 por defecto). Replanteo 68' }),
  })
  .openapi('TeamConfig');

export const CaptainBody = z.object({ player_id: z.uuid() }).openapi('CaptainBody');

export const Created = z.object({ id: z.uuid() }).openapi('Created');

export const TeamParam = z.object({ id: z.uuid().openapi({ param: { name: 'id', in: 'path' } }) });
export const TeamPlayerParam = TeamParam.extend({
  playerId: z.uuid().openapi({ param: { name: 'playerId', in: 'path' } }),
});

export const TeamCreateBody = z
  .object({
    name: z.string().trim().min(2).max(40).openapi({ example: 'Titanes' }),
    tag: z
      .string()
      .trim()
      .min(1)
      .max(6)
      .transform((v) => v.toUpperCase())
      .openapi({ example: 'TIT', description: 'Sigla (se guarda en mayúsculas)' }),
    game: Game.default('v34').openapi({ description: 'El juego del equipo: no se cambia después (replanteo 183)' }),
  })
  .openapi('TeamCreateBody');

export const TeamRequest = z
  .object({
    name: z.string(),
    tag: z.string().nullable(),
    status: z.enum(['pending', 'approved', 'rejected']),
    logo_url: z.string().nullable().openapi({ description: 'Logo propuesto' }),
    created_at: z.string().nullable().openapi({ description: 'Cuándo se envió (o se volvió a enviar). null en las solicitudes viejas' }),
    reject_reason: z.string().nullable().openapi({ description: 'Motivo del rechazo, si el admin escribió uno. null en el resto' }),
  })
  .openapi('TeamRequest', { description: 'Solicitud vieja (antes de crear equipos al instante, replanteo 40): queda como historial' });

// ---------- ranking ----------

export const RankingQuery = listQuery(['points', 'won', 'played', 'name'], { sort: 'points', order: 'desc' }).extend({
  game: Game.default('v34').openapi({ description: 'Las posiciones son por juego (replanteo 183)' }),
  pcw: z
    .enum(['0', '1'])
    .default('0')
    .transform((v) => v === '1')
    .openapi({ type: 'string', enum: ['0', '1'], description: '`1` suma también las PCW jugadas como el equipo' }),
  q: z.string().max(60).optional().openapi({ description: 'Busca en el nombre y la sigla' }),
});

export const RankingItem = z
  .object({
    position: z.number().int().openapi({ description: 'Posición (empatados en puntos, victorias y derrotas comparten posición)' }),
    team: TeamRef,
    played: z.number().int(),
    won: z.number().int(),
    lost: z.number().int(),
    points: z.number().int(),
    win_rate: z.number().nullable().openapi({ description: '% de victorias (0 a 100). null sin partidas' }),
    trend: z.number().int().nullable().openapi({
      description: 'Puestos que subió (positivo) o bajó (negativo) desde hace 30 días. null si hace 30 días no tenía partidas en este modo',
    }),
    form: z.array(z.enum(['W', 'L'])).openapi({ description: 'Últimos 5 resultados en este modo, del más viejo al más nuevo' }),
  })
  .openapi('RankingItem');

export const Ranking = Envelope(RankingItem)
  .extend({
    pcw: z.boolean(),
    points_per_win: z.object({
      official: z.number().int().openapi({ description: 'Puntos por partida de torneo ganada' }),
      pcw: z.number().int().openapi({ description: 'Puntos por PCW ganada' }),
    }),
  })
  .openapi('Ranking');

// ---------- alias ----------

export const AliasBody = z
  .object({ alias: z.string().trim().min(2).max(24).openapi({ example: 'Mecha' }) })
  .openapi('AliasBody');

export const AliasResult = z
  .object({
    alias: z.string(),
    changed_at: z.string().nullable(),
    next_change_at: z.string().nullable().openapi({ description: 'Desde cuándo puede volver a cambiarlo (15 días después del último cambio)' }),
  })
  .openapi('AliasResult');

export const AliasParam = z.object({ alias: z.string().max(100).openapi({ param: { name: 'alias', in: 'path' } }) });

export const AliasAvailability = z
  .object({
    alias: z.string(),
    available: z.boolean(),
    reason: z
      .enum(['length', 'chars', 'blocked', 'taken'])
      .nullable()
      .openapi({ description: '`length` (2 a 24), `chars` (sin < ni >), `blocked` (palabra no permitida) o `taken` (en uso)' }),
  })
  .openapi('AliasAvailability');
