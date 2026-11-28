// Listas de VPN (timer del VPS, una vez por día): pnpm vpn:tick
// Baja las listas públicas y las carga con vpn_ranges_replace() (ver src/jobs/vpn-ranges.ts y el plan
// docs/bitacora/2026-11-28-bloqueo-vpn). Escribe una línea por fuente y sale con 1 si alguna quedó sin cambios.
// Necesita SUPABASE_URL y SUPABASE_SERVICE_KEY (el mismo season.env) y VPN_NEVER: las IPs del VPS, separadas por coma.
import { createClient } from '@supabase/supabase-js';
import { runVpnTick } from '../src/jobs/vpn-ranges';

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_KEY;
if (!url || !key) {
  console.error('vpn:tick: faltan SUPABASE_URL o SUPABASE_SERVICE_KEY');
  process.exit(1);
}
const never = (process.env.VPN_NEVER ?? '').split(',').map((s) => s.trim()).filter(Boolean);
if (!never.length) console.warn('vpn:tick: sin VPN_NEVER (las IPs del VPS); solo se excluyen MVZG y Cloudflare');

const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const fetch60 = (u: string) => fetch(u, { signal: AbortSignal.timeout(60_000) });
try {
  const { lines, failed } = await runVpnTick(fetch60, (fn, args) => sb.rpc(fn, args), never);
  for (const l of lines) console.log(`${new Date().toISOString()} vpn:tick: ${l}`);
  if (failed) process.exit(1);
} catch (e) {
  console.error(`vpn:tick: ${(e as Error).message}`);
  process.exit(1);
}
