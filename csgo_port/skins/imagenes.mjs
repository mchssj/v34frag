// Imágenes de la tienda de CS:GO: las saca del cliente de CS:GO (pak01_dir.vpk) y las pasa a WebP de 320×240,
// con el navegador (Edge o Chromium por Playwright), sin instalar nada más.
//
// Uso: node imagenes.mjs "<carpeta csgo del cliente>" <playwright> <salida> [stickers|guantes]
//   con "stickers", solo las de los stickers (replanteo 182); con "guantes", solo las de los guantes (replanteo 192)
//   <salida>/<id del artículo>.webp   cada skin y cada cuchillo del catálogo (catalogo_csgo.json)
//   <salida>/weapon_<arma>.webp       cada arma sin skin, para el selector de armas
//   <salida>/csgo-sticker-<kit>.webp  cada sticker (200×150)
//
// La web las sirve desde /csgo/ (web/frontend/public/csgo/, ver el parche de la tienda).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readVpk } from './vpk.mjs';

const [dir, pw, out, only] = process.argv.slice(2);
if (!dir || !pw || !out) { console.error('Uso: node imagenes.mjs <carpeta csgo> <playwright> <salida>'); process.exit(1); }
const { chromium } = createRequire(import.meta.url)(pw);
const here = path.dirname(fileURLToPath(import.meta.url));
const cat = JSON.parse(fs.readFileSync(path.join(here, 'catalogo_csgo.json'), 'utf8'));
const vpk = readVpk(path.join(dir, 'pak01_dir.vpk'));

let jobs = [];   // [archivo de salida, ruta en el vpk, ancho, alto]
for (const s of cat.skins) jobs.push([`${s.id}.webp`, `resource/flash/econ/default_generated/${s.icon}_light_large.png`]);
const clases = new Set([...cat.knives.map((k) => k.weapon), ...cat.skins.map((s) => s.weapon)]);
for (const k of cat.knives) jobs.push([`${k.id}.webp`, `resource/flash/econ/weapons/base_weapons/${k.weapon}.png`]);
for (const c of clases) jobs.push([`${c}.webp`, `resource/flash/econ/weapons/base_weapons/${c}.png`]);
if (only) jobs = [];
if (only !== 'stickers') for (const g of cat.gloves ?? []) jobs.push([`${g.id}.webp`, `resource/flash/econ/default_generated/${g.icon}_light_large.png`]);
if (only !== 'guantes') for (const s of cat.stickers ?? []) jobs.push([`${s.id}.webp`, s.image, 200, 150]);

const faltan = jobs.filter(([, f]) => !vpk.files.has(f));
if (faltan.length) console.warn('sin imagen en el juego:', faltan.map(([o]) => o).join(', '));

fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'msedge' });
const p = await b.newPage();
await p.setContent('<html></html>');
let total = 0;
const todo = jobs.filter(([, f]) => vpk.files.has(f));
for (let i = 0; i < todo.length; i += 40) {
  const lote = todo.slice(i, i + 40).map(([o, f, w = 320, h = 240]) => [o, vpk.read(f).toString('base64'), w, h]);
  const res = await p.evaluate(async (lote) => {
    const r = [];
    for (const [o, b64, w, h] of lote) {
      const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const bmp = await createImageBitmap(new Blob([bin], { type: 'image/png' }));
      const c = new OffscreenCanvas(w, h);
      c.getContext('2d').drawImage(bmp, 0, 0, w, h);
      const blob = await c.convertToBlob({ type: 'image/webp', quality: 0.8 });
      const buf = new Uint8Array(await blob.arrayBuffer());
      let s = ''; for (const x of buf) s += String.fromCharCode(x);
      r.push([o, btoa(s)]);
    }
    return r;
  }, lote);
  for (const [o, b64] of res) { const d = Buffer.from(b64, 'base64'); total += d.length; fs.writeFileSync(path.join(out, o), d); }
}
await b.close();
console.log(`${todo.length} imágenes, ${(total / 1048576).toFixed(1)} MB`);
