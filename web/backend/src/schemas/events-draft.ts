import { z } from '@hono/zod-openapi';
import { Envelope, listQuery } from '../lib/list';

// Torneo con draft de capitanes (replanteo 173, bitácora docs/bitacora/2026-12-03-torneo-con-draft).

export const DraftStatus = z.enum(['preparing', 'signup', 'short', 'built', 'captains', 'ready', 'picking', 'paused', 'subs', 'closed']).openapi({
  description:
    '`preparing` sin abrir (el torneo espera aprobación), `signup` inscripción abierta, `short` cerró con menos de 10 anotados, `built` cerrado con ' +
    'la foto del puntaje, `captains` avisos de capitán enviados, `ready` listo para empezar, `picking` eligiendo, `paused`, `subs` fase de ' +
    'suplentes, `closed` cerrado (equipos inscritos)',
});
export const DraftMode = z.enum(['live', 'turns']).openapi({ description: '`live` en vivo (80 s por turno) o `turns` por turnos (4 h)' });
export const DraftCategory = z.enum(['captain', 'pot1', 'pot2', 'free']).openapi({
  description: '`captain`, `pot1` (bombo 1), `pot2` (bombo 2) o `free` (libres, pueden ser suplentes)',
});

export const DraftConfig = z
  .object({
    mode: DraftMode,
    max_teams: z.number().int().min(2).max(32),
    signup_closes_at: z.iso.datetime({ offset: true }).openapi({ description: 'Cierre de la inscripción' }),
    turn_seconds: z.number().int().min(20).max(172800).openapi({ description: 'Duración del turno. Por defecto 80 en vivo y 14400 por turnos' }),
    captain_hours: z.number().int().min(1).max(72).openapi({ description: 'Plazo de los capitanes para aceptar (2 h por defecto)' }),
    pot_size: z.number().int().min(2).max(5).openapi({ description: 'Hasta cuántos jugadores por equipo en cada bombo (3 por defecto; nunca menos de 2)' }),
    subs_seconds: z.number().int().min(60).max(259200).openapi({ description: 'Duración de la fase de suplentes. Por defecto 300 en vivo y 43200 por turnos' }),
    scheduled_at: z.iso
      .datetime({ offset: true })
      .nullable()
      .openapi({ description: 'Hora anunciada del draft en vivo, en el futuro (informativa: lo inicia el organizador). `null` la quita' }),
  })
  .partial()
  .openapi('DraftConfig');

export const DraftCreate = DraftConfig.required({ signup_closes_at: true }).openapi('DraftCreate');

const Who = z.object({ player_id: z.uuid(), nick: z.string() });
const TeamRefMini = z.object({ id: z.uuid(), name: z.string(), tag: z.string().nullable() });

export const DraftState = z
  .object({
    status: DraftStatus,
    mode: DraftMode,
    max_teams: z.number().int(),
    teams: z.number().int().nullable().openapi({ description: 'N, fijado al cierre' }),
    signup_closes_at: z.string(),
    turn_seconds: z.number().int(),
    captain_hours: z.number().int(),
    pot_size: z.number().int(),
    subs_seconds: z.number().int(),
    subs_max: z.number().int(),
    scheduled_at: z.string().nullable(),
    turn: z.number().int().nullable(),
    total_turns: z.number().int().nullable(),
    round: z.number().int().nullable(),
    pot: z.enum(['pot1', 'pot2']).nullable(),
    turn_ends_at: z.string().nullable(),
    paused_at: z.string().nullable(),
    paused_left_s: z.number().int().nullable(),
    subs_ends_at: z.string().nullable(),
    snapshot_at: z.string().nullable(),
    now: z.string().openapi({ description: 'Hora del servidor, para el reloj' }),
    updated_at: z.string(),
    signed_up: z.number().int(),
    teams_if_closed_now: z.number().int().nullable(),
    manager: z.boolean().openapi({ description: 'Quien mira gestiona el torneo' }),
    invitees: z
      .array(Who.extend({ photo_url: z.string().nullable(), rank: z.number().int().nullable(), elo: z.number().int(), matches: z.number().int() }))
      .nullable()
      .optional()
      .openapi({ description: 'Solo en `preparing` y para quien gestiona: los del ranking que recibirían la invitación al abrir la inscripción' }),
    me: z
      .object({
        player_id: z.uuid(),
        entry: z.enum(['invited', 'accepted', 'declined', 'dropped']).nullable(),
        eligible: z.boolean(),
        banned: z.boolean().openapi({ description: 'Tiene un baneo vigente: no se anota ni acepta ser capitán (replanteo 175)' }),
        matches: z.number().int(),
        min_matches: z.number().int().nullable(),
        captain: z
          .object({
            status: z.enum(['invited', 'accepted', 'declined', 'expired']),
            expires_at: z.string(),
            pick_order: z.number().int().nullable(),
            team_id: z.uuid().nullable(),
          })
          .nullable(),
        picked_by_team: z.uuid().nullable(),
      })
      .nullable(),
    current: Who.extend({ team_id: z.uuid().nullable() }).nullable(),
    captains: z
      .array(
        Who.extend({
          photo_url: z.string().nullable(),
          pick_order: z.number().int().nullable(),
          status: z.enum(['invited', 'accepted', 'declined', 'expired']),
          manual: z.boolean().nullable(),
          team: TeamRefMini.nullable(),
        }),
      )
      .nullable()
      .openapi({ description: 'Públicos desde `ready` (solo los que aceptaron); quien gestiona los ve antes, con su estado' }),
    pool: z
      .array(
        Who.extend({
          photo_url: z.string().nullable(),
          place: z.number().int(),
          score: z.number(),
          elo: z.number().int(),
          rating: z.number().nullable(),
          mixes: z.number().int(),
          pot: DraftCategory,
          team_id: z.uuid().nullable(),
          sub: z.boolean().nullable(),
          banned: z.boolean().openapi({ description: 'Tiene un baneo vigente: no se elige (replanteo 175)' }),
        }),
      )
      .nullable()
      .openapi({ description: 'La foto del puntaje con el bombo de cada uno, pública desde `ready`' }),
    picks: z.array(
      Who.extend({
        turn: z.number().int().nullable(),
        round: z.number().int().nullable(),
        team_id: z.uuid().nullable(),
        captain_id: z.uuid(),
        pot: z.enum(['pot1', 'pot2', 'free']),
        auto: z.boolean(),
        sub: z.boolean(),
        added_by_organizer: z.boolean(),
        at: z.string(),
      }),
    ),
  })
  .openapi('DraftState');

export const DraftPreview = z
  .object({
    live: z.boolean().openapi({ description: 'true: con la inscripción abierta, con los anotados de ahora; false: la foto del cierre' }),
    signed_up: z.number().int(),
    teams: z.number().int().nullable(),
    pot_each: z.number().int(),
    players: z.array(
      Who.extend({
        place: z.number().int(),
        score: z.number(),
        elo: z.number().int(),
        rating: z.number().nullable(),
        rating_adj: z.number(),
        mixes: z.number().int(),
        manual: z.boolean(),
        banned: z.boolean().openapi({ description: 'Tiene un baneo vigente: al cierre queda fuera; después, no acepta ser capitán ni se elige (replanteo 175)' }),
        category: DraftCategory,
        captain_status: z.enum(['invited', 'accepted', 'declined', 'expired']).nullable().optional(),
      }),
    ),
    log: z
      .array(z.object({ player_id: z.uuid(), nick: z.string(), from: DraftCategory.nullable(), to: DraftCategory.nullable(), by: z.string().nullable(), at: z.string() }))
      .optional(),
  })
  .openapi('DraftPreview', { description: 'Solo para quien gestiona el torneo. Los nombres internos de los bombos no se muestran en público' });

export const DraftEntryQuery = listQuery(['answered_at', 'nick'], { sort: 'answered_at', order: 'asc' }).extend({
  status: z.enum(['invited', 'accepted', 'declined', 'dropped']).optional().openapi({ description: 'Por defecto los anotados (`accepted`). Los demás, solo quien gestiona' }),
  q: z.string().max(40).optional().openapi({ description: 'Busca en el nick' }),
});
export const DraftEntry = z.object({
  player_id: z.uuid(),
  nick: z.string(),
  photo_url: z.string().nullable(),
  status: z.enum(['invited', 'accepted', 'declined', 'dropped']),
  invited_at: z.string(),
  answered_at: z.string().nullable(),
});
export const DraftEntryList = Envelope(DraftEntry).openapi('DraftEntryList');

export const SignupBody = z.object({ play: z.boolean().openapi({ description: 'true: Juego; false: No juego' }) }).openapi('DraftSignupBody');
export const SignupResult = z.object({ status: z.enum(['accepted', 'declined']) });
export const ExtendBody = z.object({ until: z.iso.datetime({ offset: true }) }).openapi('DraftExtendBody');
export const CloseSignupResult = z.object({ status: z.enum(['built', 'short']) });
export const PlacementBody = z.object({ category: DraftCategory }).openapi('DraftPlacementBody');
export const AnswerBody = z.object({ accept: z.boolean() }).openapi('DraftCaptainAnswer');
export const PickBody = z.object({ player_id: z.uuid() }).openapi('DraftPickBody');
export const AddSubBody = z.object({ team_id: z.uuid(), player_id: z.uuid() }).openapi('DraftAddSubBody');
export const PlayerParam = z.object({
  id: z.uuid().openapi({ param: { name: 'id', in: 'path' } }),
  playerId: z.uuid().openapi({ param: { name: 'playerId', in: 'path' } }),
});

// Reportes del nombre de un equipo.
export const NameReportReason = z.enum(['offensive', 'impersonation', 'other']).openapi({
  description: '`offensive` es ofensivo, `impersonation` suplanta a otro equipo o persona, `other` otro motivo',
});
export const NameReportBody = z
  .object({ reason: NameReportReason, note: z.string().trim().max(300).nullable().optional() })
  .openapi('TeamNameReportBody');
export const NameReportQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  per: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['open', 'dismissed', 'renamed', 'all']).default('open'),
  q: z.string().max(60).optional().openapi({ description: 'Busca en el nombre reportado, el actual y la sigla' }),
});
export const NameReport = z.object({
  id: z.uuid(),
  team_id: z.uuid(),
  team_name: z.string(),
  team_tag: z.string().nullable(),
  team_kind: z.enum(['official', 'draft']),
  draft_event_id: z.uuid().nullable(),
  name: z.string().openapi({ description: 'El nombre reportado (si ya cambió, difiere de `team_name`)' }),
  reason: NameReportReason,
  note: z.string().nullable(),
  reporter_alias: z.string().nullable(),
  status: z.enum(['open', 'dismissed', 'renamed']),
  created_at: z.string(),
  resolved_at: z.string().nullable(),
});
export const NameReportList = z
  .object({ items: z.array(NameReport), total: z.number().int(), page: z.number().int(), per: z.number().int() })
  .openapi('TeamNameReportList');
export const ResolveBody = z.object({ action: z.enum(['dismissed', 'renamed']) }).openapi('TeamNameReportResolve');
export const ResolveResult = z.object({ resolved: z.number().int() });
