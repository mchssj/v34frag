-- Inversa del replanteo 184 (partidas, ranking, perfil, temporadas y medallas por juego): todo vuelve a como quedó en el 183.
-- Se niega si hay tablas de temporada, medallas o definiciones de medallas de otro juego: al quitar la columna pasarían
-- a ser de v34. Hay que borrarlas antes. Los resúmenes de otro juego (season_recaps y season_summaries) se borran.
-- La API y la web del parche 184 dejan de andar: volver también a las de antes.

begin;
-- Hay funciones que usan vistas que se vuelven a crear después.
set local check_function_bodies = off;

do $$ begin
  if to_regclass('public.replanteo184_respaldo') is null then raise exception 'inversa 184: no está aplicada'; end if;
  if exists (select 1 from public.season_standings where game <> 'v34') then
    raise exception 'inversa 184: hay tablas de temporada de otro juego'; end if;
  if exists (select 1 from public.player_medals where game <> 'v34') or exists (select 1 from public.medal_definitions where game <> 'v34') then
    raise exception 'inversa 184: hay medallas o definiciones de medallas de otro juego'; end if;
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

create or replace function pg_temp.vista(v text, d text, acl aclitem[], opciones text[], com text) returns void language plpgsql as $$
begin
  execute 'create or replace view public.' || v || case when opciones is null then '' else ' with (' || array_to_string(opciones, ', ') || ')' end || ' as ' || d;
  perform pg_temp.poner_acl('table', 'public.' || v, acl, (select relowner from pg_class where oid = ('public.' || v)::regclass));
  if com is not null then execute format('comment on view public.%s is %L', v, com); end if;
end $$;

create or replace function pg_temp.vista_de_antes(v text) returns void language sql as $$
  select pg_temp.vista(r.firma, r.def, r.acl, r.opciones, r.comentario) from public.replanteo184_respaldo r where r.tipo = 'view' and r.firma = v $$;

-- event_list depende de match_list, que pierde una columna: se guarda para volver a crearla igual.
create temp table event_list_antes on commit drop as
  select pg_get_viewdef(oid) as def, relacl as acl, reloptions as opciones, obj_description(oid, 'pg_class') as com
    from pg_class where oid = 'public.event_list'::regclass;

-- Las de siempre que no cambiaron de columnas vuelven a leer de las tablas (y sueltan las *_by_game).
select pg_temp.vista_de_antes('player_stats'), pg_temp.vista_de_antes('player_map_stats'), pg_temp.vista_de_antes('player_clutches'),
       pg_temp.vista_de_antes('player_filters'), pg_temp.vista_de_antes('season_list'),
       pg_temp.vista_de_antes('mix_list');

drop view public.event_list, public.match_list, public.season_standings_search, public.season_standings_list,
          public.season_live_standings, public.player_season_list, public.season_list_by_game, public.mix_stats_by_game,
          public.player_ranking_search_by_game, public.player_ranking_by_game, public.player_overview_by_game,
          public.player_filters_by_game, public.player_map_stats_by_game, public.player_clutches_by_game, public.player_stats_by_game;

drop trigger player_medals_game on public.player_medals;
drop function public.tg_player_medals_game();
drop function public.medal_copy_game(text, text);

-- Funciones: fuera las que cambiaron de argumentos, y todas como antes.
do $$
declare r record;
begin
  for r in select nueva from public.replanteo184_respaldo where tipo = 'function' and nueva is not null loop
    execute 'drop function ' || r.nueva;
  end loop;
  for r in select * from public.replanteo184_respaldo where tipo = 'function' order by orden loop
    execute r.def;
    perform pg_temp.poner_acl('function', r.firma, r.acl, (select proowner from pg_proc where oid = r.firma::regprocedure));
    if r.comentario is not null then execute format('comment on function %s is %L', r.firma, r.comentario); end if;
  end loop;
end $$;
drop function public.season_game_list();

-- Las vistas que cambiaron de columnas, en orden (unas dependen de otras).
select pg_temp.vista_de_antes('match_list');
select pg_temp.vista('event_list', def, acl, opciones, com) from event_list_antes;
select pg_temp.vista_de_antes('season_live_standings');
select pg_temp.vista_de_antes('season_standings_list');
select pg_temp.vista_de_antes('season_standings_search');
select pg_temp.vista_de_antes('player_season_list');

-- Columnas y claves.
delete from public.season_recaps where game <> 'v34';
delete from public.season_summaries where game <> 'v34';
alter table public.season_standings drop constraint season_standings_pkey;
drop index public.season_standings_rank;
alter table public.season_standings drop column game;
alter table public.season_standings add constraint season_standings_pkey primary key (season_id, player_id);
create index season_standings_rank on public.season_standings (season_id, rank);
alter table public.season_recaps drop constraint season_recaps_pkey;
alter table public.season_recaps drop column game;
alter table public.season_recaps add constraint season_recaps_pkey primary key (season_id, player_id);
alter table public.season_summaries drop constraint season_summaries_pkey;
alter table public.season_summaries drop column game;
alter table public.season_summaries add constraint season_summaries_pkey primary key (season_id);
drop index public.player_medals_game;
alter table public.player_medals drop column game;
alter table public.medal_definitions drop constraint medal_definitions_game;
alter table public.medal_definitions drop column game;

drop table public.replanteo184_respaldo;

notify pgrst, 'reload schema';
commit;
