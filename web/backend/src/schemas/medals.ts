import { z } from '@hono/zod-openapi';
import { Game, gameFilter } from './servers';
import { Envelope } from '../lib/list';

// Medallas configurables (replanteo 79, plan docs/bitacora/2026-11-04-medallas-configurables). Las plantillas (el SVG de
// Kyan, la métrica y qué se edita) están en web/frontend/src/features/medals/templates.json.

export const MEDAL_METALS = ['bronce', 'plata', 'oro', 'platino', 'diamante'] as const;
export const MEDAL_STATUS = ['draft', 'active', 'archived'] as const;
// event_result (replanteo 114): campeón o finalista de un torneo, la da la base al terminar el torneo.
export const MEDAL_AGGREGATIONS = ['total', 'avg_min_matches', 'max', 'streak', 'once', 'season_rank', 'manual', 'event_result'] as const;

export const MedalDesign = z
  .object({
    id: z.uuid().openapi({ description: 'La definición' }),
    key: z.string(),
    template: z.string().openapi({ description: 'Id de la plantilla del manifiesto (el SVG)' }),
    title: z.string(),
    number: z.string().nullable().openapi({ description: 'El número del dibujo' }),
    label: z.string().nullable().openapi({ description: 'La etiqueta. En las de temporada, `S` y el número de la temporada' }),
    band: z.string().nullable().openapi({ description: 'Texto de la banda' }),
    metal: z.enum(MEDAL_METALS).nullable(),
    accent: z.string().nullable().openapi({ description: 'Acento de la paleta del manifiesto' }),
  })
  .openapi('MedalDesign', { description: 'Lo necesario para dibujar una medalla con <Medal>' });

const DesignInput = z
  .object({
    number: z.string().trim().max(5, 'El número: hasta 5 caracteres.').nullable().optional(),
    label: z.string().trim().max(14, 'La etiqueta: hasta 14 caracteres.').nullable().optional(),
    band: z.string().trim().max(14, 'La banda: hasta 14 caracteres.').nullable().optional(),
    metal: z.enum(MEDAL_METALS).optional(),
    accent: z.string().max(40).nullable().optional(),
  })
  .openapi('MedalDesignInput', { description: 'Solo lo que la plantilla deja editar; lo demás se descarta' });

export const MedalDefinition = z
  .object({
    id: z.uuid(),
    key: z.string(),
    template: z.string(),
    scope: z.string(),
    title: z.string(),
    description: z.string().nullable(),
    metric: z.string(),
    aggregation: z.enum(MEDAL_AGGREGATIONS),
    filters: z.record(z.string(), z.unknown()),
    target: z.number(),
    series: z.string().nullable(),
    series_order: z.number().int().nullable(),
    status: z.enum(MEDAL_STATUS),
    retroactive: z.boolean(),
    data_since: z.string().nullable().openapi({ description: 'Desde cuándo hay datos de la métrica' }),
    activated_at: z.string().nullable(),
    created_at: z.string(),
    holders: z.number().int().openapi({ description: 'Cuántos jugadores la tienen' }),
    design: MedalDesign,
    game: Game.nullable().openapi({ description: 'El juego de la medalla (replanteo 184): cuenta solo sus partidas. null en las de temporada, que da el cierre de cada juego' }),
  })
  .openapi('MedalDefinition');
export const MedalDefinitionList = z.object({ items: z.array(MedalDefinition) }).openapi('MedalDefinitionList');

/** Página de medallas (Administración › Medallas). */
export const MedalDefinitionPage = Envelope(MedalDefinition).openapi('MedalDefinitionPage');

export const MedalDefinitionCreate = z
  .object({
    template: z.string().min(2).max(40),
    target: z.number().positive().max(1_000_000),
    title: z.string().trim().min(1).max(80).optional().openapi({ description: 'Por defecto, el formato de la plantilla con el objetivo' }),
    description: z.string().trim().min(1).max(200).nullable().optional(),
    min_matches: z.number().int().min(1).max(1000).optional().openapi({ description: 'Solo las de promedio (% HS, KDA, ADR): mínimo de mixes' }),
    design: DesignInput.default({}),
    game: Game.optional().openapi({ description: 'El juego cuyas partidas cuenta (replanteo 184). Sin esto, CS:S v34. Las de temporada no llevan juego' }),
  })
  .openapi('MedalDefinitionCreate');

export const MedalDefinitionPatch = z
  .object({
    target: z.number().positive().max(1_000_000).optional().openapi({ description: 'Solo en un borrador' }),
    title: z.string().trim().min(1).max(80).optional(),
    description: z.string().trim().min(1).max(200).nullable().optional(),
    min_matches: z.number().int().min(1).max(1000).optional(),
    design: DesignInput.optional(),
  })
  .openapi('MedalDefinitionPatch');

export const MedalActivate = z
  .object({ retroactive: z.boolean().openapi({ description: 'Dársela ya a quienes la cumplen' }) })
  .openapi('MedalActivate');
export const MedalActivated = z
  .object({ definition: MedalDefinition, awarded: z.number().int().openapi({ description: 'A cuántos se la dio al activarla' }) })
  .openapi('MedalActivated');

export const MedalPreviewBody = z
  .object({
    template: z.string().min(2).max(40),
    target: z.number().positive().max(1_000_000),
    min_matches: z.number().int().min(1).max(1000).optional(),
    game: Game.optional().openapi({ description: 'Cuenta las partidas de este juego (replanteo 184). Sin esto, CS:S v34' }),
  })
  .openapi('MedalPreviewBody');
export const MedalCopyBody = z
  .object({
    from: Game.openapi({ description: 'El juego de donde se copian' }),
    to: Game.openapi({ description: 'El juego al que se copian, como borradores' }),
  })
  .refine((b) => b.from !== b.to, { message: 'Elige dos juegos distintos', path: ['to'] })
  .openapi('MedalCopyBody');
export const MedalCopied = z
  .object({ copied: z.number().int().openapi({ description: 'Cuántas copió (las que ya estaban copiadas no se repiten)' }) })
  .openapi('MedalCopied');
export const MedalGameQuery = z.object({
  game: gameFilter('Las de este juego y las de temporada (replanteo 184). Sin esto, todas'),
});
export const MedalPreview = z
  .object({ players: z.number().int().nullable().openapi({ description: 'Quiénes la recibirían hoy; null en las de temporada y las manuales' }) })
  .openapi('MedalPreview');

export const MedalProgress = z
  .object({
    design: MedalDesign,
    series: z.string().nullable(),
    series_order: z.number().int().nullable(),
    target: z.number(),
    value: z.number().openapi({ description: 'Lo que lleva el jugador' }),
    data_since: z.string().nullable(),
    earned_at: z.string().nullable().openapi({ description: 'Cuándo la ganó; null = bloqueada' }),
  })
  .openapi('MedalProgress');
export const MedalProgressList = z
  .object({
    items: z.array(MedalProgress),
    hidden: z.boolean().openapi({ description: 'Quien mira no es el dueño de la ficha (ni el admin): no ve el progreso de las bloqueadas' }),
    stats_since: z.string().nullable().openapi({
      description: 'Desde cuándo cuentan las stats: el inicio de la temporada 2. null durante la BETA, que no da medallas',
    }),
  })
  .openapi('MedalProgressList');

/** Dar una medalla manual (Administración › Jugadores › Fichas). */
export const MedalGrant = z
  .object({
    definition_id: z.uuid().openapi({ description: 'Una definición manual (Comunidad: staff, caster…)' }),
    title: z.string().trim().min(1).max(80).optional().openapi({ description: 'Por defecto, el de la definición' }),
  })
  .openapi('MedalGrant');
