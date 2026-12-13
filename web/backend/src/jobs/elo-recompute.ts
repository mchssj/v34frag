// El recálculo del ELO en segundo plano (replanteo 187, plan docs/bitacora/2026-12-13-recalculo-elo-en-segundo-plano).
// Lo corre cmleague-elo.timer cada minuto con el rol elo_worker, directo a Postgres: PostgREST corta a los 8 s y el
// recálculo de todos tarda más. Toma el pedido más viejo (se confirma solo, así el admin lo ve corriendo) y lo corre.

/** Lo que devuelve elo_recompute_run(). */
export type RunResult =
  | { ok: true; matches: number; duration_ms: number }
  | { ok: false; skipped: true }
  | { ok: false; error: string; attempts: number };

/** Las dos llamadas a la base: cada una en su propia sentencia (y su propia transacción). */
export type EloDb = {
  take: () => Promise<number | null>;
  run: (id: number) => Promise<RunResult>;
};

export type TickResult = { id: null } | { id: number; result: RunResult };

export async function runEloRecompute(db: EloDb): Promise<TickResult> {
  const id = await db.take();
  if (id === null) return { id: null };
  return { id, result: await db.run(id) };
}

/** Una línea para el log, o null si no hubo nada que hacer. */
export function summary(r: TickResult): string | null {
  if (r.id === null) return null;
  const x = r.result;
  if (x.ok) return `pedido ${r.id}: ${x.matches} mixes en ${(x.duration_ms / 1000).toFixed(1)} s`;
  if ('skipped' in x) return `pedido ${r.id}: ya no estaba para correr`;
  return `pedido ${r.id}: falló (intento ${x.attempts}): ${x.error}`;
}

/** Si el tick tiene que salir con error (para que systemd lo marque). */
export const failed = (r: TickResult) => r.id !== null && !r.result.ok && !('skipped' in r.result);
