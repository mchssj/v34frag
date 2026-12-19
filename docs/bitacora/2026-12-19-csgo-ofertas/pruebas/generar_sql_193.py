# Arma el SQL del ensayo (rollback) o de la aplicación (commit) del replanteo 193 en producción.
# Uso: python generar_sql_193.py <ensayo|aplicar> <salida> <raíz del repo>
# En el VPS: sudo docker exec -i -e PGCLIENTENCODING=UTF8 supabase-db psql -U supabase_admin -d postgres -At -X < archivo
import sys
modo, salida, P = sys.argv[1:4]
assert modo in ('ensayo', 'aplicar')
def sin(f):
    return '\n'.join(l for l in open(P + f, encoding='utf-8').read().replace('\r', '').split('\n')
                     if l.strip().lower() not in ('begin;', 'commit;', 'rollback;'))
CHECK = """select 'juegos', string_agg(code||'='||enabled, ' ' order by sort) from games;
select 'tandas', starts_at, ends_at, count(*), min(pct), max(pct) from shop_deals group by 1, 2, 3 order by 2;
select 'en oferta hoy', count(*) from shop_catalog where deal_pct is not null;
select 'dueños', (select pg_get_userbyid(relowner) from pg_class where oid = 'public.shop_deals'::regclass),
  (select pg_get_userbyid(proowner) from pg_proc where oid = 'public.shop_buy(text,integer)'::regprocedure);"""
o = [r'\set ON_ERROR_STOP 1', 'begin;', "set local lock_timeout = '5s';", 'set role postgres;',
     sin('/csgo_port/supabase/193_ofertas.sql'), r'\echo ===== comprobaciones', CHECK]
if modo == 'ensayo':
    o += ['savepoint prueba;', "set local statement_timeout = '30s';",
          # csgo_prueba solo existe en local: en producción, la cuenta VIP de Daniel (todo se deshace).
          sin('/docs/bitacora/2026-12-19-csgo-ofertas/pruebas/prueba_193.sql').replace("tag = 'csgo_prueba'", "tag = 'daniloev'"), 'rollback to savepoint prueba;', 'rollback;']
else:
    o += ['commit;', "notify pgrst, 'reload schema';"]
open(salida, 'w', encoding='utf-8', newline='\n').write('\n'.join(o) + '\n')
