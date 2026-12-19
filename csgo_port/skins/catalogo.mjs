// Arma el catálogo de cuchillos y skins de CS:GO para la tienda (replanteo 179) a partir de los archivos del juego.
// Uso: node catalogo.mjs "<carpeta csgo del servidor>" <salida>
//   <salida>/catalogo_csgo.json  los cuchillos y las skins (lo usa la web)
//   <salida>/catalogo_csgo.sql   los insert de shop_items
//   <salida>/catalogo_guantes.sql   los de los guantes (van después del 192)
//   <salida>/catalogo_colecciones.sql   el torneo o la cápsula de cada sticker (replanteo 198)
// Cuchillos: los de items_game (prefab melee) menos el de siempre, el del T, el dorado y el de la Danger Zone.
// Skins: las combinaciones arma + paint kit que el juego tiene (alternate_icons2), con la rareza de paint_kits_rarity
// y el nombre de csgo_english.txt. Precios: ver PRECIOS (en mixes). `icon`: el nombre de su imagen en el juego
// (resource/flash/econ/default_generated/<icon>_light_large.png), que imagenes.mjs pasa a la web.
import fs from 'node:fs';
import path from 'node:path';
import { readVpk } from './vpk.mjs';

const [dir, out] = process.argv.slice(2);
if (!dir || !out) { console.error('Uso: node catalogo.mjs <carpeta csgo> <salida>'); process.exit(1); }

// KeyValues de Valve: claves repetidas se juntan en un arreglo de bloques.
function parseKV(text) {
  let i = 0;
  const tok = () => {
    for (;;) {
      while (i < text.length && /\s/.test(text[i])) i++;
      if (text.startsWith('//', i)) { while (i < text.length && text[i] !== '\n') i++; continue; }
      break;
    }
    if (i >= text.length) return null;
    const c = text[i];
    if (c === '{' || c === '}') { i++; return c; }
    if (c === '"') {
      let s = ''; i++;
      while (i < text.length && text[i] !== '"') { if (text[i] === '\\' && i + 1 < text.length) { s += text[i + 1]; i += 2; } else s += text[i++]; }
      i++; return { s };
    }
    let s = ''; while (i < text.length && !/[\s{}"]/.test(text[i])) s += text[i++]; return { s };
  };
  const block = () => {
    const o = {};
    for (;;) {
      const k = tok();
      if (k === null || k === '}') return o;
      const v = tok();
      const val = v === '{' ? block() : v.s;
      // [$WIN32] y similares después del valor
      const save = i; const t = tok(); if (!(t && t.s && /^\[.*\]$/.test(t.s))) i = save;
      const key = k.s;
      if (key in o) { if (!Array.isArray(o[key]) || !o[key].__multi) { const a = [o[key]]; a.__multi = true; o[key] = a; } o[key].push(val); }
      else o[key] = val;
    }
  };
  return block();
}
const all = (v) => (v === undefined ? [] : Array.isArray(v) && v.__multi ? v : [v]);
const merge = (v) => Object.assign({}, ...all(v));

const igText = fs.readFileSync(path.join(dir, 'scripts/items/items_game.txt'), 'utf8');
const ig = parseKV(igText).items_game;
const eng = parseKV(fs.readFileSync(path.join(dir, 'resource/csgo_english.txt'), 'utf16le').replace(/^\uFEFF/, ''));
const tokens = {};
for (const [k, v] of Object.entries(merge(eng.lang?.Tokens ?? eng.Lang?.Tokens))) tokens[k.toLowerCase()] = v;
const tr = (t) => (t && t.startsWith('#') ? tokens[t.slice(1).toLowerCase()] : undefined);

const prefabs = merge(ig.prefabs);
const items = merge(ig.items);
const prefabChain = (p) => { const r = []; while (p && prefabs[p]) { r.push(p); p = prefabs[p].prefab; } return r; };
const itemName = (it) => tr(it.item_name) ?? tr(prefabChain(it.prefab).map((p) => prefabs[p].item_name).find(Boolean));

// Armas y cuchillos con su índice.
const weapons = {};   // clase → { def, name, knife }
for (const [def, it] of Object.entries(items)) {
  if (!/^\d+$/.test(def) || !it.name?.startsWith('weapon_')) continue;
  const chain = prefabChain(it.prefab);
  const knife = chain.includes('melee') || chain.includes('melee_unusual') || /^weapon_(knife|bayonet)/.test(it.name);
  weapons[it.name] = { def: Number(def), name: itemName(it) ?? it.name, knife };
}
const SIN = new Set(['weapon_knife', 'weapon_knife_t', 'weapon_knifegg', 'weapon_knife_ghost', 'weapon_melee', 'weapon_axe', 'weapon_hammer', 'weapon_spanner', 'weapon_fists', 'weapon_taser', 'weapon_breachcharge', 'weapon_bumpmine', 'weapon_shield', 'weapon_tablet', 'weapon_healthshot', 'weapon_snowball', 'weapon_c4']);
const knives = Object.entries(weapons).filter(([c, w]) => w.knife && !SIN.has(c)).sort((a, b) => a[1].def - b[1].def);

// Paint kits y rareza.
const kits = {};   // nombre → { id, name }
for (const pk of all(ig.paint_kits)) for (const [id, k] of Object.entries(pk)) if (/^\d+$/.test(id) && Number(id) > 0 && k.name) kits[k.name] = { id: Number(id), name: tr(k.description_tag) ?? k.name };
const rarity = merge(ig.paint_kits_rarity);
// La rareza de cada skin es la de la lista de la caja o colección donde sale ("set_…_ancient" { "[cu_ak47_asiimov]weapon_ak47" … }):
// la del paint kit sola no alcanza (la AK-47 | Asiimov es Encubierta y su paint kit, Clasificada). Las de cuchillo son ★.
const skinRarity = {};
for (const m of igText.matchAll(/"([a-z0-9_]+?)_(common|uncommon|rare|mythical|legendary|ancient|immortal)"\s*\{([^{}]*)\}/g))
  for (const e of m[3].matchAll(/"\[([^\]]+)\](weapon_[a-z0-9_]+)"/g)) skinRarity[e[2] + '_' + e[1]] ??= m[2];

// Las variantes que el juego llama igual (las fases del Doppler y del Gamma Doppler y sus gemas) llevan el nombre de
// la variante, para distinguirlas en la tienda.
const variant = (kit) => {
  const f = /phase(\d)/.exec(kit);
  if (f) return ` (Fase ${f[1]})`;
  for (const [k, v] of [['ruby', 'Rubí'], ['sapphire', 'Zafiro'], ['blackpearl', 'Perla negra'], ['emerald', 'Esmeralda']])
    if (kit.includes(k + '_marbleized')) return ` (${v})`;
  return '';
};

// Combinaciones arma + paint kit (las que tienen ícono en el juego).
const classes = Object.keys(weapons).sort((a, b) => b.length - a.length);
const skins = [];
const seen = new Set();
for (const v of Object.values(merge(ig.alternate_icons2?.weapon_icons ?? {}))) {
  const m = /^econ\/default_generated\/(weapon_[a-z0-9_]+)_light$/.exec(v.icon_path ?? '');
  if (!m) continue;
  const cls = classes.find((c) => m[1].startsWith(c + '_'));
  if (!cls || SIN.has(cls) && cls !== 'weapon_taser') continue;
  if (cls === 'weapon_taser') continue;
  const kit = m[1].slice(cls.length + 1);
  if (!kits[kit] || seen.has(cls + '|' + kit)) continue;
  seen.add(cls + '|' + kit);
  skins.push({ weapon: cls, kit, icon: m[1], paint_kit: kits[kit].id, rarity: weapons[cls].knife ? 'unusual' : skinRarity[m[1]] ?? rarity[kit] ?? 'common', knife: weapons[cls].knife,
               name: `${weapons[cls].name} | ${kits[kit].name}${variant(kit)}` });
}
skins.sort((a, b) => a.weapon.localeCompare(b.weapon) || a.name.localeCompare(b.name));

// Precios: cuchillos en puntos (más baratos siendo VIP); skins en monedas VIP según la rareza.
// Precios (Kyan, 2026-12-03: "tiene que valer mucho, que se sienta reconfortante el esfuerzo"). Un mix da en promedio
// 25 puntos (20, más 10 si se gana) y, siendo VIP, también 25 monedas VIP: los precios se piensan en mixes.
//   Cuchillos (puntos; siendo VIP, 20 % menos), por cuánto se buscan en el juego:
//     S 6000 (240 mixes): Butterfly, Karambit, M9 Bayonet. A 4500 (182): Bayonet, Talon, Skeleton, Stiletto.
//     B 3500 (140): Flip, Huntsman, Bowie, Falchion, Classic, Nomad, Paracord, Survival, Ursus. C 2500 (100): Gut, Navaja,
//     Shadow Daggers.
//   Skins de armas (monedas VIP), por rareza: Consumo 250 (10 mixes), Industrial 500 (20), Militar 1000 (40),
//     Restringida 1750 (70), Clasificada 3000 (120), Encubierta 5000 (200), Contrabando 8000 (320). Las armas más
//     buscadas (AK-47, AWP, M4A4, M4A1-S, Desert Eagle, USP-S y Glock-18) valen 20 % más.
//   Skins de cuchillo (monedas VIP; además hay que tener el cuchillo), por acabado: gemas (Rubí, Zafiro, Perla negra,
//     Esmeralda) 6000; las buscadas (Fade, Doppler, Gamma Doppler, Marble Fade, Tiger Tooth, Slaughter, Crimson Web, Lore,
//     Autotronic, Case Hardened) 3500; las de acero (Ultraviolet, Damascus Steel, Freehand, Black Laminate, Bright Water,
//     Night, Night Stripe, Blue Steel, Stained, Rust Coat) 2000; las de camuflaje 1200. Por el cuchillo: S ×1.25, A ×1.1,
//     B ×1, C ×0.85.
//   Todo redondeado a 50. Se cambian a mano desde Administración › Tienda.
//   Rebaja del 2026-12-13 (Daniel): sobre todo lo anterior (cuchillos, skins y stickers), lo que pasa de 2500 baja 40 % y
//   el resto 30 %, redondeado a 50 (rebaja). El precio VIP de los cuchillos sale del rebajado. Entre 2501 y 2999 no hay
//   nada, así que el orden se mantiene (2500 queda en 1750 y 3000 en 1800).
const KNIFE_TIER = {
  weapon_knife_butterfly: 'S', weapon_knife_karambit: 'S', weapon_knife_m9_bayonet: 'S',
  weapon_bayonet: 'A', weapon_knife_widowmaker: 'A', weapon_knife_skeleton: 'A', weapon_knife_stiletto: 'A',
  weapon_knife_gut: 'C', weapon_knife_gypsy_jackknife: 'C', weapon_knife_push: 'C',
};
const PRECIOS = {
  knife: { S: 6000, A: 4500, B: 3500, C: 2500 },
  knife_vip: 0.8,
  skin: { common: 250, uncommon: 500, rare: 1000, mythical: 1750, legendary: 3000, ancient: 5000, immortal: 8000 },
  top_weapons: new Set(['weapon_ak47', 'weapon_awp', 'weapon_m4a1', 'weapon_m4a1_silencer', 'weapon_deagle', 'weapon_usp_silencer', 'weapon_glock']),
  top_factor: 1.2,
  finish: [
    [6000, /\((Rubí|Zafiro|Perla negra|Esmeralda)\)$/],
    [3500, /\| (Fade|Doppler|Gamma Doppler|Marble Fade|Tiger Tooth|Slaughter|Crimson Web|Lore|Autotronic|Case Hardened)( \(|$)/],
    [2000, /\| (Ultraviolet|Damascus Steel|Freehand|Black Laminate|Bright Water|Night|Night Stripe|Blue Steel|Stained|Rust Coat)( \(|$)/],
    [1200, /./],
  ],
  knife_factor: { S: 1.25, A: 1.1, B: 1, C: 0.85 },
};
const r50 = (n) => Math.round(n / 50) * 50;
const rebaja = (n) => r50(n * (n > 2500 ? 0.6 : 0.7));
const tierOf = (cls) => KNIFE_TIER[cls] ?? 'B';
const knifePrice = (cls) => rebaja(PRECIOS.knife[tierOf(cls)]);
const skinPrice = (s) => {
  if (s.knife) return rebaja(r50(PRECIOS.finish.find(([, re]) => re.test(s.name))[0] * PRECIOS.knife_factor[tierOf(s.weapon)]));
  const base = PRECIOS.skin[s.rarity] ?? PRECIOS.skin.common;
  return rebaja(r50(base * (PRECIOS.top_weapons.has(s.weapon) ? PRECIOS.top_factor : 1)));
};
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const idKnife = (c) => `csgo-cuchillo-${slug(c.replace(/^weapon_(knife_)?/, ''))}`;
const idSkin = (s) => `csgo-skin-${slug(s.weapon.replace(/^weapon_(knife_)?/, ''))}-${s.paint_kit}`;

// Stickers para las armas (replanteo 182): los de sticker_kits con imagen de sticker en el juego, con los de equipos,
// torneos y los autógrafos de jugadores (tournament_player_id), sin los sprays (grafitis) ni los parches. Monedas VIP, por rareza: Básico 100, Alta calidad 150,
// Notable 400, Exótico 1000 y Extraordinario 2500 (4, 6, 16, 40 y 100 mixes siendo VIP). Los más buscados valen más.
const vpk = readVpk(path.join(dir, 'pak01_dir.vpk'));
const STICKER_PRICE = { common: 100, rare: 150, mythical: 400, legendary: 1000, ancient: 2500 };
const STICKER_SPECIAL = [
  [8000, /^kat2014_(ibuypower|titan|reason|dignitas|lgb|voxeminor)_holo$/],
  [5000, /^std_crown_foil$/],
  [3000, /^(comm01_howling_dawn|kat2014_.*_holo)$/],
];
// El torneo o la cápsula de cada sticker (replanteo 198): torneo<id> los de equipos, torneo<id>f los autógrafos, capsula<def> los de
// una cápsula (la primera que lo trae) y sueltos. Los nombres están en web/backend/src/lib/sticker-collections.ts.
const lootLists = merge(ig.client_loot_lists), revolving = merge(ig.revolving_loot_lists);
const inList = (l, seen = new Set()) => {
  if (seen.has(l)) return [];
  seen.add(l);
  return Object.keys(merge(lootLists[l])).flatMap((k) => /^\[(.+)\]sticker$/.exec(k)?.[1] ?? (lootLists[k] ? inList(k, seen) : []));
};
const capsuleOf = new Map();
for (const [def, it] of Object.entries(merge(ig.items))) {
  if (!/^crate_sticker_pack/.test(it.name ?? '')) continue;
  const serie = revolving[merge(merge(it.attributes)['set supply crate series']).value];
  for (const l of [it.loot_list_name, serie]) if (l) for (const s of inList(l)) if (!capsuleOf.has(s)) capsuleOf.set(s, def);
}
// Los que ninguna cápsula lista, pero son de una por su nombre.
const CAPSULE_BY_NAME = [[/^comm01_/, 4016], [/^team_roles_/, 4185]];
const collectionOf = (k) =>
  k.tournament_event_id ? `torneo${k.tournament_event_id}${Number(k.tournament_player_id) ? 'f' : ''}`
  : capsuleOf.has(k.name) ? `capsula${capsuleOf.get(k.name)}`
  : (CAPSULE_BY_NAME.find(([re]) => re.test(k.name))?.[1] ?? 0) ? `capsula${CAPSULE_BY_NAME.find(([re]) => re.test(k.name))[1]}`
  : 'sueltos';
const collections = new Map();
const stickers = [];
for (const blk of all(ig.sticker_kits)) for (const [id, k] of Object.entries(blk)) {
  if (!/^\d+$/.test(id) || !k.sticker_material || /^(spray|patch)_/.test(k.name)) continue;
  const img = `resource/flash/econ/stickers/${k.sticker_material.toLowerCase()}_large.png`;
  if (!vpk.files.has(img)) continue;
  const base = tr(k.item_name);
  if (!base) continue;
  // La versión pintada de los de equipo (<equipo>_graffiti) tiene el mismo texto en el juego: se distingue como las demás
  // versiones, "Astralis (Graffiti) | Atlanta 2017" (QA 2026-12-11).
  const name = /_graffiti$/.test(k.name) ? base.replace(/(?= \| |$)/, ' (Graffiti)') : base;
  const rar = STICKER_PRICE[k.item_rarity] ? k.item_rarity : 'rare';
  const special = STICKER_SPECIAL.find(([, re]) => re.test(k.name));
  const col = collectionOf(k);
  collections.set(col, [...(collections.get(col) ?? []), Number(id)]);
  stickers.push({ id: `csgo-sticker-${id}`, sticker_kit: Number(id), name: name.slice(0, 60), rarity: rar,
                  tournament: !!k.tournament_event_id, image: img, vip_price: rebaja(special ? special[0] : STICKER_PRICE[rar]) });
}
stickers.sort((a, b) => a.sticker_kit - b.sticker_kit);

// Guantes (replanteo 192): los de items_game con prefab hands_paintable y los acabados que tienen ícono con ellos. Solo VIP,
// todos al mismo precio (plan docs/bitacora/2026-12-18-csgo-guantes): el juego no da una rareza que los distinga.
const GLOVE_PRICE = 3000;
const gloveTypes = Object.entries(items)
  .filter(([def, it]) => /^\d+$/.test(def) && prefabChain(it.prefab).includes('hands_paintable'))
  .map(([def, it]) => ({ def: Number(def), cls: it.name, name: itemName(it).replace(/^★\s*/, '') }));
const gloves = [];
for (const v of Object.values(merge(ig.alternate_icons2?.weapon_icons ?? {}))) {
  const m = /^econ\/default_generated\/([a-z0-9_]+)_light$/.exec(v.icon_path ?? '');
  const t = m && gloveTypes.find((g) => m[1].startsWith(g.cls + '_'));
  const kit = t && kits[m[1].slice(t.cls.length + 1)];
  if (!kit || gloves.some((g) => g.def_index === t.def && g.paint_kit === kit.id)) continue;
  gloves.push({ id: `csgo-guantes-${t.def}-${kit.id}`, def_index: t.def, paint_kit: kit.id, rarity: 'unusual',
                name: `${t.name} | ${kit.name}`, icon: m[1], vip_price: GLOVE_PRICE });
}
gloves.sort((a, b) => a.name.localeCompare(b.name));

const catalog = {
  knives: knives.map(([c, w]) => ({ id: idKnife(c), weapon: c, def_index: w.def, name: w.name, price: knifePrice(c), vip_points_price: r50(knifePrice(c) * PRECIOS.knife_vip) })),
  skins: skins.map((s) => ({ id: idSkin(s), weapon: s.weapon, paint_kit: s.paint_kit, rarity: s.rarity, name: s.name.slice(0, 60), icon: s.icon,
                             vip_price: skinPrice(s) })),
  stickers,
  gloves,
};
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'catalogo_csgo.json'), JSON.stringify(catalog, null, 1) + '\n');

const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const rows = [
  ...catalog.knives.map((k, n) => `(${q(k.id)}, 'knife', ${q(k.name)}, 'csgo', ${q(k.weapon)}, ${k.def_index}, null, null, false, ${k.price}, null, ${k.vip_points_price}, ${n})`),
  ...catalog.skins.map((s, n) => `(${q(s.id)}, 'skin', ${q(s.name)}, 'csgo', ${q(s.weapon)}, null, ${s.paint_kit}, ${q(s.rarity)}, true, null, ${s.vip_price}, null, ${1000 + n})`),
];
// Los guantes, en otro archivo: van después del 192 (el tipo glove).
fs.writeFileSync(path.join(out, 'catalogo_guantes.sql'),
  `-- Generado por csgo_port/skins/catalogo.mjs (CS:GO 1.38.8.1). ${gloves.length} guantes. Va después del 192.\n` +
  `insert into public.shop_items (id, kind, name, game, def_index, paint_kit, rarity, vip_only, vip_price, sort) values\n` +
  gloves.map((g, n) => `(${q(g.id)}, 'glove', ${q(g.name)}, 'csgo', ${g.def_index}, ${g.paint_kit}, ${q(g.rarity)}, true, ${g.vip_price}, ${500 + n})`).join(',\n') +
  '\non conflict (id) do nothing;\n');
console.log(`${gloves.length} guantes`);
// Los stickers, en otro archivo: van después del 182 (sticker_kit y el tipo weapon_sticker).
fs.writeFileSync(path.join(out, 'catalogo_stickers.sql'),
  `-- Generado por csgo_port/skins/catalogo.mjs (CS:GO 1.38.8.1). ${stickers.length} stickers. Va después del 182.\n` +
  `insert into public.shop_items (id, kind, name, game, sticker_kit, rarity, vip_only, vip_price, sort) values\n` +
  stickers.map((s, n) => `(${q(s.id)}, 'weapon_sticker', ${q(s.name)}, 'csgo', ${s.sticker_kit}, ${q(s.rarity)}, true, ${s.vip_price}, ${5000 + n})`).join(',\n') +
  '\non conflict (id) do nothing;\n');
fs.writeFileSync(path.join(out, 'catalogo_colecciones.sql'),
  `-- Generado por csgo_port/skins/catalogo.mjs. La colección de ${stickers.length} stickers (replanteo 198).\n` +
  `update public.shop_items i set collection = v.c from (values\n` +
  [...collections].sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }))
    .map(([c, kits]) => `('${c}', '{${kits.sort((a, b) => a - b).join(',')}}'::int[])`).join(',\n') +
  `\n) v(c, kits) where i.kind = 'weapon_sticker' and i.sticker_kit = any(v.kits);\n`);
console.log(`${collections.size} colecciones`);
console.log(`${stickers.length} stickers`, JSON.stringify(stickers.reduce((r, s) => ((r[s.rarity] = (r[s.rarity] ?? 0) + 1), r), {})));
fs.writeFileSync(path.join(out, 'catalogo_csgo.sql'),
  `-- Generado por csgo_port/skins/catalogo.mjs (CS:GO 1.38.8.1). ${catalog.knives.length} cuchillos y ${catalog.skins.length} skins.\n` +
  `insert into public.shop_items (id, kind, name, game, weapon, def_index, paint_kit, rarity, vip_only, price, vip_price, vip_points_price, sort) values\n` +
  rows.join(',\n') + '\non conflict (id) do nothing;\n');
console.log(`${catalog.knives.length} cuchillos, ${catalog.skins.length} skins (${skins.filter((s) => s.knife).length} de cuchillo)`);
console.log(catalog.knives.map((k) => `${k.def_index} ${k.weapon} ${k.name}`).join('\n'));
const r = {}; for (const s of catalog.skins) r[s.rarity] = (r[s.rarity] ?? 0) + 1; console.log(JSON.stringify(r));
console.log(catalog.skins.slice(0, 3), catalog.skins.filter((s) => s.weapon === 'weapon_knife_karambit').slice(0, 2));
