import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { json, makeApp, testEnv } from '../helpers';
import { makeKey, signToken, userClaims, type TestKey } from '../jwt';

// Equipos por juego (plan docs/bitacora/2026-12-11-todo-por-juego, replanteo 183) con PostgREST simulado. Las reglas (nombre, sigla
// y capitanía por juego, y que no cambia de juego) las prueba la base: pruebas/prueba_todo_por_juego.sql.
const USER = '77777777-7777-4777-8777-777777777777';
const PLAYER = 'dddddddd-0000-4000-8000-000000000001';
const T = (n: number) => `eeeeeeee-0000-4000-8000-00000000000${n}`;
let key: TestKey;
beforeAll(async () => {
  key = await makeKey();
});
afterEach(() => vi.unstubAllGlobals());

function postgrest(role: string, tables: Record<string, unknown>) {
  const calls: { url: string; body: string | null }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const raw = String(input instanceof Request ? input.url : input);
      calls.push({ url: decodeURIComponent(raw), body: typeof init.body === 'string' ? init.body : null });
      if (raw.endsWith('/auth/v1/.well-known/jwks.json')) return Response.json({ keys: [key.jwk] });
      const name = new URL(raw).pathname.split('/').pop()!;
      if (name === 'profiles') return Response.json([{ role }]);
      if (!(name in tables)) return new Response('no simulado: ' + raw, { status: 599 });
      const data = tables[name];
      return Response.json(data, { headers: { 'content-range': `0-0/${Array.isArray(data) ? data.length : 1}` } });
    }),
  );
  return calls;
}
const call = async (method: string, path: string, body?: unknown) =>
  makeApp().request(
    path,
    {
      method,
      headers: { Authorization: `Bearer ${await signToken(key, userClaims(USER))}`, 'Content-Type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    },
    testEnv(),
  );
const bodyOf = (calls: { url: string; body: string | null }[], fn: string) => JSON.parse(calls.find((x) => x.url.includes(fn))!.body!);

describe('equipos por juego', () => {
  it('crear: sin juego es de v34; con juego, de ese; uno inventado, 400', async () => {
    let calls = postgrest('user', { team_create: T(1) });
    expect((await call('POST', '/api/v1/teams', { name: 'Titanes', tag: 'tit' })).status).toBe(201);
    expect(bodyOf(calls, '/rpc/team_create')).toEqual({ p_name: 'Titanes', p_tag: 'TIT', p_game: 'v34' });
    calls = postgrest('user', { team_create: T(1) });
    await call('POST', '/api/v1/teams', { name: 'Titanes', tag: 'tit', game: 'csgo' });
    expect(bodyOf(calls, '/rpc/team_create').p_game).toBe('csgo');
    expect((await call('POST', '/api/v1/teams', { name: 'Titanes', tag: 'tit', game: 'cs2' })).status).toBe(400);
  });

  it('la lista filtra por juego en la base, y sin juego trae todos', async () => {
    const calls = postgrest('user', { team_overview: [] });
    await call('GET', '/api/v1/teams?game=csgo');
    await call('GET', '/api/v1/teams');
    const urls = calls.filter((x) => x.url.includes('/team_overview')).map((x) => x.url);
    expect(urls[0]).toContain('game=eq.csgo');
    expect(urls[1]).not.toContain('game=eq');
  });

  it('el ranking es de un juego: v34 si no se dice', async () => {
    const calls = postgrest('user', { team_ranking: [], ranking_config: [{ win_official: 3, win_pcw: 1 }] });
    expect((await call('GET', '/api/v1/ranking/teams')).status).toBe(200);
    await call('GET', '/api/v1/ranking/teams?game=csgo');
    const urls = calls.filter((x) => x.url.includes('/team_ranking')).map((x) => x.url);
    expect(urls[0]).toContain('game=eq.v34');
    expect(urls[1]).toContain('game=eq.csgo');
  });

  it('Mis equipos: por juego, cada uno con su principal', async () => {
    const m = (n: number, team_game: string, joined_at: string) =>
      ({ team_id: T(n), team_game, team_name: `E${n}`, team_tag: null, team_logo_url: null, role: 'player', is_captain: false, joined_at });
    postgrest('user', {
      players: [{ id: PLAYER, primary_team_id: T(2) }],
      player_primary_teams: [],
      team_members_view: [m(3, 'csgo', '2026-01-01T00:00:00Z'), m(1, 'v34', '2026-01-01T00:00:00Z'), m(2, 'v34', '2026-02-01T00:00:00Z')],
    });
    const items = await json(await call('GET', '/api/v1/me/teams'));
    expect(items.map((t: { name: string; game: string; is_primary: boolean }) => [t.name, t.game, t.is_primary])).toEqual([
      ['E2', 'v34', true], ['E1', 'v34', false], ['E3', 'csgo', true],
    ]);
  });

  it('el admin filtra y crea por juego', async () => {
    const calls = postgrest('admin', { admin_team_list: [], teams: { id: T(1) }, blocked_words: [] });
    await call('GET', '/api/v1/admin/teams?game=csgo');
    expect(calls.find((x) => x.url.includes('/admin_team_list'))!.url).toContain('game=eq.csgo');
    expect((await call('POST', '/api/v1/admin/teams', { name: 'Titanes', tag: 'tit', game: 'csgo', force: true })).status).toBe(201);
    expect(bodyOf(calls, '/rest/v1/teams')).toMatchObject({ name: 'Titanes', tag: 'TIT', game: 'csgo' });
  });
});
