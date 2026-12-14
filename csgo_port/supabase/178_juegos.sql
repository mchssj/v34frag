-- 178: varios juegos en la misma plataforma: v34, CSSO y CS:GO (csgo_port/README.md, Kyan 2026-12-03).
-- PROPUESTA: no aplicar en producción sin el visto bueno de Daniel. Probado solo contra una copia local.
--
-- Cada juego tiene su propio ranking, su propia cola y sus propios servidores; v34 sigue exactamente igual.
--
--   modos      game_modes.game ('v34', 'csso' o 'csgo'). Modos nuevos csgo_5v5, csgo_2v2, csso_5v5 y csso_2v2,
--              apagados en el matchmaking y fuera de los torneos (active = false). La cola, las salas, los
--              mapas (mm_mode_maps) y el armado ya van por modo: con eso quedan separados por juego.
--   servidores game_servers.game. server_free y mm_free_server reciben el juego (por defecto 'v34': los
--              torneos y las PCW no cambian) y una sala solo toma un servidor de su juego.
--   partidas   matches.game, que pone un trigger con el juego del servidor. csstv_ingest rechaza el resultado
--              si el plugin dice otro juego ("game" del JSON, desde el reporter con juegos de csgo_port, 2.13.3-juegos).
--   ELO        la clave de player_elo de CSSO y CS:GO lleva el juego adelante ('csgo:' || elo_key). elo_key la
--              arma sola cuando cml.elo_game dice el juego; elo_apply_match la pone con el de la partida y la
--              saca al terminar. Así el motor (fórmula, tope, abandonos, recálculo) es el mismo, y lo de v34
--              (vistas, ranking, perfil, temporadas) nunca ve esas filas: siempre busca por elo_key sin juego.
--              Las temporadas solo tocan las filas de v34. La cola de CS:GO toma el ELO de CS:GO (mm_join).
--   web        modos con su juego en mm_my_profile y mm_admin_config, game en admin_server_list,
--              el juego de un servidor (trigger game_servers_game) y game_ranking (el ranking de un juego).
--
-- Lo que no entra (queda en el README): temporadas por juego, ELO por juego en el perfil y en el historial,
-- avisos de ELO de CSSO y CS:GO (tg_notify_player_elo no encuentra la ficha de esas claves) y
-- elo_recompute_player para esas claves (al sumar o quitar un SteamID solo se recalcula v34).
--
-- Respaldo de las funciones en replanteo178_funciones, para la inversa (reversas/178_juegos.sql).
-- Después de aplicarla: notify pgrst. No hace falta recalcular el ELO: ninguna partida cambia de juego.

begin;

do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'game_modes' and column_name = 'game') then
    raise exception 'replanteo 178: game_modes.game ya existe (¿ya se aplicó?)';
  end if;
  if to_regprocedure('public.elo_apply_match(uuid)') is null or to_regprocedure('public.csstv_ingest(uuid, jsonb)') is null
     or to_regprocedure('public.server_free(text, text[])') is null or to_regprocedure('public.mm_free_server(text[])') is null
     or to_regprocedure('public.elo_key(text)') is null or to_regprocedure('public.mm_join(text, text)') is null then
    raise exception 'replanteo 178: falta alguna función que se cambia (¿cambió su firma?)';
  end if;
  if exists (select 1 from public.player_elo where steam_id ~ '^(csgo|csso):') then
    raise exception 'replanteo 178: ya hay claves de ELO con juego';
  end if;
end $$;

create or replace function pg_temp.reemplazar(fn regprocedure, cambios text[][]) returns void language plpgsql as $$
declare d text := replace(pg_get_functiondef(fn), E'\r', ''); i int; a text; b text; -- sin \r: en producción hay cuerpos con CRLF
begin
  for i in 1 .. array_length(cambios, 1) loop
    a := replace(cambios[i][1], E'\r', ''); b := replace(cambios[i][2], E'\r', '');
    if position(a in d) = 0 then
      raise exception 'replanteo 178: en % no se encontró: %', fn, left(a, 80);
    end if;
    d := replace(d, a, b);
  end loop;
  execute d;
end $$;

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

create table public.replanteo178_funciones (nombre text primary key, def text not null, acl aclitem[]);
alter table public.replanteo178_funciones enable row level security;
insert into public.replanteo178_funciones(nombre, def, acl)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid), p.proacl from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.proname in ('server_free', 'mm_free_server', 'mm_assign_server', 'mm_tick', 'mm_try_build',
   'elo_key', 'elo_apply_match', 'elo_season_event', 'elo_season_event_key', 'mm_join', 'mm_elo_stake', 'csstv_ingest',
   'mm_my_profile', 'mm_admin_config', 'mm_my_live');
insert into public.replanteo178_funciones(nombre, def, acl)
select 'view:admin_server_list', pg_get_viewdef('public.admin_server_list'::regclass),
       (select relacl from pg_class where oid = 'public.admin_server_list'::regclass);

-- =====================================================================================================
-- 1. Juegos y modos
-- =====================================================================================================

create table public.games (
  code text primary key check (code ~ '^[a-z0-9]{2,8}$'),
  name text not null,
  sort integer not null default 0
);
comment on table public.games is 'Juegos de la plataforma: v34 (CS:S v34 con ClientMod), csso (CS Source Offensive) y csgo (CS:GO). Replanteo 178';
insert into public.games (code, name, sort) values ('v34', 'CS:S v34', 1), ('csso', 'CS Source Offensive', 2), ('csgo', 'CS:GO', 3);
alter table public.games enable row level security;
create policy "games: todos leen" on public.games for select using (true);
grant select on public.games to anon, authenticated;

alter table public.game_modes drop constraint game_modes_code;
alter table public.game_modes
  add constraint game_modes_code check (code ~ '^([a-z0-9]+_)?[1-9]v[1-9]$'),
  add column game text not null default 'v34' references public.games(code);
comment on column public.game_modes.game is 'Juego del modo. Los de v34 se llaman 5v5, 2v2…; los demás llevan el juego adelante (csgo_5v5). Replanteo 178';

-- active = false: los torneos siguen siendo de v34 (los servidores de los torneos los elige server_free con 'v34').
insert into public.game_modes (code, name, players_per_team, active, sort, game) values
  ('csgo_5v5', '5 vs 5', 5, false, 11, 'csgo'), ('csgo_2v2', '2 vs 2', 2, false, 12, 'csgo'),
  ('csso_5v5', '5 vs 5', 5, false, 21, 'csso'), ('csso_2v2', '2 vs 2', 2, false, 22, 'csso');
insert into public.mm_mode_settings (mode, enabled, affects_elo, position)
  select code, false, code like '%5v5', sort from public.game_modes where game <> 'v34';

create function public.mm_mode_game(p_mode text) returns text language sql stable set search_path = public as $$
  select coalesce((select game from game_modes where code = p_mode), 'v34') $$;
comment on function public.mm_mode_game(text) is 'Juego de un modo del matchmaking (v34 si no existe). Replanteo 178';

-- Mapas de CS:GO (última versión, 2023). Fuera de los mixes y del veto de v34: solo en los modos de CS:GO.
insert into public.map_pool (name, versions, position, active, mixes, veto_default)
  select n, array[n], 300 + o, true, false, false
    from unnest(array['de_overpass', 'de_vertigo', 'de_ancient', 'de_anubis']) with ordinality as t(n, o)
   where not exists (select 1 from public.map_pool m where m.name = t.n);
insert into public.mm_mode_maps (mode, map, position)
  select g.code, t.n, t.o
    from public.game_modes g
   cross join unnest(array['de_ancient', 'de_anubis', 'de_inferno', 'de_mirage', 'de_nuke', 'de_overpass', 'de_vertigo'])
         with ordinality as t(n, o)
   where g.game = 'csgo' and exists (select 1 from public.map_pool m where m.name = t.n);
-- CSSO: los mapas los elige el admin en Matchmaking › Mapas (los suyos tienen otros nombres de archivo).

-- =====================================================================================================
-- 2. Servidores y partidas
-- =====================================================================================================

alter table public.game_servers add column game text not null default 'v34' references public.games(code);
comment on column public.game_servers.game is 'Juego del servidor. Las salas solo toman servidores de su juego. Replanteo 178';
alter table public.matches add column game text not null default 'v34' references public.games(code);
-- matches tiene permisos por columna (replanteo 118): sin esto, las vistas con security_invoker que leen m.game
-- (player_matches y player_elo_history, en el 180) fallan para anon y authenticated, también en v34 (QA 2026-12-10).
grant select (game) on public.matches to anon, authenticated;
comment on column public.matches.game is 'Juego de la partida: el de su servidor (trigger matches_game). Separa el ELO. Replanteo 178';
create index matches_game on public.matches (game) where game <> 'v34';

create function public.tg_matches_game() returns trigger language plpgsql set search_path = public as $$
begin
  if new.server_id is not null then
    new.game := coalesce((select game from game_servers where id = new.server_id), new.game);
  end if;
  return new;
end $$;
create trigger matches_game before insert or update of server_id on public.matches
  for each row execute function public.tg_matches_game();

-- Cambiar el juego de un servidor: las reglas van en un trigger, así el juego se guarda junto con lo demás en un solo update
-- (si se rechaza, no queda nada a medias; QA 2026-12-11). Quién puede cambiarlo lo decide la RLS de game_servers (admin).
create function public.tg_game_servers_game() returns trigger
  language plpgsql security definer set search_path = public as $$
begin
  if new.game is distinct from old.game then
    if exists (select 1 from matches where server_id = new.id and game is distinct from new.game) then
      raise exception 'El servidor ya tiene partidas de otro juego: crea uno nuevo' using errcode = '23514';
    end if;
    if exists (select 1 from mm_lobbies where server_id = new.id and status not in ('finished', 'cancelled')) then
      raise exception 'El servidor tiene una sala abierta' using errcode = '55006';
    end if;
  end if;
  return new;
end $$;
revoke all on function public.tg_game_servers_game() from public, anon, authenticated;
create trigger game_servers_game before update of game on public.game_servers
  for each row execute function public.tg_game_servers_game();

-- server_free con el juego (último parámetro, 'v34' por defecto: booking_assign sigue igual).
drop function public.mm_free_server(text[]);
drop function public.server_free(text, text[]);
create function public.server_free(p_kind text, p_regions text[] default '{}'::text[], p_game text default 'v34') returns uuid
  language sql stable as $$
  select s.id from game_servers s
   where server_is_free(s.id, p_kind) and s.game = coalesce(p_game, 'v34') -- (replanteo 178)
   order by (select count(*) from unnest(coalesce(p_regions, '{}')) r where r = s.region) desc,
            greatest((select max(l.ended_at) from mm_lobbies l where l.server_id = s.id),
                     (select max(b.ended_at) from match_bookings b where b.server_id = s.id)) nulls first
   limit 1 $$;
create function public.mm_free_server(p_regions text[], p_game text default 'v34') returns uuid
  language sql stable as $$ select server_free('mm', p_regions, p_game) $$;
revoke all on function public.server_free(text, text[], text), public.mm_free_server(text[], text) from public, anon, authenticated;
grant execute on function public.server_free(text, text[], text), public.mm_free_server(text[], text) to service_role;

select pg_temp.reemplazar('public.mm_assign_server(uuid)', array[
  ['else mm_free_server(array(select region from mm_lobby_players where lobby_id = l.id)) end;',
   'else mm_free_server(array(select region from mm_lobby_players where lobby_id = l.id), mm_mode_game(l.mode)) end; -- (replanteo 178)']
]);
select pg_temp.reemplazar('public.mm_tick()', array[
  ['else mm_free_server(array(select region from mm_lobby_players where lobby_id = l.id)) end;',
   'else mm_free_server(array(select region from mm_lobby_players where lobby_id = l.id), mm_mode_game(l.mode)) end; -- (replanteo 178)']
]);
select pg_temp.reemplazar('public.mm_try_build(text)', array[
  ['v_server := mm_free_server(v_regions);', 'v_server := mm_free_server(v_regions, mm_mode_game(p_mode)); -- (replanteo 178)']
]);

-- El resultado tiene que ser del juego del servidor (el reporter con juegos (2.13.3-juegos) manda "game"; sin él, v34).
alter function public.csstv_ingest(uuid, jsonb) rename to csstv_ingest_base;
revoke all on function public.csstv_ingest_base(uuid, jsonb) from public, anon, authenticated;
create function public.csstv_ingest(p_server uuid, p jsonb) returns uuid
  language plpgsql security definer set search_path = public as $$
declare v_server text := (select game from game_servers where id = p_server);
begin
  if v_server is not null and coalesce(nullif(p->>'game', ''), 'v34') <> v_server then
    raise exception 'El servidor es de % y el resultado es de %', v_server, coalesce(nullif(p->>'game', ''), 'v34')
      using errcode = '22023';
  end if;
  return csstv_ingest_base(p_server, p);
end $$;
comment on function public.csstv_ingest(uuid, jsonb) is 'Revisa que el juego del resultado sea el del servidor y llama a csstv_ingest_base. Replanteo 178';
select pg_temp.poner_acl('public.csstv_ingest(uuid,jsonb)', false, (select acl from public.replanteo178_funciones where nombre = 'csstv_ingest(uuid,jsonb)'));  -- los permisos de antes

-- =====================================================================================================
-- 3. ELO por juego
-- =====================================================================================================

-- La clave de un SteamID en el juego que se está calculando (cml.elo_game, que pone elo_apply_match).
select pg_temp.reemplazar('public.elo_key(text)', array[
  ['select coalesce((select p.steam_id from player_extra_steam_ids x join players p on p.id = x.player_id where x.steam_id = p_steam), p_steam)',
   'select case when coalesce(current_setting(''cml.elo_game'', true), '''') in ('''', ''v34'') or p_steam ~ ''^(csgo|csso):'' then '''' else current_setting(''cml.elo_game'', true) || '':'' end -- (replanteo 178)' || E'\n' ||
   '      || coalesce((select p.steam_id from player_extra_steam_ids x join players p on p.id = x.player_id where x.steam_id = p_steam), p_steam)']
]);

create function public.elo_key_game(p_steam text, p_game text) returns text language sql stable set search_path = public as $$
  select case when coalesce(p_game, 'v34') = 'v34' then '' else p_game || ':' end
      || coalesce((select p.steam_id from player_extra_steam_ids x join players p on p.id = x.player_id where x.steam_id = p_steam), p_steam) $$;
comment on function public.elo_key_game(text, text) is 'Clave de player_elo de un SteamID en un juego (v34: la de elo_key). Replanteo 178';

alter function public.elo_apply_match(uuid) rename to elo_apply_match_base;
revoke all on function public.elo_apply_match_base(uuid) from public, anon, authenticated;
create function public.elo_apply_match(p_match uuid) returns void
  language plpgsql security definer set search_path = public as $$
declare v_prev text := coalesce(current_setting('cml.elo_game', true), '');
begin
  perform set_config('cml.elo_game', coalesce((select game from matches where id = p_match), 'v34'), true);
  perform elo_apply_match_base(p_match);
  perform set_config('cml.elo_game', v_prev, true);
exception when others then
  perform set_config('cml.elo_game', v_prev, true);
  raise;
end $$;
comment on function public.elo_apply_match(uuid) is 'Aplica el ELO de la partida en el juego de la partida (cml.elo_game) con elo_apply_match_base. Replanteo 178';
select pg_temp.poner_acl('public.elo_apply_match(uuid)', false, (select acl from public.replanteo178_funciones where nombre = 'elo_apply_match(uuid)'));  -- los permisos de antes

-- Lo que se ve de la sala (lo que se juega) también en el juego de la sala.
alter function public.mm_elo_stake(uuid, uuid) rename to mm_elo_stake_base;
revoke all on function public.mm_elo_stake_base(uuid, uuid) from public, anon, authenticated;
create function public.mm_elo_stake(p_lobby uuid, p_viewer uuid) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare v_prev text := coalesce(current_setting('cml.elo_game', true), ''); r jsonb;
begin
  perform set_config('cml.elo_game', mm_mode_game((select mode from mm_lobbies where id = p_lobby)), true);
  r := mm_elo_stake_base(p_lobby, p_viewer);
  perform set_config('cml.elo_game', v_prev, true);
  return r;
exception when others then
  perform set_config('cml.elo_game', v_prev, true);
  raise;
end $$;
select pg_temp.poner_acl('public.mm_elo_stake(uuid,uuid)', false, (select acl from public.replanteo178_funciones where nombre = 'mm_elo_stake(uuid,uuid)'));  -- los permisos de antes

-- Las temporadas son de v34: el reinicio y el pico no tocan las claves de los otros juegos.
select pg_temp.reemplazar('public.elo_season_event(uuid, boolean)', array[
  ['where (elo > s.reset_floor or s.reset_all);', 'where (elo > s.reset_floor or s.reset_all) and steam_id !~ ''^(csgo|csso):''; -- (replanteo 178)'],
  ['where peak_elo is distinct from elo;', 'where peak_elo is distinct from elo and steam_id !~ ''^(csgo|csso):''; -- (replanteo 178)']
]);
select pg_temp.reemplazar('public.elo_season_event_key(uuid, boolean, text)', array[
  ['where steam_id = p_key and (elo > s.reset_floor or s.reset_all);', 'where steam_id = p_key and steam_id !~ ''^(csgo|csso):'' and (elo > s.reset_floor or s.reset_all); -- (replanteo 178)']
]);

-- El ELO con el que se entra a la cola de un juego.
create function public.mm_player_elo_game(p_player uuid, p_game text) returns integer
  language sql stable set search_path = public as $$
  select case when coalesce(p_game, 'v34') = 'v34' then mm_player_elo(p_player)
              else coalesce((select e.elo from players p join player_elo e on e.steam_id = elo_key_game(p.steam_id, p_game)
                              where p.id = p_player), (select start_elo from elo_config where id = 1), 1000) end $$;
comment on function public.mm_player_elo_game(uuid, text) is 'ELO de una ficha en un juego, para la cola. Replanteo 178';
select pg_temp.reemplazar('public.mm_join(text, text)', array[
  ['select u.uid, p.id, v_party, p_mode, p_region, mm_player_elo(p.id)', 'select u.uid, p.id, v_party, p_mode, p_region, mm_player_elo_game(p.id, mm_mode_game(p_mode)) -- (replanteo 178)'],
  -- El nombre del modo en el mensaje ("CS:GO 2v2"), no su código (QA 2026-12-11).
  ['raise exception ''Tu grupo no entra en un equipo de %'', p_mode;',
   'raise exception ''Tu grupo no entra en un equipo de %'', (select case when g.game = ''v34'' then g.code else j.name || '' '' || split_part(g.code, ''_'', 2) end' || E'\n' ||
   '      from game_modes g join games j on j.code = g.game where g.code = p_mode); -- (replanteo 178)'],
  -- Solo cuentan los servidores del juego del modo, y sin ninguno no se entra a la cola (QA 2026-12-11).
  ['if (select count(*) from game_servers s where s.mm_enabled and (s.region = p_region or p_region is null)) = 0 and p_region is not null then',
   '-- (replanteo 178) Los servidores del juego del modo.' || E'\n' ||
   '  if not exists (select 1 from game_servers s where s.mm_enabled and s.active and s.game = mm_mode_game(p_mode)) then' || E'\n' ||
   '    raise exception ''Todavía no hay servidores de %'', (select name from games where code = mm_mode_game(p_mode));' || E'\n' ||
   '  end if;' || E'\n' ||
   '  if p_region is not null and not exists (select 1 from game_servers s where s.mm_enabled and s.active and s.game = mm_mode_game(p_mode) and s.region = p_region) then']
]);

-- Ranking de un juego (el de v34 sigue en player_overview y player_ranking).
create function public.game_ranking(p_game text, p_limit integer default 100, p_offset integer default 0)
  returns table (pos bigint, player_id uuid, nick text, photo_url text, elo integer, peak_elo integer, matches integer)
  language sql stable security definer set search_path = public as $$
  select row_number() over (order by e.elo desc, e.matches desc, p.nick), p.id, p.nick, p.photo_url, e.elo, e.peak_elo, e.matches
    from player_elo e join players p on e.steam_id = elo_key_game(p.steam_id, p_game)
   where p_game in (select code from games where code <> 'v34') and e.steam_id like p_game || ':%'
   order by e.elo desc, e.matches desc, p.nick
   limit least(greatest(coalesce(p_limit, 100), 1), 500) offset greatest(coalesce(p_offset, 0), 0) $$;
comment on function public.game_ranking(text, integer, integer) is 'Ranking de CSSO o CS:GO por ELO. Replanteo 178';
grant execute on function public.game_ranking(text, integer, integer) to anon, authenticated, service_role;

-- =====================================================================================================
-- 4. Lo que lee la web
-- =====================================================================================================

select pg_temp.reemplazar('public.mm_my_profile()', array[
  ['''players_per_team'', g.players_per_team, ''enabled'', true', '''players_per_team'', g.players_per_team, ''game'', g.game, ''enabled'', true']
]);
-- Los servidores libres de cada juego, para Jugar (QA 2026-12-10): total y free siguen contando todos.
select pg_temp.reemplazar('public.mm_my_live(boolean)', array[
  ['''free'', (select count(*) from game_servers s where server_is_free(s.id, ''mm'')))',
   '''free'', (select count(*) from game_servers s where server_is_free(s.id, ''mm'')),' || E'\n' ||
   '        ''by_game'', (select coalesce(jsonb_object_agg(g.game, jsonb_build_object(''total'', g.total, ''free'', g.free)), ''{}'')' || E'\n' ||
   '            from (select s.game, count(*) total, count(*) filter (where server_is_free(s.id, ''mm'')) free' || E'\n' ||
   '                    from game_servers s where s.mm_enabled and s.active group by s.game) g)) /* replanteo 178 */']
]);
select pg_temp.reemplazar('public.mm_admin_config()', array[
  ['''players_per_team'', g.players_per_team, ''enabled'', s.enabled', '''players_per_team'', g.players_per_team, ''game'', g.game, ''enabled'', s.enabled']
]);

do $$
declare d text := pg_get_viewdef('public.admin_server_list'::regclass);
begin
  if position('listed' || E'\n' || '   FROM game_servers g;' in d) = 0 then
    raise exception 'replanteo 178: admin_server_list no termina como se esperaba';
  end if;
  execute 'create or replace view public.admin_server_list with (security_invoker = true) as '
       || replace(d, 'listed' || E'\n' || '   FROM game_servers g;', 'listed,' || E'\n' || '    game' || E'\n' || '   FROM game_servers g;');
end $$;

do $$ begin
  if (select count(*) from public.game_modes where game <> 'v34') <> 4
     or position('mm_mode_game(p_mode)' in pg_get_functiondef('public.mm_try_build(text)'::regprocedure)) = 0
     or not has_function_privilege('anon', 'public.csstv_ingest(uuid, jsonb)', 'execute')
     or has_function_privilege('anon', 'public.csstv_ingest_base(uuid, jsonb)', 'execute')
     or has_function_privilege('anon', 'public.elo_apply_match_base(uuid)', 'execute') then
    raise exception 'replanteo 178: algo no quedó como tenía que quedar';
  end if;
end $$;

notify pgrst, 'reload schema';

commit;
