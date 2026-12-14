import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { admin, createUser, localEnv } from './local';

// Tienda de CS:GO contra la Supabase local, con PostgREST de verdad (tope de 1000 filas, como en el VPS).
// Necesita los replanteos 178, 177 y 180 de csgo_port/ y sus catálogos cargados en la base local
// (docs/bitacora/2026-12-03-csgo-nombre-stattrak-stickers).
const app = createApp();
const env = localEnv();
const steam = () => String(76561197960265728n + BigInt(Math.floor(Math.random() * 1e9)));

type Res = { status: number; body: any };
async function req(method: string, path: string, opts: { token?: string; body?: unknown } = {}): Promise<Res> {
  const headers: Record<string, string> = {};
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await app.request(path, { method, headers, ...(opts.body !== undefined ? { body: JSON.stringify(opts.body) } : {}) }, env);
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}
const check = <T extends { error: unknown }>(r: T) => {
  if (r.error) throw r.error;
  return r;
};

let vip: { id: string; token: string };
let plain: { id: string; token: string };
const vipSteam = steam();
let stickerTotal = 0;
let skinTotal = 0;

beforeAll(async () => {
  vip = await createUser();
  plain = await createUser();
  const db = admin();
  for (const [u, sid] of [[vip, vipSteam], [plain, steam()]] as const)
    check(await db.from('players').insert({ id: crypto.randomUUID(), nick: `cs${u.id.slice(0, 6)}`, steam_id: sid, user_id: u.id }));
  check(
    await db.from('point_grants').insert([
      { user_id: vip.id, currency: 'points', amount: 6000, reason: 'prueba' },
      { user_id: vip.id, currency: 'vip', amount: 30000, reason: 'prueba' },
      { user_id: plain.id, currency: 'points', amount: 6000, reason: 'prueba' },
      { user_id: plain.id, currency: 'vip', amount: 30000, reason: 'prueba' },
    ] as never),
  );
  check(await db.from('vip_memberships').insert({ user_id: vip.id, source: 'manual' } as never));
  const st = await db.from('shop_items').select('id', { count: 'exact', head: true }).eq('kind', 'weapon_sticker');
  const sk = await db.from('shop_items').select('id', { count: 'exact', head: true }).eq('game', 'csgo').eq('kind', 'skin');
  stickerTotal = check(st).count ?? 0;
  skinTotal = check(sk).count ?? 0;
});

describe('GET /api/v1/shop/csgo: listas de más de 1000 filas', () => {
  it('trae todos los stickers, de a 1000', async () => {
    expect(stickerTotal).toBeGreaterThan(1000);
    const r = await req('GET', '/api/v1/shop/csgo?kind=sticker');
    expect(r.status).toBe(200);
    expect(r.body.items).toHaveLength(stickerTotal);
    expect(new Set(r.body.items.map((i: { id: string }) => i.id)).size).toBe(stickerTotal);
  });

  it('el selector de armas cuenta todas las skins', async () => {
    expect(skinTotal).toBeGreaterThan(1000);
    const r = await req('GET', '/api/v1/shop/csgo?kind=skin&weapon=weapon_ak47');
    expect(r.status).toBe(200);
    const sum = r.body.weapons.reduce((n: number, w: { skins: number }) => n + w.skins, 0);
    expect(sum).toBe(skinTotal);
    expect(r.body.items.every((i: { weapon: string }) => i.weapon === 'weapon_ak47')).toBe(true);
  });
});

describe('Nombre, StatTrak y stickers por la API', () => {
  it('sin VIP no se compra un sticker', async () => {
    const r = await req('POST', '/api/v1/shop/items/csgo-sticker-13/buy', { token: plain.token });
    expect(r.status).toBe(400);
  });

  it('siendo VIP: compra, pone, nombra, prende el StatTrak y pega stickers', async () => {
    for (const id of ['csgo-skin-ak47-801', 'csgo-skin-awp-344', 'csgo-sticker-13', 'csgo-sticker-37'])
      expect((await req('POST', `/api/v1/shop/items/${id}/buy`, { token: vip.token })).status).toBe(200);
    expect((await req('PUT', '/api/v1/shop/csgo/loadout', { token: vip.token, body: { slot: 'weapon_ak47', item: 'csgo-skin-ak47-801' } })).status).toBe(200);
    expect((await req('PUT', '/api/v1/shop/csgo/loadout', { token: vip.token, body: { slot: 'weapon_awp', item: 'csgo-skin-awp-344' } })).status).toBe(200);

    const mods = await req('PUT', '/api/v1/shop/csgo/items/csgo-skin-ak47-801/mods', { token: vip.token, body: { name: 'La Bestia', stattrak: true } });
    expect(mods.status).toBe(200);
    const st = await req('PUT', '/api/v1/shop/csgo/items/csgo-skin-ak47-801/stickers', {
      token: vip.token, body: { stickers: ['csgo-sticker-13', null, 'csgo-sticker-37', null] },
    });
    expect(st.status).toBe(200);

    const lo = await req('GET', '/api/v1/shop/csgo/loadout', { token: vip.token });
    const ak = lo.body.items.find((i: { slot: string }) => i.slot === 'weapon_ak47');
    expect(ak).toMatchObject({ item_id: 'csgo-skin-ak47-801', name_tag: 'La Bestia', stattrak: true, kills: 0 });
    expect(ak.stickers.map((s: { pos: number; id: string }) => [s.pos, s.id])).toEqual([[0, 'csgo-sticker-13'], [2, 'csgo-sticker-37']]);

    // La ficha de cada sticker dice en qué arma está.
    const mine = await req('GET', '/api/v1/shop/csgo?kind=sticker&owned=true', { token: vip.token });
    expect(mine.body.items.map((i: { id: string; placed_on: string | null }) => [i.id, i.placed_on]).sort()).toEqual([
      ['csgo-sticker-13', 'csgo-skin-ak47-801'],
      ['csgo-sticker-37', 'csgo-skin-ak47-801'],
    ]);
  });

  it('un sticker pasa de un arma a otra', async () => {
    const r = await req('PUT', '/api/v1/shop/csgo/items/csgo-skin-awp-344/stickers', { token: vip.token, body: { stickers: ['csgo-sticker-13'] } });
    expect(r.status).toBe(200);
    const items = r.body.items as { slot: string; stickers: { pos: number; id: string }[] }[];
    expect(items.find((i) => i.slot === 'weapon_awp')!.stickers.map((s) => [s.pos, s.id])).toEqual([[0, 'csgo-sticker-13']]);
    expect(items.find((i) => i.slot === 'weapon_ak47')!.stickers.map((s) => s.id)).toEqual(['csgo-sticker-37']);
  });

  it('rechaza un nombre con comillas y stickers repetidos', async () => {
    expect((await req('PUT', '/api/v1/shop/csgo/items/csgo-skin-ak47-801/mods', { token: vip.token, body: { name: 'hola"', stattrak: true } })).status).toBe(400);
    const dup = await req('PUT', '/api/v1/shop/csgo/items/csgo-skin-ak47-801/stickers', {
      token: vip.token, body: { stickers: ['csgo-sticker-37', 'csgo-sticker-37'] },
    });
    expect(dup.status).toBe(400);
  });

  it('las kills del servidor aparecen en la web', async () => {
    const db = admin();
    const token = `tok-${crypto.randomUUID()}`;
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))))
      .map((b) => b.toString(16).padStart(2, '0')).join('');
    check(await db.from('game_servers').insert({ name: `csgo ${token.slice(4, 10)}`, token_hash: hash, game: 'csgo' } as never));
    const sid32 = `STEAM_1:${Number(BigInt(vipSteam) % 2n)}:${(BigInt(vipSteam) - 76561197960265728n) / 2n}`;
    const r = await db.rpc('csstv_stattrak' as never, { p_token: token, p_steam: sid32, p_kills: { weapon_ak47: 3 } } as never);
    check(r);
    const lo = await req('GET', '/api/v1/shop/csgo/loadout', { token: vip.token });
    expect(lo.body.items.find((i: { slot: string }) => i.slot === 'weapon_ak47').kills).toBe(3);
  });
});
