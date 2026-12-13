import { describe, expect, it, vi } from 'vitest';
import { failed, runEloRecompute, summary, type EloDb } from '../../src/jobs/elo-recompute';

// La tarea del recálculo del ELO en segundo plano (replanteo 187, cmleague-elo.timer).
const db = (take: number | null, result?: Awaited<ReturnType<EloDb['run']>>) => {
  const run = vi.fn(async () => result!);
  return { take: vi.fn(async () => take), run };
};

describe('elo:tick', () => {
  it('sin pedidos no corre nada ni escribe', async () => {
    const d = db(null);
    const r = await runEloRecompute(d);
    expect(d.run).not.toHaveBeenCalled();
    expect(summary(r)).toBeNull();
    expect(failed(r)).toBe(false);
  });

  it('corre el pedido tomado y lo resume', async () => {
    const d = db(7, { ok: true, matches: 543, duration_ms: 25771 });
    const r = await runEloRecompute(d);
    expect(d.run).toHaveBeenCalledWith(7);
    expect(summary(r)).toBe('pedido 7: 543 mixes en 25.8 s');
    expect(failed(r)).toBe(false);
  });

  it('un fallo sale con error; uno que ya no estaba, no', async () => {
    const f = await runEloRecompute(db(8, { ok: false, error: 'lock timeout', attempts: 2 }));
    expect(summary(f)).toBe('pedido 8: falló (intento 2): lock timeout');
    expect(failed(f)).toBe(true);
    const s = await runEloRecompute(db(9, { ok: false, skipped: true }));
    expect(summary(s)).toBe('pedido 9: ya no estaba para correr');
    expect(failed(s)).toBe(false);
  });
});
