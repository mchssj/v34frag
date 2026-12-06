// Draft de capitanes (cron del VPS, cada minuto): pnpm draft:tick
// Llama a draft_tick(null) y, cada 5 minutos, a draft_invite_new() con la clave de servicio (ver src/jobs/draft-tick.ts y
// el plan docs/bitacora/2026-12-03-torneo-con-draft). Escribe una línea en el log solo si hizo algo, y sale con 1 si falla.
// Necesita SUPABASE_URL y SUPABASE_SERVICE_KEY en el entorno (el mismo season.env del cierre de temporadas).
import { createClient } from '@supabase/supabase-js';
import { runDraftTick, summary } from '../src/jobs/draft-tick';

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_KEY;
if (!url || !key) {
  console.error('draft:tick: faltan SUPABASE_URL o SUPABASE_SERVICE_KEY');
  process.exit(1);
}

const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
try {
  const line = summary(await runDraftTick((fn, args) => (args ? sb.rpc(fn, args) : sb.rpc(fn))));
  if (line) console.log(`${new Date().toISOString()} draft:tick: ${line}`);
} catch (e) {
  console.error(`draft:tick: ${(e as Error).message}`);
  process.exit(1);
}
