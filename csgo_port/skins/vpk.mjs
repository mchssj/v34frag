// Lector mínimo de VPK de Valve (versión 1 y 2), sin dependencias: lista y saca archivos de pak01_dir.vpk.
// Uso:
//   node vpk.mjs <pak01_dir.vpk> list <prefijo>
//   node vpk.mjs <pak01_dir.vpk> extract <prefijo> <regex> <salida>
import fs from 'node:fs';
import path from 'node:path';

export function readVpk(dirFile) {
  const buf = fs.readFileSync(dirFile);
  if (buf.readUInt32LE(0) !== 0x55aa1234) throw new Error('no es un VPK');
  const version = buf.readUInt32LE(4);
  const treeSize = buf.readUInt32LE(8);
  const headerSize = version === 2 ? 28 : 12;
  let i = headerSize;
  const str = () => { const e = buf.indexOf(0, i); const s = buf.toString('latin1', i, e); i = e + 1; return s; };
  const files = new Map();
  for (;;) {
    const ext = str(); if (!ext) break;
    for (;;) {
      const dir = str(); if (!dir) break;
      for (;;) {
        const name = str(); if (!name) break;
        const preloadBytes = buf.readUInt16LE(i + 4);
        const archive = buf.readUInt16LE(i + 6);
        const offset = buf.readUInt32LE(i + 8);
        const length = buf.readUInt32LE(i + 12);
        i += 18;
        const preload = buf.subarray(i, i + preloadBytes); i += preloadBytes;
        const full = (dir === ' ' ? '' : dir + '/') + name + (ext === ' ' ? '' : '.' + ext);
        files.set(full.toLowerCase(), { archive, offset, length, preload });
      }
    }
  }
  const dataStart = headerSize + treeSize;
  const base = dirFile.replace(/_dir\.vpk$/, '');
  const fds = new Map();
  const read = (f) => {
    const e = files.get(f.toLowerCase()); if (!e) return null;
    if (!e.length) return Buffer.from(e.preload);
    let data;
    if (e.archive === 0x7fff) data = buf.subarray(dataStart + e.offset, dataStart + e.offset + e.length);
    else {
      const name = `${base}_${String(e.archive).padStart(3, '0')}.vpk`;
      if (!fds.has(name)) fds.set(name, fs.openSync(name, 'r'));
      data = Buffer.alloc(e.length); fs.readSync(fds.get(name), data, 0, e.length, e.offset);
    }
    return Buffer.concat([e.preload, data]);
  };
  return { files, read };
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` || process.argv[1].endsWith('vpk.mjs')) {
  const [file, cmd, prefix, re, out] = process.argv.slice(2);
  if (!file || !cmd) { console.error('Uso: node vpk.mjs <pak01_dir.vpk> list|extract <prefijo> [regex] [salida]'); process.exit(1); }
  const v = readVpk(file);
  const sel = [...v.files.keys()].filter((f) => f.startsWith((prefix ?? '').toLowerCase()) && (!re || new RegExp(re).test(f)));
  if (cmd === 'list') console.log(sel.join('\n'));
  else for (const f of sel) { const d = path.join(out, path.basename(f)); fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(d, v.read(f)); }
}
