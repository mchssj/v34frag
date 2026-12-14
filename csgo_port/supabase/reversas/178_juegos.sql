-- Inversa del replanteo 178 (varios juegos). Deja la base como antes: solo v34.
-- Aborta si ya hay partidas, servidores o ELO de CSSO o CS:GO (se perderían): primero hay que borrarlos a mano.

begin;

-- Pone en una función o vista los permisos guardados (proacl o relacl): los de antes, ni más ni menos.
create or replace function pg_temp.poner_acl(obj text, es_vista boolean, acl aclitem[]) returns void language plpgsql as $$
declare r record; k text := case when es_vista then 'table' else 'function' end;
  v_owner oid := case when es_vista then (select relowner from pg_class where oid = to_regclass(obj))
                      else (select proowner from pg_proc where oid = to_regprocedure(obj)) end;
begin
  execute format('revoke all on %s %s from public, anon, authenticated, service_role', k, obj);
  if acl is null then   -- los de por defecto: una función la puede llamar cualquiera
    if not es_vista then execute format('grant execute on function %s to public', obj); end if;
    return;
  end if;
  for r in select a.privilege_type, a.grantee from aclexplode(acl) a where a.grantee <> v_owner loop
    execute format('grant %s on %s %s to %s', r.privilege_type, k, obj,
                   case when r.grantee = 0 then 'public' else quote_ident(r.grantee::regrole::text) end);
  end loop;
end $$;

do $$ begin
  if to_regclass('public.replanteo178_funciones') is null then
    raise exception 'inversa 178: no está aplicada (falta replanteo178_funciones)';
  end if;
  if exists (select 1 from public.matches where game <> 'v34') or exists (select 1 from public.game_servers where game <> 'v34')
     or exists (select 1 from public.player_elo where steam_id ~ '^(csgo|csso):')
     or exists (select 1 from public.mm_queue q join public.game_modes g on g.code = q.mode where g.game <> 'v34')
     or exists (select 1 from public.mm_lobbies l join public.game_modes g on g.code = l.mode where g.game <> 'v34') then
    raise exception 'inversa 178: hay datos de CSSO o CS:GO (partidas, servidores, ELO, cola o salas)';
  end if;
end $$;

-- Las envolturas vuelven a ser las funciones de antes.
drop function public.csstv_ingest(uuid, jsonb);
alter function public.csstv_ingest_base(uuid, jsonb) rename to csstv_ingest;
drop function public.elo_apply_match(uuid);
alter function public.elo_apply_match_base(uuid) rename to elo_apply_match;
drop function public.mm_elo_stake(uuid, uuid);
alter function public.mm_elo_stake_base(uuid, uuid) rename to mm_elo_stake;

drop function public.mm_free_server(text[], text);
drop function public.server_free(text, text[], text);
drop function public.game_ranking(text, integer, integer);
drop function public.mm_player_elo_game(uuid, text);
drop function public.elo_key_game(text, text);

-- Las demás, con su definición de antes (las de server_free y mm_free_server se vuelven a crear).
do $$
declare r record;
begin
  for r in select nombre, def from public.replanteo178_funciones
            where nombre not like 'view:%'
              and nombre not in ('csstv_ingest(uuid,jsonb)', 'elo_apply_match(uuid)', 'mm_elo_stake(uuid,uuid)')
            order by nombre not like 'server_free%'   -- primero server_free: mm_free_server la usa
  loop
    execute r.def;
  end loop;
end $$;
-- Los permisos de antes, en todas (las recreadas y las que vuelven de _base).
select pg_temp.poner_acl('public.' || nombre, false, acl) from public.replanteo178_funciones where nombre not like 'view:%';

drop view public.admin_server_list;
do $$ begin
  execute 'create view public.admin_server_list with (security_invoker = true) as '
       || (select def from public.replanteo178_funciones where nombre = 'view:admin_server_list');
end $$;
select pg_temp.poner_acl('public.admin_server_list', true, acl) from public.replanteo178_funciones where nombre = 'view:admin_server_list';

drop trigger matches_game on public.matches;
drop function public.tg_matches_game();
drop index public.matches_game;
alter table public.matches drop column game;
drop trigger game_servers_game on public.game_servers;
drop function public.tg_game_servers_game();
alter table public.game_servers drop column game;

delete from public.mm_mode_maps where mode in (select code from public.game_modes where game <> 'v34');
delete from public.mm_mode_settings where mode in (select code from public.game_modes where game <> 'v34');
delete from public.game_modes where game <> 'v34';
delete from public.map_pool m where m.name in ('de_overpass', 'de_vertigo', 'de_ancient', 'de_anubis')
   and not exists (select 1 from public.mm_mode_maps x where x.map = m.name);
drop function public.mm_mode_game(text);
alter table public.game_modes drop column game;
alter table public.game_modes drop constraint game_modes_code;
alter table public.game_modes add constraint game_modes_code check (code ~ '^[1-9]v[1-9]$');
drop table public.games;
drop table public.replanteo178_funciones;

notify pgrst, 'reload schema';

commit;
