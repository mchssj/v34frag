-- 185: torneos, draft, PCW, Resultados y mapas por juego (docs/bitacora/2026-12-12-todo-por-juego-etapa-3a,
-- Daniel 2026-12-12). Etapa 3a. Va después del 184.
-- PROPUESTA: no aplicar en producción sin el visto bueno de Daniel.
--
--   mapas     map_pool.game: un catálogo por juego, con clave (game, name). mm_mode_maps y mm_prevetos llevan el juego
--             (el de su modo). Los mapas de los modos de otros juegos pasan a tener su propia entrada, activa, en el pool
--             por defecto y sin foto. Los que agregó el 178 a v34 (de_overpass y de_vertigo) salen de v34 si v34 no los usa.
--   torneos   events.game: el de su modo de juego (events_guard). Solo se inscriben equipos de ese juego; sus partidas, su
--             siembra, sus mapas y sus servidores son de ese juego.
--   draft     Los equipos, el pozo (ELO, rating y mixes) y los baneos, del juego del torneo. Arregla también que desde el
--             184 el draft leía la tabla en vivo de todos los juegos.
--   PCW       Por el juego del equipo: la publicación, las ofertas, la partida, los mapas y el servidor.
--   servidor  csstv_match_lookup no vincula una partida de otro juego; la reserva busca un servidor del juego.
--             game_servers_public lleva el juego del servidor.
--   partidas  tg_matches_game: la de un torneo es del juego del torneo y la de una PCW, del de sus equipos; no acepta un
--             servidor de otro juego. Sin torneo ni PCW, el juego sigue saliendo del servidor.
--   QA        (2026-12-12) el pool que llega junto con el cambio de modo se valida contra el juego nuevo; el rating de la
--             sala y los equipos parecidos del torneo histórico, por juego; el error de inscripción dice el nombre del modo.
--
-- Respaldo de lo que cambia en replanteo185_respaldo, para la inversa (reversas/185_todo_por_juego_3a.sql).

begin;

do $$ begin
  if to_regclass('public.replanteo185_respaldo') is not null then raise exception 'replanteo 185: ya se aplicó'; end if;
  if to_regclass('public.replanteo184_respaldo') is null then raise exception 'replanteo 185: falta el 184'; end if;
end $$;

-- ---------- respaldo y ayudantes (los mismos del 184) ----------

create table public.replanteo185_respaldo (
  orden int generated always as identity primary key, tipo text not null, firma text not null unique, nueva text,
  def text not null, acl aclitem[], opciones text[], comentario text);
alter table public.replanteo185_respaldo enable row level security;
revoke all on public.replanteo185_respaldo from public, anon, authenticated;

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

create or replace function pg_temp.guardar(fn regprocedure) returns void language sql as $$
  insert into public.replanteo185_respaldo (tipo, firma, def, acl, comentario)
  select 'function', oid::regprocedure::text, pg_get_functiondef(oid), proacl, obj_description(oid, 'pg_proc') from pg_proc where oid = fn $$;

create or replace function pg_temp.cambiar(d text, fn text, cambios text[][]) returns text language plpgsql as $$
declare i int; a text; b text;
begin
  d := replace(d, E'\r', ''); -- en producción hay cuerpos con CRLF
  for i in 1 .. array_length(cambios, 1) loop
    a := replace(cambios[i][1], E'\r', ''); b := replace(cambios[i][2], E'\r', '');
    if position(a in d) = 0 then raise exception 'replanteo 185: en % no se encontró: %', fn, left(a, 120); end if;
    d := replace(d, a, b);
  end loop;
  return d;
end $$;

-- Cambia el cuerpo: misma firma, mismos permisos.
create or replace function pg_temp.reemplazar(fn regprocedure, cambios text[][]) returns void language plpgsql as $$
begin
  perform pg_temp.guardar(fn);
  execute pg_temp.cambiar(pg_get_functiondef(fn), fn::text, cambios);
end $$;

-- Cambia también los argumentos: se borra y se crea, para que no queden dos versiones (PostgREST no sabría cuál llamar).
create or replace function pg_temp.cambiar_firma(fn regprocedure, cambios text[][]) returns void language plpgsql as $$
declare v_firma text := fn::text; v_name name := (select proname from pg_proc where oid = fn); d text; v_acl aclitem[]; v_nueva regprocedure; v_com text;
begin
  perform pg_temp.guardar(fn);
  d := pg_temp.cambiar(pg_get_functiondef(fn), v_firma, cambios);
  select proacl, obj_description(oid, 'pg_proc') into v_acl, v_com from pg_proc where oid = fn;
  execute 'drop function ' || v_firma;
  execute d;
  select oid into strict v_nueva from pg_proc where proname = v_name and pronamespace = 'public'::regnamespace;
  perform pg_temp.poner_acl('function', v_nueva::text, v_acl, (select proowner from pg_proc where oid = v_nueva));
  if v_com is not null then execute format('comment on function %s is %L', v_nueva, v_com); end if;
  update public.replanteo185_respaldo set nueva = v_nueva::text where firma = v_firma;
end $$;

-- Una vista nueva con los permisos de la de siempre (la API la lee con la clave pública).
create or replace function pg_temp.como(nueva text, vieja text) returns void language plpgsql as $$
begin
  perform pg_temp.poner_acl('table', 'public.' || nueva, (select relacl from pg_class where oid = ('public.' || vieja)::regclass),
                            (select relowner from pg_class where oid = ('public.' || nueva)::regclass));
end $$;

-- Como reemplazar, con una expresión regular que tiene que aparecer al menos una vez.
create or replace function pg_temp.reemplazar_re(fn regprocedure, patron text, por text) returns void language plpgsql as $$
declare d text := replace(pg_get_functiondef(fn), E'\r', '');
begin
  if d !~ patron then raise exception 'replanteo 185: en % no se encontró: %', fn, patron; end if;
  if not exists (select 1 from public.replanteo185_respaldo where firma = fn::text) then perform pg_temp.guardar(fn); end if;
  execute regexp_replace(d, patron, por, 'g');
end $$;

insert into public.replanteo185_respaldo (tipo, firma, def, acl, opciones, comentario)
select 'view', relname, pg_get_viewdef(oid), relacl, reloptions, obj_description(oid, 'pg_class')
  from pg_class where relnamespace = 'public'::regnamespace and relname in ('event_list', 'pcw_post_list', 'game_servers_public');

-- =====================================================================================================
-- 1. Mapas: un catálogo por juego
-- =====================================================================================================

-- Los mapas de v34 que se quitan (los vuelve a poner la inversa).
create table public.replanteo185_mapas as select * from public.map_pool where false;
alter table public.replanteo185_mapas enable row level security;
revoke all on public.replanteo185_mapas from public, anon, authenticated;

alter table public.map_pool add column game text not null default 'v34' references public.games(code);
comment on column public.map_pool.game is 'Juego del mapa: cada juego tiene su catálogo. Replanteo 185';


alter table public.mm_mode_maps drop constraint mm_mode_maps_map_fkey;
alter table public.mm_prevetos drop constraint mm_prevetos_map_fkey;
alter table public.map_pool drop constraint map_pool_pkey;
alter table public.map_pool add constraint map_pool_pkey primary key (game, name);

-- Una entrada por cada mapa que usan los modos de otro juego, en el orden del modo.
insert into public.map_pool (game, name, versions, position, active, mixes, veto_default)
select g.game, x.map, array[x.map], 300 + row_number() over (partition by g.game order by min(x.position), x.map), true, false, true
  from public.mm_mode_maps x join public.game_modes g on g.code = x.mode
 where g.game <> 'v34'
 group by g.game, x.map;

alter table public.mm_mode_maps add column game text;
update public.mm_mode_maps set game = mm_mode_game(mode);
alter table public.mm_mode_maps alter column game set not null;
alter table public.mm_prevetos add column game text;
update public.mm_prevetos set game = mm_mode_game(mode);
alter table public.mm_prevetos alter column game set not null;
comment on column public.mm_mode_maps.game is 'Juego del modo (lo pone mm_maps_game): el mapa es de su catálogo. Replanteo 185';
comment on column public.mm_prevetos.game is 'Juego del modo (lo pone mm_maps_game): el mapa es de su catálogo. Replanteo 185';

create function public.mm_maps_game() returns trigger language plpgsql set search_path = public as $$
begin
  new.game := mm_mode_game(new.mode);
  return new;
end $$;
revoke all on function public.mm_maps_game() from public, anon, authenticated;
create trigger mm_maps_game before insert or update of mode, game on public.mm_mode_maps for each row execute function public.mm_maps_game();
create trigger mm_maps_game before insert or update of mode, game on public.mm_prevetos for each row execute function public.mm_maps_game();

alter table public.mm_mode_maps add constraint mm_mode_maps_map_fkey foreign key (game, map)
  references public.map_pool (game, name) on update cascade on delete cascade;
alter table public.mm_prevetos add constraint mm_prevetos_map_fkey foreign key (game, map)
  references public.map_pool (game, name) on update cascade on delete cascade;

-- Los que agregó el 178 a v34 para CS:GO salen de v34 si v34 no los usa (partidas, torneos, PCW ni sus modos).
with fuera as (
  select m.name from public.map_pool m
   where m.game = 'v34' and m.name in ('de_overpass', 'de_vertigo') and m.position > 300
     and exists (select 1 from public.map_pool c where c.game <> 'v34' and c.name = m.name)
     and not exists (select 1 from public.matches x where x.game = 'v34' and x.map = m.name)
     and not exists (select 1 from public.events e where m.name = any(e.map_pool))
     and not exists (select 1 from public.pcw_posts p where m.name = any(p.map_pool))
     and not exists (select 1 from public.mm_mode_maps x where x.game = 'v34' and x.map = m.name)
), borrados as (
  delete from public.map_pool m using fuera f where m.game = 'v34' and m.name = f.name returning m.*
)
insert into public.replanteo185_mapas select name, versions, position, active, image_url, mixes, veto_default from borrados;

select pg_temp.cambiar_firma('public.map_pool_check(text[], text[], integer)', array[
  ['p_min integer)', 'p_min integer, p_game text DEFAULT ''v34''::text)'],
  ['select 1 from map_pool where name = x and active)', 'select 1 from map_pool where name = x and active and game = coalesce(p_game, ''v34''))'],
  ['  if v_bad is not null then raise exception ''El mapa % no está disponible'', v_bad; end if;',
   E'  if v_bad is not null and exists (select 1 from map_pool where name = v_bad and game <> coalesce(p_game, ''v34'')) then\n'
   '    raise exception ''El mapa % no es de %'', v_bad, (select name from games where code = coalesce(p_game, ''v34''));   -- (replanteo 185)\n'
   '  end if;\n'
   '  if v_bad is not null then raise exception ''El mapa % no está disponible'', v_bad; end if;']]);

select pg_temp.reemplazar('public.match_map_pool(uuid)', array[
  ['as names, m.best_of', 'as names, m.best_of, m.game'],
  [E'select mp.* from map_pool mp, pool\n   where case', E'select mp.* from map_pool mp, pool\n   where mp.game = pool.game and case']]);

select pg_temp.reemplazar('public.mm_lobby_json(uuid, uuid)', array[
  ['join map_pool mp on mp.name = mm.map', 'join map_pool mp on mp.name = mm.map and mp.game = mm.game']]);
select pg_temp.reemplazar('public.mm_my_profile(text)', array[
  ['join map_pool mp on mp.name = mm.map', 'join map_pool mp on mp.name = mm.map and mp.game = mm.game']]);
select pg_temp.reemplazar('public.mm_set_mode_maps(text, text[])', array[
  ['select 1 from map_pool m where m.name = n and m.active)', 'select 1 from map_pool m where m.name = n and m.active and m.game = mm_mode_game(p_mode))']]);
select pg_temp.reemplazar('public.mm_admin_lists(text, text, text)', array[
  ['on mm.map = mp.name and mm.mode = p_arg where mp.active)', 'on mm.map = mp.name and mm.game = mp.game and mm.mode = p_arg where mp.active and mp.game = mm_mode_game(p_arg))']]);

-- =====================================================================================================
-- 2. Torneos
-- =====================================================================================================

alter table public.events add column game text not null default 'v34' references public.games(code);
comment on column public.events.game is 'Juego del torneo: el de su modo (events_guard). Equipos, partidas, mapas, ELO y servidores de ese juego. Replanteo 185';
create index events_game on public.events (game) where game <> 'v34';

-- El juego de un torneo (v34 si no existe).
create function public.event_game(p_event uuid) returns text language sql stable set search_path = public as $$
  select coalesce((select game from events where id = p_event), 'v34') $$;
comment on function public.event_game(uuid) is 'Juego de un torneo (v34 si no existe). Replanteo 185';


select pg_temp.reemplazar('public.events_guard()', array[
  ['    new.approval := case when auth.uid() is null or is_admin() then ''approved'' else ''pending'' end;',
   E'    new.game := (select game from game_modes where code = new.game_mode);   -- (replanteo 185)\n    new.approval := case when auth.uid() is null or is_admin() then ''approved'' else ''pending'' end;'],
  ['  if new.historic is distinct from old.historic then raise exception',
   E'  -- (replanteo 185) el juego es el del modo; no cambia con equipos inscritos o anotados en el draft\n'
   '  new.game := coalesce((select game from game_modes where code = new.game_mode), old.game);\n'
   '  if new.game is distinct from old.game then\n'
   '    if exists (select 1 from tournament_registrations where event_id = new.id)\n'
   '       or exists (select 1 from event_draft_entries where event_id = new.id) then\n'
   '      raise exception ''Con equipos inscritos el torneo no cambia de juego'' using errcode = ''V3901'';\n'
   '    end if;\n'
   '    -- el pool era del otro juego: se vacía, salvo que llegue uno nuevo (events_map_pool lo valida con el juego nuevo)\n'
   '    if new.map_pool is not distinct from old.map_pool then new.map_pool := null; end if;\n'
   '  end if;\n'
   '  if new.historic is distinct from old.historic then raise exception']]);

select pg_temp.reemplazar('public.tournament_registrations_game()', array[
  [E'  if (select game from teams where id = new.team_id) <> ''v34'' then\n    raise exception ''Los torneos todavía son solo de CS:S v34: ese equipo es de otro juego'' using errcode = ''V3901'';',
   E'  if (select game from teams where id = new.team_id) is distinct from event_game(new.event_id) then   -- (replanteo 185)\n'
   '    raise exception ''Ese equipo es de otro juego: el torneo es de %'', (select name from games where code = event_game(new.event_id))\n'
   '      using errcode = ''V3901'';']]);

select pg_temp.reemplazar('public.event_seed_ranking(uuid)', array[
  ['join player_elo pe on pe.steam_id = p.steam_id', 'join player_elo pe on pe.steam_id = elo_key_game(p.steam_id, e.game) /* (replanteo 185) */']]);

select pg_temp.reemplazar('public.event_create_historic_team(uuid, text, text)', array[
  ['insert into teams(name, tag, kind, founded_at) values (v_name, v_tag, ''historic'', null)',
   'insert into teams(name, tag, kind, founded_at, game) values (v_name, v_tag, ''historic'', null, e.game)']]);

select pg_temp.reemplazar('public.team_eligible_modes(uuid)', array[
  ['from game_modes g where g.active', 'from game_modes g where g.active and g.game = coalesce((select game from teams where id = p_team), ''v34'') /* (replanteo 185) */']]);

-- La partida, sin servidor: la del torneo o la del primer equipo (PCW). Con servidor, la del servidor.
-- La de un torneo es del juego del torneo; la de una PCW, del de sus equipos: un servidor de otro juego no se acepta.
-- Las demás (mixes y matchmaking) siguen tomando el juego del servidor.
select pg_temp.reemplazar('public.tg_matches_game()', array[
  [E'begin\n  if new.server_id is not null then\n    new.game := coalesce((select game from game_servers where id = new.server_id), new.game);\n  end if;',
   E'declare v_fijo text; v_srv text;\n'
   'begin\n'
   '  -- (replanteo 185)\n'
   '  if new.event_id is not null then\n'
   '    v_fijo := event_game(new.event_id);\n'
   '  elsif new.kind = ''pcw'' and new.team1 is not null then\n'
   '    v_fijo := (select game from teams where id = new.team1);\n'
   '  end if;\n'
   '  if new.server_id is not null then\n'
   '    v_srv := (select game from game_servers where id = new.server_id);\n'
   '    if v_fijo is not null and v_srv is distinct from v_fijo and (tg_op = ''INSERT'' or new.server_id is distinct from old.server_id) then\n'
   '      raise exception ''Ese servidor es de %: la partida es de %'', (select name from games where code = v_srv),\n'
   '        (select name from games where code = v_fijo) using errcode = ''V3901'';\n'
   '    end if;\n'
   '    new.game := coalesce(v_srv, new.game);\n'
   '  elsif v_fijo is not null then\n'
   '    new.game := v_fijo;\n'
   '  end if;']]);

do $$
declare d text;
begin
  d := pg_temp.cambiar(pg_get_viewdef('public.event_list'::regclass), 'event_list', array[
    [E'AS sort_date\n   FROM ((events e', E'AS sort_date,\n    e.game\n   FROM ((events e']]);
  execute 'create or replace view public.event_list as ' || d;
end $$;

-- =====================================================================================================
-- 3. Draft de capitanes: del juego del torneo
-- =====================================================================================================

select pg_temp.cambiar_firma('public.draft_banned(uuid)', array[
  ['draft_banned(p_player uuid)', 'draft_banned(p_player uuid, p_game text DEFAULT ''v34''::text)'],
  ['ban_in_game(b.game, ''v34'')', 'ban_in_game(b.game, coalesce(p_game, ''v34''))']]);

select pg_temp.cambiar_firma('public.draft_eligible()', array[
  ['draft_eligible()', 'draft_eligible(p_game text DEFAULT ''v34''::text)'],
  ['where s.eligible', 'where s.game = coalesce(p_game, ''v34'') and s.eligible'],
  ['not draft_banned(s.player_id)', 'not draft_banned(s.player_id, p_game)']]);

select pg_temp.cambiar_firma('public.draft_eligible_count()', array[
  ['draft_eligible_count()', 'draft_eligible_count(p_game text DEFAULT ''v34''::text)'],
  ['from draft_eligible())', 'from draft_eligible(p_game))']]);

-- Las que reciben el torneo: baneos, elegibles y la tabla en vivo, del juego del torneo.
do $$
declare f text;
begin
  foreach f in array array['draft_pick_sub(uuid, uuid)', 'draft_sync_invites(uuid)', 'draft_signup(uuid, boolean)', 'draft_preview(uuid)',
                           'draft_captain_answer(uuid, boolean)', 'draft_next_turn(uuid)', 'draft_pick(uuid, uuid)',
                           'draft_add_sub(uuid, uuid, uuid)', 'draft_drop_banned(uuid)', 'draft_auto_pick(uuid, text)',
                           'draft_state(uuid)', 'draft_set_category(uuid, uuid, text)'] loop
    perform pg_temp.reemplazar_re(('public.' || f)::regprocedure, 'draft_banned\(([a-z_.]+)\)', 'draft_banned(\1, event_game(p_event))');
  end loop;
end $$;
select pg_temp.reemplazar_re('public.draft_signup(uuid, boolean)'::regprocedure, 'draft_eligible\(\)', 'draft_eligible(event_game(p_event))');
select pg_temp.reemplazar_re('public.draft_state(uuid)'::regprocedure, 'draft_eligible\(\)', 'draft_eligible(event_game(p_event))');
select pg_temp.reemplazar_re('public.draft_state(uuid)'::regprocedure, 'from season_live_standings s ',
                            'from (select * from season_live_standings where game = event_game(p_event)) s ');
select pg_temp.reemplazar_re('public.draft_sync_invites(uuid)'::regprocedure, 'from season_live_standings s ',
                            'from (select * from season_live_standings where game = event_game(p_event)) s ');
select pg_temp.reemplazar('public.draft_scores(uuid)', array[
  ['left join season_live_standings s on s.player_id = e.player_id',
   'left join season_live_standings s on s.player_id = e.player_id and s.game = event_game(p_event) /* (replanteo 185) */'],
  ['where mt.kind = ''mix'' and mps.rating is not null', 'where mt.kind = ''mix'' and mt.game = event_game(p_event) and mps.rating is not null']]);
select pg_temp.reemplazar('public.draft_make_ready(uuid)', array[
  ['team_name_taken(v_name || case when i > 1 then '' '' || i else '''' end, null)',
   'team_name_taken(v_name || case when i > 1 then '' '' || i else '''' end, null, event_game(p_event))'],
  ['''draft'', p_event, now())', '''draft'', p_event, now(), event_game(p_event))'],
  ['kind, draft_event_id, founded_at)', 'kind, draft_event_id, founded_at, game)']]);

-- =====================================================================================================
-- 4. PCW: del juego del equipo
-- =====================================================================================================

select pg_temp.cambiar_firma('public.pcw_make_side(text, uuid[], text[])', array[
  ['p_guests text[])', 'p_guests text[], p_game text DEFAULT ''v34''::text)'],
  ['guests, kind)', 'guests, kind, game)'],
  ['vistos, ''pcw'')', 'vistos, ''pcw'', coalesce(p_game, ''v34''))']]);

select pg_temp.cambiar_firma('public.create_pcw_post(text, integer, text, timestamptz, text, uuid[], text[], uuid, text[])', array[
  ['p_map_pool text[] DEFAULT NULL::text[])', 'p_map_pool text[] DEFAULT NULL::text[], p_game text DEFAULT ''v34''::text)'],
  ['declare tid uuid; pid uuid;', 'declare tid uuid; pid uuid; v_game text := coalesce((select game from teams where id = p_team), p_game, ''v34'');'],
  ['tid := pcw_make_side(p_name, p_players, p_guests);', 'tid := pcw_make_side(p_name, p_players, p_guests, v_game);   -- (replanteo 185)']]);

select pg_temp.reemplazar('public.pcw_offer_send(uuid, text, uuid[], text[], uuid, timestamptz)', array[
  ['tid := pcw_make_side(p_name, p_players, p_guests);',
   'tid := pcw_make_side(p_name, p_players, p_guests, (select game from teams where id = po.team_id));   -- (replanteo 185)']]);

select pg_temp.cambiar_firma('public.pcw_my_context()', array[
  ['pcw_my_context()', 'pcw_my_context(p_game text DEFAULT ''v34''::text)'],
  ['where game = ''v34'' and kind = ''official'' and', 'where game = coalesce(p_game, ''v34'') and kind = ''official'' and'],
  ['elo_key(me.steam_id)', 'elo_key_game(me.steam_id, p_game)'],
  ['elo_key(p.steam_id)', 'elo_key_game(p.steam_id, p_game)']]);

select pg_temp.reemplazar('public.pcw_posts_map_pool()', array[
  ['new.best_of);', 'new.best_of, (select game from teams where id = new.team_id));']]);
-- Con el juego nuevo (events_guard ya lo puso: los triggers corren por orden alfabético); el pool viejo era de otro juego.
select pg_temp.reemplazar('public.events_map_pool()', array[
  ['case when tg_op = ''UPDATE'' then old.map_pool end, event_max_bo(new.config));',
   'case when tg_op = ''UPDATE'' and new.game = old.game then old.map_pool end, event_max_bo(new.config), new.game);']]);

do $$
declare d text;
begin
  d := pg_temp.cambiar(pg_get_viewdef('public.pcw_post_list'::regclass), 'pcw_post_list', array[
    [E'po.map_pool\n   FROM', E'po.map_pool,\n    s.game\n   FROM']]);
  execute 'create or replace view public.pcw_post_list as ' || d;
end $$;

-- =====================================================================================================
-- 5. Servidores: la reserva y !match, del juego de la partida
-- =====================================================================================================

-- El juego de cada servidor, para ofrecer solo los del juego de la partida: game_servers solo lo lee el admin, y quien
-- inicia una partida puede ser el organizador del torneo.
do $$
declare d text;
begin
  d := pg_temp.cambiar(pg_get_viewdef('public.game_servers_public'::regclass), 'game_servers_public', array[
    [E'    listed\n   FROM game_servers', E'    listed,\n    game\n   FROM game_servers']]);
  execute 'create or replace view public.game_servers_public as ' || d;
end $$;

select pg_temp.reemplazar('public.booking_assign(uuid)', array[
  ['v_server := server_free(''pcw'');', 'v_server := server_free(''pcw'', ''{}'', (select game from matches where id = b.match_id));   -- (replanteo 185)']]);

select pg_temp.reemplazar('public.csstv_match_lookup(text, text)', array[
  ['select x.id, x.kind, x.status,', 'select x.game, x.id, x.kind, x.status,'],
  ['  if m.status not in (''upcoming'', ''live'') then',
   E'  -- (replanteo 185) una partida de un juego se vincula en un servidor de ese juego\n'
   '  if m.game is distinct from (select game from game_servers where id = v_srv) then\n'
   '    return ''ok=0'' || linea || ''error=Esa partida es de '' || coalesce((select name from games where code = m.game), m.game)\n'
   '           || '': vincúlala en un servidor de ese juego'';\n'
   '  end if;\n'
   '  if m.status not in (''upcoming'', ''live'') then']]);

-- =====================================================================================================
-- 6. Arreglos de la QA (2026-12-12)
-- =====================================================================================================

-- El rating de la sala de la serie, del juego de la serie. Sin juego, de todos (mm_balance_elos: es de la etapa 3b).
select pg_temp.cambiar_firma('public.player_recent_rating(uuid[], integer)', array[
  ['p_days integer DEFAULT 28)', 'p_days integer DEFAULT 28, p_game text DEFAULT NULL::text)'],
  ['where s.player_id = any(p_players) and m.status = ''finished''',
   'where s.player_id = any(p_players) and m.status = ''finished'' and (p_game is null or m.game = p_game) /* (replanteo 185) */']]);

-- Los equipos parecidos de un torneo histórico, del juego del torneo.
select pg_temp.cambiar_firma('public.historic_team_similar(text)', array[
  ['historic_team_similar(p_name text)', 'historic_team_similar(p_name text, p_game text DEFAULT ''v34''::text)'],
  ['and t.dissolved_at is null', 'and t.dissolved_at is null and t.game = coalesce(p_game, ''v34'') /* (replanteo 185) */']]);

-- El error de inscripción dice el nombre del modo ("2 vs 2"), no su código ("csgo_2v2").
select pg_temp.reemplazar('public.event_register(uuid, uuid, uuid[], uuid[], integer)', array[
  ['jugadores activos (modo %)'', ppt, e.game_mode;',
   'jugadores activos (modo %)'', ppt, (select name from game_modes where code = e.game_mode);   -- (replanteo 185)']]);

notify pgrst, 'reload schema';
commit;
