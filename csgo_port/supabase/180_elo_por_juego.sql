-- Replanteo 180: el ELO de CSSO y CS:GO en toda la web, y el juego de cada mix (csgo_port y csso_port, 2026-12-03).
-- Va después del 178 (varios juegos); no depende del 179 ni del 181.
--
-- El 178 guardó el ELO de cada juego aparte (claves 'csgo:7656…' y 'csso:7656…' en player_elo), pero dejó fuera:
--
-- 1. Vistas con el juego (columna nueva al final, `game`):
--    - live_match_list y mix_list: el juego del servidor (en vivo) o de la partida (terminada). La web lo muestra y
--      "Ver en TV" abre el juego que corresponde.
--    - player_matches: el juego de cada partida del historial.
--    - player_elo_history: el juego, y `n` se cuenta por jugador y juego (en v34 da lo mismo que antes: hasta que haya
--      partidas de otro juego, es idéntico).
-- 2. player_game_elos(ficha): el ELO de la ficha en CSSO y CS:GO, con su puesto en ese juego (perfil).
-- 3. mm_my_profile: `elo_games` con el ELO de la ficha en cada juego, para el medidor de Jugar.
-- 4. tg_notify_player_elo: encuentra la ficha de las claves con juego (subir o bajar de nivel en CSSO o CS:GO, con el juego
--    en el aviso). El aviso de "ya entras en la temporada" sigue siendo solo de v34, como las temporadas.
-- 5. elo_recompute_player: recalcula cada juego por separado. Antes de esto mezclaba todas las partidas de la ficha en
--    su ELO de v34 (con una partida de CS:GO, un recálculo la sumaba a v34). Ahora la original queda como
--    elo_recompute_player_base y solo mira las partidas del juego de cml.elo_game; la nueva la llama una vez por juego.
--    Los ajustes a mano (elo_adjustments) y las temporadas siguen siendo solo de v34.
--
-- Las funciones y vistas de antes quedan en replanteo180_funciones para la inversa (reversas/180_elo_por_juego.sql).

begin;

do $$ begin
  if to_regclass('public.games') is null or to_regprocedure('public.elo_key_game(text, text)') is null then
    raise exception 'replanteo 180: falta el 178 (varios juegos)';
  end if;
  if to_regclass('public.replanteo180_funciones') is not null then raise exception 'replanteo 180: ya está aplicado'; end if;
  if to_regprocedure('public.elo_recompute_player(text, text[])') is null then
    raise exception 'replanteo 180: cambió la firma de elo_recompute_player';
  end if;
end $$;

create or replace function pg_temp.reemplazar(fn regprocedure, cambios text[][]) returns void language plpgsql as $$
declare d text := replace(pg_get_functiondef(fn), E'\r', ''); i int; a text; b text; -- sin \r: en producción hay cuerpos con CRLF
begin
  for i in 1 .. array_length(cambios, 1) loop
    a := replace(cambios[i][1], E'\r', ''); b := replace(cambios[i][2], E'\r', '');
    if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then
      raise exception 'replanteo 180: en % no se encontró una sola vez: %', fn, left(a, 80);
    end if;
    d := replace(d, a, b);
  end loop;
  execute d;
end $$;

-- Una vista con una columna más al final (y otros reemplazos), con create or replace: conserva permisos y comentarios.
create or replace function pg_temp.vista(v text, cambios text[][]) returns void language plpgsql as $$
declare d text := pg_get_viewdef(v::regclass); i int; a text; b text;
  opts text := (select array_to_string(reloptions, ', ') from pg_class where oid = v::regclass);
begin
  for i in 1 .. array_length(cambios, 1) loop
    a := replace(cambios[i][1], E'\r', ''); b := replace(cambios[i][2], E'\r', '');
    if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then
      raise exception 'replanteo 180: en la vista % no se encontró una sola vez: %', v, left(a, 80);
    end if;
    d := replace(d, a, b);
  end loop;
  execute 'create or replace view ' || v || case when opts is null then '' else ' with (' || opts || ')' end || ' as ' || d;
end $$;

create or replace function pg_temp.poner_acl(obj text, acl aclitem[]) returns void language plpgsql as $$
declare r record; v_owner oid := (select proowner from pg_proc where oid = to_regprocedure(obj));
begin
  execute format('revoke all on function %s from public, anon, authenticated, service_role', obj);
  if acl is null then execute format('grant execute on function %s to public', obj); return; end if;
  for r in select a.privilege_type, a.grantee from aclexplode(acl) a where a.grantee <> v_owner loop
    execute format('grant %s on function %s to %s', r.privilege_type, obj,
                   case when r.grantee = 0 then 'public' else quote_ident(r.grantee::regrole::text) end);
  end loop;
end $$;

-- Respaldo: funciones (def y permisos) y vistas (def, opciones, permisos, dueño y comentarios) de antes.
create table public.replanteo180_funciones (
  nombre text primary key, def text not null, acl aclitem[], opciones text[], comentario text, orden int
);
alter table public.replanteo180_funciones enable row level security;
insert into public.replanteo180_funciones(nombre, def, acl)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid), p.proacl from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.proname in ('tg_notify_player_elo', 'elo_recompute_player', 'mm_my_profile');
insert into public.replanteo180_funciones(nombre, def, acl, opciones, comentario, orden)
select 'view:' || c.relname, pg_get_viewdef(c.oid), c.relacl, c.reloptions, obj_description(c.oid, 'pg_class'), x.orden
  from (values ('live_match_list', 1), ('mix_list', 2), ('mix_stats', 3), ('player_matches', 4), ('player_elo_history', 5)) x(nombre, orden)
  join pg_class c on c.oid = ('public.' || x.nombre)::regclass;

-- =====================================================================================================
-- 1. Vistas con el juego
-- =====================================================================================================

select pg_temp.vista('public.live_match_list', array[
  [$a$          WHERE (steam_owner(csstv_steam64((e.value ->> 'steamid'::text))) IS NOT NULL)) AS player_ids
   FROM$a$,
   $b$          WHERE (steam_owner(csstv_steam64((e.value ->> 'steamid'::text))) IS NOT NULL)) AS player_ids,
    COALESCE(( SELECT gs.game FROM game_servers gs WHERE (gs.id = l.server_id)), 'v34'::text) AS game
   FROM$b$]
]);

select pg_temp.vista('public.mix_list', array[
  [$a$    1 AS live_rank
   FROM$a$,
   $b$    1 AS live_rank,
    l.game
   FROM$b$],
  [$a$    0 AS live_rank
   FROM$a$,
   $b$    0 AS live_rank,
    m.game
   FROM$b$]
]);

select pg_temp.vista('public.player_matches', array[
  [$a$          WHERE ((x.event_id = ev.event_id) AND (x.stage = ev.stage) AND (NOT (x.phase IS DISTINCT FROM ev.phase)))) AS last_round
   FROM$a$,
   $b$          WHERE ((x.event_id = ev.event_id) AND (x.stage = ev.stage) AND (NOT (x.phase IS DISTINCT FROM ev.phase)))) AS last_round,
    m.game
   FROM$b$]
]);

select pg_temp.vista('public.player_elo_history', array[
  ['PARTITION BY s.player_id ORDER BY', 'PARTITION BY s.player_id, m.game ORDER BY'],
  [$a$s.match_id DESC))::integer AS n
   FROM$a$,
   $b$s.match_id DESC))::integer AS n,
    m.game
   FROM$b$]
]);

comment on column public.live_match_list.game is 'Juego del servidor del mix (v34, csso o csgo). Replanteo 180';
comment on column public.mix_list.game is 'Juego del mix: el del servidor (en vivo) o el de la partida (terminado). Replanteo 180';
comment on column public.player_matches.game is 'Juego de la partida. Replanteo 180';
comment on column public.player_elo_history.game is 'Juego de la partida; n se cuenta por jugador y juego. Replanteo 180';

-- =====================================================================================================
-- 2. El ELO de una ficha en CSSO y CS:GO (perfil)
-- =====================================================================================================

create function public.player_game_elos(p_player uuid)
  returns table (game text, elo integer, peak_elo integer, matches integer, pos bigint)
  language sql stable security definer set search_path = public as $$
  select g.code, e.elo, e.peak_elo, e.matches,
         (select count(*) + 1 from player_elo o
           where o.steam_id like g.code || ':%' and o.elo > e.elo and o.matches > 0)
    from games g
    join players p on p.id = p_player
    join player_elo e on e.steam_id = elo_key_game(p.steam_id, g.code)
   where g.code <> 'v34' and e.matches > 0
   order by g.sort $$;
comment on function public.player_game_elos(uuid) is
  'ELO de una ficha en CSSO y CS:GO (solo los juegos en los que jugó), con su puesto en ese juego. Replanteo 180';
revoke all on function public.player_game_elos(uuid) from public;
grant execute on function public.player_game_elos(uuid) to anon, authenticated, service_role;

-- =====================================================================================================
-- 3. El medidor de Jugar
-- =====================================================================================================

select pg_temp.reemplazar('public.mm_my_profile()', array[
  [$a$    'me', coalesce($a$,
   $b$    'elo_games', case when v_player.id is not null then jsonb_build_object(  -- (replanteo 180)
                       'csgo', mm_player_elo_game(v_player.id, 'csgo'), 'csso', mm_player_elo_game(v_player.id, 'csso')) end,
    'me', coalesce($b$]
]);

-- =====================================================================================================
-- 4. Avisos de ELO
-- =====================================================================================================

select pg_temp.reemplazar('public.tg_notify_player_elo()', array[
  ['v_users := users_of_steam(array[new.steam_id]);',
   'v_users := users_of_steam(array[regexp_replace(new.steam_id, ''^(csgo|csso):'', '''')]);  -- (replanteo 180) la ficha de una clave con juego'],
  [$a$'elo', new.elo));$a$,
   $b$'elo', new.elo,
                     'game', coalesce(substring(new.steam_id from '^(csgo|csso):'), 'v34')));  -- (replanteo 180)$b$],
  ['if new.matches > old.matches then',
   'if new.matches > old.matches and new.steam_id !~ ''^(csgo|csso):'' then  -- (replanteo 180) las temporadas son de v34']
]);

-- =====================================================================================================
-- 5. elo_recompute_player por juego
-- =====================================================================================================

alter function public.elo_recompute_player(text, text[]) rename to elo_recompute_player_base;
revoke all on function public.elo_recompute_player_base(text, text[]) from public, anon, authenticated, service_role;

select pg_temp.reemplazar('public.elo_recompute_player_base(text, text[])', array[
  [$a$  v_mult numeric;
begin$a$,
   $b$  v_mult numeric;
  v_g    text := coalesce(nullif(current_setting('cml.elo_game', true), ''), 'v34');  -- (replanteo 180) el juego que se recalcula
  v_pre  text;
  v_raw  text;
  v_keys text[];
begin
  v_pre := case when v_g = 'v34' then '' else v_g || ':' end;$b$],
  [$a$  p_key := elo_key(p_key);
$a$,
   $b$  p_key := elo_key(p_key);
  v_raw := regexp_replace(p_key, '^(csgo|csso):', '');
$b$],
  [$a$    from player_steam_all a where a.player_id = (select id from players where steam_id = p_key);
$a$,
   $b$    from player_steam_all a where a.player_id = (select id from players where steam_id = v_raw);
  ids := coalesce(ids, array[v_raw]);
  v_keys := array(select v_pre || x from unnest(ids || p_from) x);
$b$],
  [$a$coalesce(array_agg(a.steam_id), array[p_key]) into ids$a$,
   $b$array_agg(a.steam_id) into ids$b$],
  [$a$   where e.steam_id = any(ids || p_from) order by$a$,
   $b$   where e.steam_id = any(v_keys) order by$b$],
  [$a$  delete from player_elo where steam_id = any(ids || p_from);$a$,
   $b$  delete from player_elo where steam_id = any(v_keys);$b$],
  [$a$   where steam_id = any(ids) and elo_after is not null;$a$,
   $b$   where steam_id = any(ids) and elo_after is not null and match_id in (select id from matches where game = v_g);$b$],
  [$a$where steam_id = any(ids) and win_prob is not null)$a$,
   $b$where steam_id = any(ids) and win_prob is not null and match_id in (select id from matches where game = v_g))$b$],
  [$a$and not exists (select 1 from elo_adjustments where steam_id = any(ids)) then$a$,
   $b$and not exists (select 1 from elo_adjustments where steam_id = any(ids) and v_g = 'v34') then$b$],
  [$a$       where m.kind = 'mix' and m.status = 'finished'
$a$,
   $b$       where m.kind = 'mix' and m.status = 'finished' and m.game = v_g
$b$],
  [$a$select applied_at, 0, null, id, null from elo_adjustments where steam_id = any(ids)$a$,
   $b$select applied_at, 0, null, id, null from elo_adjustments where steam_id = any(ids) and v_g = 'v34'$b$]
]);

create function public.elo_recompute_player(p_key text, p_from text[] default '{}'::text[]) returns integer
  language plpgsql security definer set search_path = public as $$
declare v_prev text := coalesce(current_setting('cml.elo_game', true), ''); g text; n integer := 0;
  v_raw text := regexp_replace(p_key, '^(csgo|csso):', '');
begin
  if p_key is null then return 0; end if;
  for g in select code from games order by sort loop
    perform set_config('cml.elo_game', g, true);
    n := n + elo_recompute_player_base(v_raw, p_from);
  end loop;
  perform set_config('cml.elo_game', v_prev, true);
  return n;
exception when others then
  perform set_config('cml.elo_game', v_prev, true);
  raise;
end $$;
comment on function public.elo_recompute_player(text, text[]) is
  'Recalcula el ELO de una ficha en cada juego por separado (elo_recompute_player_base con cml.elo_game). Replanteo 180';
select pg_temp.poner_acl('public.elo_recompute_player(text,text[])',
  (select acl from public.replanteo180_funciones where nombre = 'elo_recompute_player(text,text[])'));

-- Comprobaciones
do $$ begin
  if has_function_privilege('anon', 'public.elo_recompute_player_base(text, text[])', 'execute')
     or (select proacl from pg_proc where oid = 'public.elo_recompute_player(text, text[])'::regprocedure)
        is distinct from (select acl from public.replanteo180_funciones where nombre = 'elo_recompute_player(text,text[])')
     or (select proacl from pg_proc where oid = 'public.mm_my_profile()'::regprocedure)
        is distinct from (select acl from public.replanteo180_funciones where nombre = 'mm_my_profile()')
     or exists (select 1 from public.replanteo180_funciones f join pg_class c on c.oid = to_regclass('public.' || substr(f.nombre, 6))
                 where f.nombre like 'view:%' and c.relacl is distinct from f.acl) then
    raise exception 'replanteo 180: cambiaron los permisos de algo';
  end if;
end $$;

notify pgrst, 'reload schema';
commit;
