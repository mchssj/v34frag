// Draft de capitanes (replanteo 173, plan docs/bitacora/2026-12-03-torneo-con-draft): el respaldo del VPS para lo que
// vence sin nadie mirando. Cada minuto, draft_tick(null) aplica en todos los drafts activos lo que venció (cierre de la
// inscripción, capitanes que no respondieron, turnos y fase de suplentes); cada 5 minutos, draft_invite_new() invita a
// los que entraron al ranking con la inscripción abierta. Toda la lógica está en la base: acá solo se la llama.

type RpcResult = PromiseLike<{ data: unknown; error: { code?: string; message: string } | null }>;
type Rpc = (fn: 'draft_tick' | 'draft_invite_new', args?: { p_event: null }) => RpcResult;

/** Lo que hizo una corrida: drafts con algo vencido y, si tocaba, invitaciones nuevas (null si no tocaba). */
export type DraftTickResult = { ticked: number; invited: number | null };

const count = (fn: string, data: unknown) => {
  if (typeof data !== 'number') throw new Error(`${fn} no devolvió un número`);
  return data;
};

/** Cada 5 minutos (en el minuto 0, 5, 10…) también se invita a los nuevos del ranking. */
export const invitesDue = (now: Date) => now.getUTCMinutes() % 5 === 0;

/** Corre draft_tick(null) y, si toca, draft_invite_new(). Tira el error de la base si falla. */
export async function runDraftTick(rpc: Rpc, now = new Date()): Promise<DraftTickResult> {
  const t = await rpc('draft_tick', { p_event: null });
  if (t.error) throw new Error(`draft_tick: ${`${t.error.code ?? ''} ${t.error.message}`.trim()}`);
  const ticked = count('draft_tick', t.data);
  if (!invitesDue(now)) return { ticked, invited: null };
  const i = await rpc('draft_invite_new');
  if (i.error) throw new Error(`draft_invite_new: ${`${i.error.code ?? ''} ${i.error.message}`.trim()}`);
  return { ticked, invited: count('draft_invite_new', i.data) };
}

/** "vencidos 2, invitados 3", o null si no hizo nada (para no llenar el log cada minuto). */
export function summary(r: DraftTickResult): string | null {
  const parts = [r.ticked > 0 ? `vencidos ${r.ticked}` : null, r.invited ? `invitados ${r.invited}` : null].filter(Boolean);
  return parts.length ? parts.join(', ') : null;
}
