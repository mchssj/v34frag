import { describe, expect, it, vi } from 'vitest';
import { aggregate, loadSource, parseCidr, parseList, runVpnTick, SOURCES, toCidrs } from '../../src/jobs/vpn-ranges';

const ranges = (...c: string[]) => c.map((x) => parseCidr(x)!);

describe('parseCidr', () => {
  it('acepta IPv4, IPv6 e IPs sueltas, y normaliza a la red', () => {
    expect(toCidrs(parseCidr('1.2.3.7/24')!)).toEqual(['1.2.3.0/24']);
    expect(toCidrs(parseCidr('5.6.7.8')!)).toEqual(['5.6.7.8/32']);
    expect(toCidrs(parseCidr('2001:db8::/32')!)).toEqual(['2001:db8:0:0:0:0:0:0/32']);
    expect(toCidrs(parseCidr('::1')!)).toEqual(['0:0:0:0:0:0:0:1/128']);
  });
  it('rechaza lo que no es un rango', () => {
    for (const x of ['', '1.2.3.256/24', '1.2.3.0/33', '1.2.3/24', 'hola', '2001:db8::1::/64', '1.2.3.0/24/1', '2001:db8::/129', '1.2.3.0/x'])
      expect(parseCidr(x), x).toBeNull();
  });
});

describe('aggregate', () => {
  it('une contiguos, contenidos y repetidos', () => {
    expect(aggregate(ranges('10.0.0.0/25', '10.0.0.128/25', '10.0.0.5/32', '10.0.0.0/25'))).toEqual(['10.0.0.0/24']);
  });
  it('un intervalo no alineado da varios CIDR exactos', () => {
    // 10.0.0.1 a 10.0.0.6
    expect(aggregate(ranges('10.0.0.1/32', '10.0.0.2/31', '10.0.0.4/31', '10.0.0.6/32'))).toEqual(['10.0.0.1/32', '10.0.0.2/31', '10.0.0.4/31', '10.0.0.6/32']);
  });
  it('separa IPv4 de IPv6 y une IPv6', () => {
    expect(aggregate(ranges('2001:db8::/33', '2001:db8:8000::/33', '1.0.0.0/8'))).toEqual(['1.0.0.0/8', '2001:db8:0:0:0:0:0:0/32']);
  });
  it('no une rangos con un hueco', () => {
    expect(aggregate(ranges('10.0.0.0/24', '10.0.2.0/24'))).toEqual(['10.0.0.0/24', '10.0.2.0/24']);
  });
});

describe('parseList', () => {
  it('lee la primera columna de un CSV y se saltea vacías y comentarios', () => {
    const r = parseList('# hola\n172.224.226.0/27,GB,GB-EN,London,\r\n\n2a02:26f7:b3c0:4000::/64,DE,DE-BE,Berlin,\nbasura\n');
    expect(r.ranges).toHaveLength(2);
    expect(r.invalid).toBe(1);
  });
});

const big = (n: number, v6 = false) =>
  Array.from({ length: n }, (_, i) => (v6 ? `2001:db8:${i.toString(16)}::/48` : `10.${i >> 8}.${i & 255}.0/24`)).join('\n');
// Rangos separados por un hueco, para que no se unan.
const spaced = (n: number) => Array.from({ length: n }, (_, i) => `10.${i >> 7}.${(i & 127) * 2}.0/24`).join('\n');

describe('loadSource', () => {
  const ok = (body: string) => async () => ({ ok: true, status: 200, text: async () => body });
  it('falla con pocas líneas, muchas inválidas o un HTTP malo', async () => {
    const s = { source: 'x', category: 'vpn' as const, urls: ['u'] };
    await expect(loadSource(ok('10.0.0.0/8'), s)).rejects.toThrow(/solo 1/);
    await expect(loadSource(ok(`${spaced(200)}\n${'x\n'.repeat(20)}`), s)).rejects.toThrow(/inválidas/);
    await expect(loadSource(async () => ({ ok: false, status: 503, text: async () => '' }), s)).rejects.toThrow(/503/);
    expect(await loadSource(ok(spaced(200)), s)).toHaveLength(200);
  });
  it('aguanta una lista del tamaño de la de iCloud (300 mil líneas)', async () => {
    const body = Array.from({ length: 300_000 }, (_, i) => `2001:db8:${(i >> 16).toString(16)}:${(i & 0xffff).toString(16)}::/64,AR,AR-C,X,`).join('\n');
    expect(await loadSource(ok(body), { source: 'x', category: 'relevo', urls: ['u'] })).toHaveLength(8); // 300000 bloques /64 contiguos = 8 CIDR (popcount)
  });
  it('una fuente fija no baja nada', async () => {
    const warp = SOURCES.find((s) => s.source === 'cloudflare_warp')!;
    const f = vi.fn();
    expect(await loadSource(f, warp)).toEqual(['104.28.0.0/16', '2a09:bac0:0:0:0:0:0:0/29']);
    expect(f).not.toHaveBeenCalled();
  });
});

describe('runVpnTick', () => {
  const cf = { 'https://www.cloudflare.com/ips-v4': '173.245.48.0/20\n104.16.0.0/13', 'https://www.cloudflare.com/ips-v6': '2400:cb00::/32' };
  const fetchWith = (fail: string[] = []) => async (url: string) => {
    if (fail.some((f) => url.includes(f))) return { ok: false, status: 500, text: async () => '' };
    const body = (cf as Record<string, string>)[url] ?? (url.endsWith('ipv6.txt') ? big(50, true) : spaced(200));
    return { ok: true, status: 200, text: async () => body };
  };

  it('carga cada fuente con nuestras IPs y las de Cloudflare como excluidas', async () => {
    const rpc = vi.fn(async () => ({ data: { status: 'ok', before: 0, after: 1 }, error: null }));
    const r = await runVpnTick(fetchWith(), rpc, ['203.0.113.9']);
    expect(r.failed).toBe(0);
    expect(rpc).toHaveBeenCalledTimes(SOURCES.length);
    const args = (rpc.mock.calls[0] as unknown as [string, { p_never: string[]; p_source: string }])[1];
    expect(args.p_source).toBe('x4b_vpn');
    expect(args.p_never).toEqual(expect.arrayContaining(['190.104.34.3/32', '203.0.113.9', '104.16.0.0/13', '2400:cb00:0:0:0:0:0:0/32']));
  });

  it('una fuente caída o que la base no cambió cuenta como falla, y las otras se cargan', async () => {
    const rpc = vi.fn(async (_fn: string, a: { p_source: string }) =>
      ({ data: { status: a.p_source === 'x4b_vpn' ? 'sin cambios: trajo 1 rangos y había 9' : 'ok', before: 9, after: 1 }, error: null }));
    const r = await runVpnTick(fetchWith(['icloud']), rpc as never);
    expect(r.failed).toBe(2);
    expect(rpc).toHaveBeenCalledTimes(SOURCES.length - 1);
    expect(r.lines.find((l) => l.startsWith('icloud_relay'))).toMatch(/sin cambios, .*HTTP 500/);
  });

  it('sin la lista de Cloudflare no carga nada', async () => {
    const rpc = vi.fn();
    await expect(runVpnTick(fetchWith(['ips-v6']), rpc)).rejects.toThrow(/500/);
    expect(rpc).not.toHaveBeenCalled();
  });

  it('una IP inválida en VPN_NEVER frena todo', async () => {
    const rpc = vi.fn();
    await expect(runVpnTick(fetchWith(), rpc, ['no-es-ip'])).rejects.toThrow(/no-es-ip/);
    expect(rpc).not.toHaveBeenCalled();
  });
});
