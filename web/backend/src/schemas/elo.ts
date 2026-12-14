import { z } from '@hono/zod-openapi';
import { dateParam, Envelope, listQuery } from '../lib/list';
import { confirmField } from './common';
import { Game, gameFilter, gameParam } from './servers';

// Configuración del ELO y vista previa (plan docs/bitacora/2026-10-16-api-elo-config) y ajustes manuales.
// Los rangos son los de elo_set_config. Desde el replanteo 100 (docs/bitacora/2026-11-09-elo-por-partida): el multiplicador
// por el rating del mix, el tope por equipo y el mínimo por partida.

const int = (min: number, max: number, description: string) =>
  z.number().int().min(min, `Entre ${min} y ${max}`).max(max, `Entre ${min} y ${max}`).openapi({ description });
const dec = (min: number, max: number, description: string) => {
  const m = `Entre ${String(min).replace('.', ',')} y ${String(max).replace('.', ',')}`;
  return z.number().min(min, m).max(max, m).openapi({ description });
};

export const EloValues = z
  .object({
    base: int(5, 100, 'ELO que gana o pierde cada uno con equipos parejos y rating 1,00 (la mitad de K)'),
    bonus_max: int(0, 20, 'Fórmula anterior a la Temporada 2: tope del bonus (o castigo) por rendimiento'),
    bonus_factor: z.number().min(0, 'Entre 0 y 50').max(50, 'Entre 0 y 50')
      .openapi({ description: 'Fórmula anterior a la Temporada 2: bonus por cada punto de rating sobre (o bajo) 1,00' }),
    elo_floor: int(0, 1000, 'Nadie baja de este ELO'),
    start_elo: int(100, 5000, 'ELO con el que empieza un jugador nuevo (no menor que `elo_floor`)'),
    min_pct: int(1, 100, 'Con menos de este % de las rondas jugadas no cambia el ELO'),
    full_pct: int(1, 100, 'Desde este % de las rondas cuenta completo (entre `min_pct` y 100)'),
    mult_win_min: dec(0.1, 1, 'Multiplicador mínimo del que gana (su rating del mix, acotado)'),
    mult_win_max: dec(1, 3, 'Multiplicador máximo del que gana'),
    mult_loss_min: dec(0.1, 1, 'Multiplicador mínimo del que pierde (2 − su rating del mix, acotado)'),
    mult_loss_max: dec(1, 3, 'Multiplicador máximo del que pierde'),
    team_cap: int(5, 200, 'Tope por equipo: si alguien lo pasa, todo su equipo se escala en la misma proporción'),
    min_delta: int(0, 100, 'Mínimo que gana o pierde cada uno en un mix terminado (no en los interrumpidos ni en los empates)'),
  })
  .superRefine((v, ctx) => {
    if (v.start_elo < v.elo_floor) ctx.addIssue({ code: 'custom', path: ['start_elo'], message: 'No puede ser menor que el ELO mínimo' });
    if (v.full_pct < v.min_pct) ctx.addIssue({ code: 'custom', path: ['full_pct'], message: 'No puede ser menor que el mínimo de participación' });
    if (v.min_delta > v.team_cap) ctx.addIssue({ code: 'custom', path: ['min_delta'], message: 'No puede pasar el tope por equipo' });
  })
  .openapi('EloValues');

export const EloConfigPut = z
  .object({ config: EloValues })
  .openapi('EloConfigPut', { description: 'Vale para los mixes nuevos. Desde la web ya no se recalcula el historial' });

export const EloConfig = z
  .object({
    config: EloValues,
    formula_from: z.string().nullable().openapi({ description: 'Desde cuándo vale la fórmula por partida (los mixes anteriores, con la de antes)' }),
    updated_at: z.string().nullable(),
    updated_by: z.object({ id: z.uuid(), alias: z.string().nullable() }).nullable().openapi({ description: 'Solo para un admin' }),
  })
  .openapi('EloConfig');

export const EloSaved = z.object({ config: EloValues }).openapi('EloSaved');

const Pair = z.object({ rating: z.number(), win: z.number().int().nullable(), lose: z.number().int().nullable() });
export const EloPreview = z
  .object({
    even: Pair.openapi({ description: 'Equipos parejos, rating 1,00' }),
    high_rating: Pair,
    low_rating: Pair,
    top_rating: Pair.openapi({ description: 'Rating 1,80: el multiplicador máximo y el tope por equipo' }),
    favorite: Pair.extend({ diff: z.number().int(), prob: z.number() })
      .openapi({ description: 'Su equipo tiene `diff` de ELO promedio a favor (`prob`: probabilidad de ganar), rating 1,00' }),
    underdog: Pair.extend({ diff: z.number().int(), prob: z.number() }).openapi({ description: 'Su equipo tiene `diff` en contra' }),
    new_player: z.object({ elo: z.number().int(), level: z.number().int().nullable() }),
    floor: z.number().int(),
    participation: z
      .array(Pair.extend({ rounds: z.number().int(), total: z.number().int(), pct: z.number().int(), weight: z.number() }))
      .openapi({ description: '`win` y `lose` en `null`: no llega al mínimo y su ELO no cambia' }),
  })
  .openapi('EloPreview');

// ---------- ajustes manuales (plan docs/bitacora/2026-10-21-ajustes-elo-admin) ----------

export const AdjustBody = z
  .object({
    player_ids: z
      .array(z.uuid())
      .min(1, 'Elige al menos un jugador')
      .max(10, 'Hasta 10 jugadores')
      .refine((ids) => new Set(ids).size === ids.length, { message: 'Sin repetir jugadores' })
      .openapi({ description: 'Fichas a ajustar (de 1 a 10), todas con SteamID' }),
    delta: z.number().int().min(-500, 'Entre -500 y +500').max(500, 'Entre -500 y +500').refine((v) => v !== 0, { message: 'No puede ser 0' })
      .optional().openapi({ description: 'Sumar (o restar, en negativo)' }),
    set_elo: z.number().int().min(0, 'Entre 0 y 10000').max(10000, 'Entre 0 y 10000').optional()
      .openapi({ description: 'Fijar el ELO en este valor (con el piso de la configuración)' }),
    reason: z.string().trim().min(1, 'El motivo es obligatorio').max(200).openapi({ description: 'Lo ve el jugador en su perfil' }),
    game: gameParam('El juego del ELO que se ajusta (replanteo 186). Sin esto, CS:S v34'),
  })
  .superRefine((v, ctx) => {
    if ((v.delta === undefined) === (v.set_elo === undefined))
      ctx.addIssue({ code: 'custom', path: ['delta'], message: 'Elige sumar o restar (`delta`) o fijar (`set_elo`), uno de los dos' });
  })
  .openapi('EloAdjustBody');

export const AdjustResult = z
  .object({
    items: z.array(
      z.object({
        adjustment_id: z.number().int().nullable().openapi({ description: '`null`: con "fijar", ya tenía ese ELO y no se ajustó' }),
        player: z.object({ id: z.uuid(), alias: z.string() }),
        elo_before: z.number().int(),
        elo_after: z.number().int(),
      }),
    ),
  })
  .openapi('EloAdjustResult');

const adjustmentFields = {
  id: z.number().int(),
  kind: z.enum(['delta', 'set']).openapi({ description: '`delta`: sumó o restó; `set`: fijó el ELO en `set_elo`' }),
  delta: z.number().int().openapi({ description: 'Cambio (en `set`, el que hubo al hacerlo)' }),
  set_elo: z.number().int().nullable(),
  reason: z.string(),
  applied_at: z.string(),
  game: Game.openapi({ description: 'El juego del ELO ajustado (replanteo 186)' }),
};
export const PlayerAdjustment = z.object(adjustmentFields).openapi('EloPlayerAdjustment');
export const PlayerAdjustmentQuery = listQuery(['applied_at'], { sort: 'applied_at', order: 'desc' }).extend({
  game: gameFilter('Solo los del ELO de este juego (replanteo 186). Sin esto, los de todos'),
});
export const PlayerAdjustmentList = Envelope(PlayerAdjustment).openapi('EloPlayerAdjustmentList');

export const AdminAdjustment = z
  .object({
    ...adjustmentFields,
    player: z.object({ id: z.uuid(), alias: z.string() }).nullable().openapi({ description: '`null` si el SteamID ya no es de ninguna ficha' }),
    steam_id: z.string(),
    created_by: z.object({ id: z.uuid(), alias: z.string().nullable() }).nullable(),
  })
  .openapi('EloAdminAdjustment');
export const AdminAdjustmentQuery = listQuery(['applied_at', 'delta'], { sort: 'applied_at', order: 'desc' }).extend({
  player: z.uuid().optional().openapi({ description: 'Solo los de esta ficha' }),
  q: z.string().max(60).optional().openapi({ description: 'Busca en el alias, el motivo y el SteamID' }),
  from: dateParam('Hechos desde'),
  to: dateParam('Hechos hasta'),
  game: gameFilter('Solo los del ELO de este juego (replanteo 186). Sin esto, los de todos'),
});
export const AdminAdjustmentList = Envelope(AdminAdjustment).openapi('EloAdminAdjustmentList');

export const AdjustmentIdParam = z.object({ id: z.coerce.number().int().positive().openapi({ param: { name: 'id', in: 'path' } }) });
export const UndoBody = z.object({ confirm: confirmField('deshacer el ajuste') }).openapi('EloAdjustUndo');

// (replanteo 187) El recálculo del ELO de todos corre en segundo plano (cmleague-elo.timer, cada minuto).
export const EloRecomputeStatus = z
  .object({
    state: z.enum(['idle', 'pending', 'running']).openapi({ description: 'Sin pedidos, pedido (espera la próxima vuelta) o corriendo' }),
    requested_at: z.string().nullable().openapi({ description: 'Cuándo se pidió el que está abierto' }),
    started_at: z.string().nullable(),
    reasons: z.array(z.string()).openapi({ description: 'Por qué se pidió (varios pedidos se juntan)' }),
    attempts: z.number().int().openapi({ description: 'Cuántas veces falló el que está abierto' }),
    error: z.string().nullable().openapi({ description: 'El último error del que está abierto' }),
    error_at: z.string().nullable(),
    last_finished_at: z.string().nullable().openapi({ description: 'Cuándo terminó el último' }),
    last_duration_ms: z.number().int().nullable(),
    last_matches: z.number().int().nullable().openapi({ description: 'Cuántos mixes recalculó el último' }),
  })
  .openapi('EloRecomputeStatus');
