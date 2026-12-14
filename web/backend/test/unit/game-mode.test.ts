import { describe, expect, it } from 'vitest';
import { modeName } from '../../src/lib/game-mode';
import { queuePingText } from '../../src/routes/mm';

describe('nombre del modo en los textos de la API (QA 2026-12-11)', () => {
  it.each([
    ['5v5', '5v5'],
    ['csgo_5v5', 'CS:GO 5v5'],
    ['csso_2v2', 'CS:S Offensive 2v2'],
    ['otro_5v5', 'otro_5v5'],
  ])('%s → %s', (mode, name) => expect(modeName(mode)).toBe(name));

  it('el aviso de la cola en Discord', () => {
    expect(queuePingText({ alias: 'Kyan', queue: { '5v5': 7, csgo_5v5: 2 } })).toContain('5v5: 7 buscando · CS:GO 5v5: 2 buscando');
  });
});
