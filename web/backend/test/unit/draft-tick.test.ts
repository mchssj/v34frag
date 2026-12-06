import { describe, expect, it } from 'vitest';
import { invitesDue, runDraftTick, summary } from '../../src/jobs/draft-tick';

const at = (min: number) => new Date(Date.UTC(2026, 11, 5, 18, min, 0));

describe('timer del draft', () => {
  it('cada minuto aplica lo vencido; cada 5, también invita a los nuevos del ranking', async () => {
    const calls: string[] = [];
    const rpc = async (fn: string, args?: unknown) => {
      calls.push(`${fn}${args ? ' ' + JSON.stringify(args) : ''}`);
      return { data: fn === 'draft_tick' ? 2 : 3, error: null };
    };
    expect(await runDraftTick(rpc, at(7))).toEqual({ ticked: 2, invited: null });
    expect(calls).toEqual(['draft_tick {"p_event":null}']);
    calls.length = 0;
    expect(await runDraftTick(rpc, at(10))).toEqual({ ticked: 2, invited: 3 });
    expect(calls).toEqual(['draft_tick {"p_event":null}', 'draft_invite_new']);
  });

  it('las invitaciones, en los minutos múltiplos de 5', () => {
    expect([0, 5, 55].map((m) => invitesDue(at(m)))).toEqual([true, true, true]);
    expect([1, 4, 59].map((m) => invitesDue(at(m)))).toEqual([false, false, false]);
  });

  it('tira el error de la base, con la función que falló', async () => {
    await expect(runDraftTick(async () => ({ data: null, error: { code: '42501', message: 'sin permiso' } }), at(1))).rejects.toThrow(
      'draft_tick: 42501 sin permiso',
    );
    await expect(
      runDraftTick(async (fn) => (fn === 'draft_tick' ? { data: 0, error: null } : { data: null, error: { message: 'cayó' } }), at(0)),
    ).rejects.toThrow('draft_invite_new: cayó');
    await expect(runDraftTick(async () => ({ data: 'x', error: null }), at(1))).rejects.toThrow('no devolvió un número');
  });

  it('el resumen solo nombra lo que hizo', () => {
    expect(summary({ ticked: 2, invited: 3 })).toBe('vencidos 2, invitados 3');
    expect(summary({ ticked: 0, invited: 1 })).toBe('invitados 1');
    expect(summary({ ticked: 0, invited: 0 })).toBeNull();
    expect(summary({ ticked: 0, invited: null })).toBeNull();
  });
});
