// El recálculo del ELO en segundo plano (cron del VPS, cada minuto): pnpm elo:tick
// Toma el pedido de recálculo más viejo y lo corre (src/jobs/elo-recompute.ts, replanteo 187). Va directo a Postgres con
// el rol elo_worker (ELO_WORKER_URL, en /etc/cmleague/elo.env), que tiene su propio corte de 10 minutos: por PostgREST se
// cortaría a los 8 s. Escribe una línea solo si recalculó o falló, y sale con 1 si falló.
import postgres from 'postgres';
import { failed, runEloRecompute, summary, type RunResult } from '../src/jobs/elo-recompute';

const url = process.env.ELO_WORKER_URL;
if (!url) {
  console.error('elo:tick: falta ELO_WORKER_URL');
  process.exit(1);
}

const sql = postgres(url, { max: 1, idle_timeout: 5, connection: { application_name: 'cmleague-elo' } });
let code = 0;
try {
  const r = await runEloRecompute({
    take: async () => {
      const [row] = await sql<{ id: string | null }[]>`select public.elo_recompute_take() as id`;
      return row?.id == null ? null : Number(row.id);
    },
    run: async (id) => {
      const [row] = await sql<{ r: RunResult }[]>`select public.elo_recompute_run(${id}::bigint) as r`;
      return row!.r;
    },
  });
  const line = summary(r);
  if (line) (failed(r) ? console.error : console.log)(`${new Date().toISOString()} elo:tick: ${line}`);
  if (failed(r)) code = 1;
} catch (e) {
  console.error(`elo:tick: ${(e as Error).message}`);
  code = 1;
} finally {
  await sql.end({ timeout: 5 });
}
process.exit(code);
