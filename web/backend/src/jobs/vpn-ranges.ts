// Listas de VPN, datacenters y relevos (replanteo 165, plan docs/bitacora/2026-11-28-bloqueo-vpn). El timer del VPS
// (scripts/vpn-tick.mts, una vez por día) baja cada fuente, la valida, une los rangos contiguos (iCloud Private Relay trae
// 285 mil líneas que quedan en ~14 mil) y la carga con vpn_ranges_replace(). Una fuente que falla se deja como estaba: la
// base tampoco la cambia si trae menos de la mitad de los rangos que tenía.

export type Category = 'vpn' | 'datacenter' | 'relevo';
export type Source = { source: string; category: Category; urls: string[]; fixed?: string[] };

const X4B = 'https://raw.githubusercontent.com/X4BNet/lists_vpn/main/output';

export const SOURCES: Source[] = [
  // X4BNet lists_vpn (MIT). La de datacenters incluye también las VPN: en la base gana 'vpn'.
  { source: 'x4b_vpn', category: 'vpn', urls: [`${X4B}/vpn/ipv4.txt`, `${X4B}/vpn/ipv6.txt`] },
  { source: 'x4b_datacenter', category: 'datacenter', urls: [`${X4B}/datacenter/ipv4.txt`, `${X4B}/datacenter/ipv6.txt`] },
  // La lista oficial de salida de iCloud Private Relay (CSV: rango,país,región,ciudad,).
  { source: 'icloud_relay', category: 'relevo', urls: ['https://mask-api.icloud.com/egress-ip-ranges.csv'] },
  // shortcut: Cloudflare no publica los rangos de salida de WARP; estos son los conocidos (AS13335). Revisar en
  // Administración › VPN si aparecen usuarios de WARP marcados como datacenter.
  { source: 'cloudflare_warp', category: 'relevo', urls: [], fixed: ['104.28.0.0/16', '2a09:bac0::/29'] },
];

/** Los rangos del proxy de Cloudflare: nunca se marcan (plan, sección 2). Si no se pueden bajar, no se carga nada. */
export const CLOUDFLARE_PROXY = ['https://www.cloudflare.com/ips-v4', 'https://www.cloudflare.com/ips-v6'];
/** MVZG (los servidores #1, #2 y #3). El VPS va en VPN_NEVER, del entorno. */
export const NEVER = ['190.104.34.3/32'];

/** Menos rangos que esto es una descarga rota, no una lista. */
export const MIN_RANGES = 100;

// ---------- direcciones ----------

const V4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

function v4ToBig(ip: string): bigint | null {
  const m = V4.exec(ip);
  if (!m) return null;
  let n = 0n;
  for (const x of m.slice(1)) {
    const b = Number(x);
    if (b > 255) return null;
    n = (n << 8n) | BigInt(b);
  }
  return n;
}

function v6ToBig(ip: string): bigint | null {
  if (!/^[0-9a-fA-F:]+$/.test(ip) || ip.split('::').length > 2) return null;
  const [head, tail] = ip.split('::') as [string, string?];
  const a = head ? head.split(':') : [];
  const b = tail ? tail.split(':') : [];
  const groups = tail === undefined ? a : [...a, ...Array<string>(8 - a.length - b.length).fill('0'), ...b];
  if (groups.length !== 8 || groups.some((g) => !/^[0-9a-fA-F]{1,4}$/.test(g))) return null;
  return groups.reduce((n, g) => (n << 16n) | BigInt(parseInt(g, 16)), 0n);
}

const fmtV4 = (n: bigint) => [24n, 16n, 8n, 0n].map((s) => String((n >> s) & 255n)).join('.');
// Sin "::": la base lo normaliza igual y así no hace falta comprimir.
const fmtV6 = (n: bigint) => Array.from({ length: 8 }, (_, i) => ((n >> BigInt((7 - i) * 16)) & 0xffffn).toString(16)).join(':');

type Range = { v6: boolean; start: bigint; end: bigint };

/** "1.2.3.0/24" o "2001:db8::/32" (sin prefijo, una sola IP) a un intervalo; null si no es válido. */
export function parseCidr(text: string): Range | null {
  const [ip, len, extra] = text.trim().split('/');
  if (!ip || extra !== undefined) return null;
  const v6 = ip.includes(':');
  const bits = v6 ? 128 : 32;
  const n = v6 ? v6ToBig(ip) : v4ToBig(ip);
  const m = len === undefined ? bits : /^\d{1,3}$/.test(len) ? Number(len) : -1;
  if (n === null || m < 0 || m > bits) return null;
  const size = 1n << BigInt(bits - m);
  const start = n & ~(size - 1n);
  return { v6, start, end: start + size - 1n };
}

/** Un intervalo a la menor cantidad de CIDR que lo cubren exactamente. */
export function toCidrs({ v6, start, end }: Range): string[] {
  const bits = v6 ? 128n : 32n;
  const out: string[] = [];
  let s = start;
  while (s <= end) {
    let m = bits;
    // El bloque más grande alineado en s que no se pasa de end.
    while (m > 0n) {
      const size = 1n << (bits - m + 1n);
      if (s % size !== 0n || s + size - 1n > end) break;
      m--;
    }
    out.push(`${v6 ? fmtV6(s) : fmtV4(s)}/${m}`);
    s += 1n << (bits - m);
  }
  return out;
}

/** Une los rangos repetidos, contenidos y contiguos. */
export function aggregate(ranges: Range[]): string[] {
  const out: string[] = [];
  for (const v6 of [false, true]) {
    const sorted = ranges.filter((r) => r.v6 === v6).sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
    const merged: Range[] = [];
    for (const r of sorted) {
      const last = merged.at(-1);
      if (last && r.start <= last.end + 1n) {
        if (r.end > last.end) last.end = r.end;
      } else merged.push({ ...r });
    }
    for (const r of merged) out.push(...toCidrs(r));
  }
  return out;
}

/** Las líneas de una lista (o la primera columna de un CSV), sin vacías ni comentarios. */
export function parseList(text: string): { ranges: Range[]; invalid: number } {
  const ranges: Range[] = [];
  let invalid = 0;
  for (const line of text.split(/\r?\n/)) {
    const field = line.split(',')[0]!.trim();
    if (!field || field.startsWith('#')) continue;
    const r = parseCidr(field);
    if (r) ranges.push(r);
    else invalid++;
  }
  return { ranges, invalid };
}

// ---------- la corrida ----------

type Fetch = (url: string) => Promise<{ ok: boolean; status: number; text(): Promise<string> }>;
type Rpc = (fn: 'vpn_ranges_replace', args: { p_source: string; p_category: Category; p_cidrs: string[]; p_never: string[] }) =>
  PromiseLike<{ data: unknown; error: { code?: string; message: string } | null }>;

async function download(fetchFn: Fetch, url: string): Promise<string> {
  const r = await fetchFn(url);
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.text();
}

/** Los rangos de una fuente, validados y unidos. Tira un error si la descarga está rota. */
export async function loadSource(fetchFn: Fetch, s: Source): Promise<string[]> {
  const ranges: Range[] = [];
  for (const f of s.fixed ?? []) ranges.push(parseCidr(f)!);
  for (const url of s.urls) {
    const { ranges: got, invalid } = parseList(await download(fetchFn, url));
    // Alguna línea rara se tolera; muchas son un formato que cambió.
    if (invalid > Math.max(10, got.length / 100)) throw new Error(`${url}: ${invalid} líneas inválidas de ${got.length + invalid}`);
    for (const r of got) ranges.push(r); // push(...got) revienta la pila con las 285 mil líneas de iCloud
  }
  if (s.urls.length && ranges.length < MIN_RANGES) throw new Error(`trajo solo ${ranges.length} rangos`);
  return aggregate(ranges);
}

/**
 * Baja y carga todas las fuentes. Devuelve una línea por fuente para el log. Si una falla, sigue con las otras; si no se
 * pueden bajar los rangos de Cloudflare (los que nunca se marcan), no carga nada.
 */
export async function runVpnTick(fetchFn: Fetch, rpc: Rpc, extraNever: string[] = []): Promise<{ lines: string[]; failed: number }> {
  const never = [...NEVER, ...extraNever];
  for (const url of CLOUDFLARE_PROXY) {
    const { ranges, invalid } = parseList(await download(fetchFn, url));
    if (invalid || !ranges.length) throw new Error(`${url}: lista de Cloudflare inválida`);
    never.push(...aggregate(ranges));
  }
  for (const n of never) if (!parseCidr(n)) throw new Error(`IP inválida en las que nunca se marcan: ${n}`);

  const lines: string[] = [];
  let failed = 0;
  for (const s of SOURCES) {
    try {
      const cidrs = await loadSource(fetchFn, s);
      const { data, error } = await rpc('vpn_ranges_replace', { p_source: s.source, p_category: s.category, p_cidrs: cidrs, p_never: never });
      if (error) throw new Error(`${error.code ?? ''} ${error.message}`.trim());
      const r = data as { status: string; before: number; after: number };
      if (r.status !== 'ok') failed++;
      lines.push(`${s.source}: ${r.status} (${r.before} -> ${r.after})`);
    } catch (e) {
      failed++;
      lines.push(`${s.source}: sin cambios, ${(e as Error).message}`);
    }
  }
  return { lines, failed };
}
