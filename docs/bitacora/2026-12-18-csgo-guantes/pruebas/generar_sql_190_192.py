# Arma el SQL del ensayo (rollback) o de la aplicación (commit) de los replanteos 190 a 192 en producción, con CS:GO
# deshabilitado sin aviso (Daniel, 2026-12-19). Uso: python generar_sql_190_192.py <ensayo|aplicar> <salida> <raíz del repo>
# En el VPS: sudo docker exec -i -e PGCLIENTENCODING=UTF8 supabase-db psql -U supabase_admin -d postgres -At -X < archivo
import sys, re
modo, salida, P = sys.argv[1:4]
assert modo in ('ensayo', 'aplicar')
B = P + '/docs/bitacora/'
files = ['supabase/190_steam_oficial_csgo.sql', 'supabase/191_cola_por_juego.sql', 'supabase/192_guantes.sql', 'skins/catalogo_guantes.sql']
# Sin prueba_191: vacía la cola mientras corre y frenaría a quien busca partida.
pruebas = [B + '2026-12-18-steam-oficial-csgo/pruebas/prueba_190.sql', B + '2026-12-18-csgo-guantes/pruebas/prueba_192.sql']
def clean(path, test=False):
    t = open(path, encoding='utf-8').read().replace('\r', '')
    out = [l for l in t.split('\n') if l.strip().lower() not in (('begin;', 'commit;', 'rollback;') if test else ('begin;', 'commit;'))
           and not l.strip().lower().startswith('set local lock_timeout')]
    bad = [l for l in out if re.match(r'^\s*(commit|end|rollback|begin)\s*;', l, re.I)]
    assert not bad, (path, bad)
    return '\n'.join(out)
o = [r'\set ON_ERROR_STOP 1', 'begin;', "set local lock_timeout = '5s';", "select 'inicio', clock_timestamp();", '''
lock table public.players, public.profiles in share row exclusive mode;
lock table public.games, public.shop_items, public.game_loadouts in access exclusive mode;
create temp table _duenos on commit drop as
  select 'f'::text k, oid from pg_proc where pronamespace = 'public'::regnamespace and proowner = 'supabase_admin'::regrole
  union all
  select 'r', c.oid from pg_class c where c.relnamespace = 'public'::regnamespace and c.relowner = 'supabase_admin'::regrole
     and c.relkind in ('v','m');
do $$ declare r record; begin
  for r in select * from _duenos loop
    if r.k = 'f' then execute format('alter function %s owner to postgres', r.oid::regprocedure);
    else execute format('alter table %s owner to postgres', r.oid::regclass); end if;
  end loop;
end $$;
set role postgres;''']
for f in files:
    o += [rf'\echo ===== {f}', clean(P + '/csgo_port/' + f), r'\set ON_ERROR_STOP 1']
o.append('''reset role;
do $$ declare r record; begin
  for r in select * from _duenos loop
    if r.k = 'f' and exists (select 1 from pg_proc where oid = r.oid) then execute format('alter function %s owner to supabase_admin', r.oid::regprocedure);
    elsif r.k = 'r' and exists (select 1 from pg_class where oid = r.oid) then execute format('alter table %s owner to supabase_admin', r.oid::regclass); end if;
  end loop;
end $$;
-- CS:GO deshabilitado, sin pasar por admin_set_game_enabled: no se avisa a nadie.
update games set enabled = false, enabled_changed_at = now(), enabled_changed_by = (select id from profiles where tag = 'daniloev') where code = 'csgo' and enabled;
delete from mm_queue q using game_modes m where m.code = q.mode and m.game = 'csgo';
\\echo ===== comprobaciones
select 'juegos', string_agg(code||'='||enabled, ' ' order by sort) from games;
select 'avisos de hoy', count(*) from notifications where type in ('game_enabled','game_disabled') and created_at > now() - interval '1 hour';
select 'guantes', count(*) from shop_items where kind = 'glove';
select 'respaldos', (select count(*) from replanteo190_respaldo), (select count(*) from replanteo191_respaldo), (select count(*) from replanteo192_respaldo);
select 'funciones de supabase_admin', count(*) from pg_proc where pronamespace = 'public'::regnamespace and proowner = 'supabase_admin'::regrole;
select 'partidas y servidores', (select count(*) from matches), (select count(*) from game_servers);''')
if modo == 'ensayo':
    for f in pruebas:
        o += [rf"\echo ===== {f.split('/')[-1]}", 'savepoint prueba;', "update games set enabled = true where code = 'csgo';", clean(f, True), r'\set ON_ERROR_STOP 1', 'rollback to savepoint prueba;']
o += ["select 'fin', clock_timestamp();"] + (['rollback;'] if modo == 'ensayo' else ['commit;', "notify pgrst, 'reload schema';"])
open(salida, 'w', encoding='utf-8', newline='\n').write('\n'.join(o) + '\n')
