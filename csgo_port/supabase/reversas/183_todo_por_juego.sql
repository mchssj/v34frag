-- Inversa del replanteo 183 (baneos, sanciones y equipos por juego): todo vuelve a ser uno solo, como antes.
-- Se niega si hay equipos de otro juego, o baneos o sanciones vigentes de otro juego: al quitar la columna, un baneo de
-- CS:GO pasaría a valer en v34. Hay que borrarlos o levantarlos antes. Los de otro juego ya vencidos o levantados se borran.
-- Solo ban_insert no vuelve igual: queda cerrada, porque abierta dejaba banear a cualquiera.
-- La API y la web del parche 183 dejan de andar: volver también a las de antes.

begin;
-- Hay funciones que usan vistas que se vuelven a crear después.
set local check_function_bodies = off;

do $$ begin
  if to_regclass('public.replanteo183_respaldo') is null then raise exception 'inversa 183: no está aplicada'; end if;
  if exists (select 1 from public.teams where game <> 'v34') then raise exception 'inversa 183: hay equipos de otro juego'; end if;
  if exists (select 1 from public.bans where game <> 'v34' and lifted_at is null and (expires_at is null or expires_at > now()))
     or exists (select 1 from public.ban_ips where ban_id is null and game <> 'v34' and lifted_at is null and expires_at > now())
     or exists (select 1 from public.mm_bans where game <> 'v34' and until > now())
     or exists (select 1 from public.mm_penalties where game <> 'v34' and until > now()) then
    raise exception 'inversa 183: hay baneos o sanciones vigentes de otro juego';
  end if;
end $$;

create or replace function pg_temp.poner_acl(kind text, obj text, acl aclitem[], v_owner oid) returns void language plpgsql as $$
declare r record;
begin
  execute format('revoke all on %s %s from public, anon, authenticated, service_role', kind, obj);
  if acl is null then
    if kind = 'function' then execute format('grant execute on function %s to public', obj); end if;
    return;
  end if;
  for r in select a.privilege_type, a.grantee from aclexplode(acl) a where a.grantee <> v_owner loop
    execute format('grant %s on %s %s to %s', r.privilege_type, kind, obj,
                   case when r.grantee = 0 then 'public' else quote_ident(r.grantee::regrole::text) end);
  end loop;
end $$;

-- Las vistas que cambian de columnas se borran; las otras tres (de las que dependen más) se reemplazan.
drop view public.ban_list, public.team_overview, public.admin_team_list, public.team_members_view, public.team_ranking;

drop trigger teams_game_rules on public.teams;
drop function public.teams_game_rules();
drop trigger tournament_registrations_game on public.tournament_registrations;
drop function public.tournament_registrations_game();

-- Funciones: fuera las que cambiaron de argumentos, y todas como antes.
do $$
declare r record;
begin
  for r in select nueva from public.replanteo183_respaldo where tipo = 'function' and nueva is not null loop
    execute 'drop function ' || r.nueva;
  end loop;
  drop function public.ban_insert(uuid, text, text, text, timestamptz, text, uuid, text, text, uuid, text, text, text);
  for r in select * from public.replanteo183_respaldo where tipo = 'function' order by orden loop
    execute r.def;
    perform pg_temp.poner_acl('function', r.firma, r.acl, (select proowner from pg_proc where oid = r.firma::regprocedure));
    if r.comentario is not null then execute format('comment on function %s is %L', r.firma, r.comentario); end if;
  end loop;
  revoke all on function public.ban_insert(uuid, text, text, text, timestamptz, text, uuid, text, text, uuid, text, text) from public, anon, authenticated;
end $$;

drop function public.mm_game_blocks(uuid);
drop function public.mm_report_game(uuid, uuid);
drop function public.server_game(uuid);
drop function public.ban_in_game(text, text);

do $$
declare r record;
begin
  for r in select * from public.replanteo183_respaldo where tipo = 'view' order by orden loop
    execute 'create or replace view public.' || r.firma
         || case when r.opciones is null then '' else ' with (' || array_to_string(r.opciones, ', ') || ')' end || ' as ' || r.def;
    perform pg_temp.poner_acl('table', 'public.' || r.firma, r.acl, (select relowner from pg_class where oid = ('public.' || r.firma)::regclass));
    if r.comentario is not null then execute format('comment on view public.%s is %L', r.firma, r.comentario); end if;
  end loop;
end $$;

drop table public.player_primary_teams;
drop index public.teams_game;
alter table public.teams drop column game;
delete from public.ban_ips where ban_id is null and game <> 'v34';
delete from public.bans where game <> 'v34';
delete from public.mm_bans where game <> 'v34';
delete from public.mm_penalties where game <> 'v34';
delete from public.mm_penalty_log where game <> 'v34';
alter table public.bans drop column game;
alter table public.ban_ips drop column game;
alter table public.mm_bans drop column game;
alter table public.mm_penalties drop constraint mm_penalties_pkey;
alter table public.mm_penalties drop column game;
alter table public.mm_penalties add constraint mm_penalties_pkey primary key (user_id);
alter table public.mm_penalty_log drop column game;

drop table public.replanteo183_respaldo;

notify pgrst, 'reload schema';
commit;
