# Arma el SQL del ensayo (rollback, con las pruebas del 188 y el 189) o de la aplicación (commit) de los replanteos
# 178 a 189 en producción. Uso: python generar_sql.py <ensayo|aplicar> <carpeta de salida> <raíz del repo con csgo_port/>
# Se corre en el VPS con: sudo docker exec -i -e PGCLIENTENCODING=UTF8 supabase-db psql -U supabase_admin -d postgres -At -X < archivo
import sys,re,os
modo=sys.argv[1]  # ensayo | aplicar
S=sys.argv[2]; P=sys.argv[3]
base=P+'/csgo_port/'
files=['supabase/178_juegos.sql','supabase/179_cuchillos_y_skins.sql','skins/catalogo_csgo.sql','supabase/180_elo_por_juego.sql','supabase/181_anticheat_juegos.sql','supabase/182_nombre_stattrak_stickers.sql','skins/catalogo_stickers.sql','supabase/183_todo_por_juego.sql','supabase/184_todo_por_juego_2.sql','supabase/185_todo_por_juego_3a.sql','supabase/186_todo_por_juego_3b.sql','supabase/188_inventario_en_perfil.sql','supabase/189_juegos_habilitables.sql']
pruebas=[P+'/docs/bitacora/2026-12-14-csgo-inventario-en-perfil/pruebas/prueba_188.sql',P+'/docs/bitacora/2026-12-14-juegos-habilitables/pruebas/prueba_189.sql']
tabs="ac_devices ban_ips bans elo_adjustments events game_modes game_servers map_pool matches medal_definitions mm_balance_override_log mm_balance_overrides mm_bans mm_mode_maps mm_penalties mm_penalty_log mm_prevetos player_medals player_primary_teams season_recaps season_standings season_summaries shop_items teams tierlists tournament_registrations".split()
def clean(path,is_test):
    t=open(path,encoding='utf-8').read().replace('\r','')
    out=[]
    for l in t.split('\n'):
        s=l.strip().lower()
        if s in ('begin;','commit;') or (is_test and s=='rollback;'): continue
        if s.startswith('set local lock_timeout'): continue
        out.append(l)
    t='\n'.join(out)
    bad=[l for l in t.split('\n') if re.match(r'^\s*(commit|end|rollback|begin)\s*;',l,re.I)]
    assert not bad,(path,bad)
    return t
o=["\\set ON_ERROR_STOP 1","begin;","set local lock_timeout = '5s';","select 'inicio', clock_timestamp();",
"""-- Todos los bloqueos al principio y en un solo orden: sin bloqueos mutuos con la API (latido del anticheat).
do $$ declare t text; begin
  foreach t in array array[%s] loop
    if to_regclass('public.' || t) is not null then execute format('lock table public.%%I in access exclusive mode', t); end if;
  end loop;
end $$;
select 'bloqueos tomados', clock_timestamp();
-- Los objetos de public que son de supabase_admin pasan a postgres mientras corren los replanteos (como postgres, igual
-- que en la copia local) y al final vuelven a supabase_admin.
create temp table _duenos on commit drop as
  select 'f'::text k, oid from pg_proc where pronamespace = 'public'::regnamespace and proowner = 'supabase_admin'::regrole
  union all
  select 'r', c.oid from pg_class c where c.relnamespace = 'public'::regnamespace and c.relowner = 'supabase_admin'::regrole
     and c.relkind in ('r','v','m','p')
  union all
  select 'S', c.oid from pg_class c where c.relnamespace = 'public'::regnamespace and c.relowner = 'supabase_admin'::regrole
     and c.relkind = 'S' and not exists (select 1 from pg_depend d where d.objid = c.oid and d.deptype in ('a','i'));
select 'objetos de supabase_admin', k, count(*) from _duenos group by k order by k;
do $$ declare r record; begin
  for r in select * from _duenos loop
    if r.k = 'f' then execute format('alter function %%s owner to postgres', r.oid::regprocedure);
    elsif r.k = 'S' then execute format('alter sequence %%s owner to postgres', r.oid::regclass);
    else execute format('alter table %%s owner to postgres', r.oid::regclass); end if;
  end loop;
end $$;
set role postgres;""" % ', '.join("'%s'"%t for t in tabs)]
for f in files:
    o.append(f"\\echo ===== {f}"); o.append(clean(base+f,False)); o.append("\\set ON_ERROR_STOP 1")
o.append("""reset role;
do $$ declare r record; begin
  for r in select * from _duenos loop
    if r.k = 'f' and exists (select 1 from pg_proc where oid = r.oid) then execute format('alter function %s owner to supabase_admin', r.oid::regprocedure);
    elsif r.k = 'S' and exists (select 1 from pg_class where oid = r.oid) then execute format('alter sequence %s owner to supabase_admin', r.oid::regclass);
    elsif r.k = 'r' and exists (select 1 from pg_class where oid = r.oid) then execute format('alter table %s owner to supabase_admin', r.oid::regclass); end if;
  end loop;
end $$;
select 'funciones de supabase_admin que cambiaron de firma (quedan de postgres)', string_agg(x, ' ')
  from (select 'f' x from _duenos where k = 'f' and not exists (select 1 from pg_proc p where p.oid = _duenos.oid)) y;
\\echo ===== comprobaciones
select 'juegos', string_agg(code||'='||enabled, ' ' order by sort) from games;
select 'avisos de juego', count(*) from notifications where type in ('game_enabled','game_disabled');
select 'game_status_notices', count(*) from game_status_notices;
select 'modos csgo activos', count(*) from game_modes where game='csgo' and active;
select 'partidas por juego', string_agg(game||'='||n, ' ') from (select game, count(*) n from matches group by 1) x;
select 'servidores por juego', string_agg(game||'='||n, ' ') from (select game, count(*) n from game_servers group by 1) x;
select 'catalogo csgo', count(*) from shop_items where game='csgo';
select 'dueños: funciones de supabase_admin', count(*) from pg_proc where pronamespace='public'::regnamespace and proowner='supabase_admin'::regrole;""")
if modo=='ensayo':
    for f in pruebas:
        o.append(f"\\echo ===== {os.path.basename(f)}"); o.append("savepoint prueba;"); o.append("update games set enabled = true where code = 'csgo'; -- la prueba usa la tienda"); o.append(clean(f,True)); o.append("\\set ON_ERROR_STOP 1"); o.append("rollback to savepoint prueba;")
    o.append("select 'fin', clock_timestamp();"); o.append("rollback;")
else:
    o.append("select 'fin', clock_timestamp();"); o.append("commit;"); o.append("notify pgrst, 'reload schema';")
name=os.path.join(S,f'{modo}_prod_178_189.sql')
open(name,'w',encoding='utf-8',newline='\n').write('\n'.join(o)+'\n'); print(name)
