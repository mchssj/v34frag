-- 186: ajustes del ELO, balance, nivel, tierlists, clips y el resto de Administración por juego
-- (docs/bitacora/2026-12-12-todo-por-juego-etapa-3b, Daniel 2026-12-12). Etapa 3b. Va después del 185.
-- PROPUESTA: no aplicar en producción sin el visto bueno de Daniel.
--
--   ELO       Los ajustes a mano son del juego elegido: se guardan con su clave de ELO (csgo:7656… en CS:GO, la que ya
--             espera season_rank) y el recálculo de un jugador los aplica en su juego. Borrar un mix de CS:GO toca el
--             ELO de CS:GO. El aviso "ya estás en la tabla de la temporada" sale en cada juego.
--   balance   mm_balance_overrides.game: el ajuste y el rating del balance, del juego del modo de la sala.
--   nivel     player_level_game: en visitas, comentarios, Quiénes somos y el autor de una tierlist, el del juego elegido
--             (sin ELO en ese juego, sin nivel).
--   tierlists tierlists.game: hasta 10 y una destacada por juego; el banco y los equipos, del juego.
--   clips     match_clip_list.game; el renderizador toma solo partidas de v34 (graba con el cliente de CS:S).
--   admin     Demos, salas, servidores, métricas y aceptaciones del matchmaking, por juego.
--
-- Respaldo de lo que cambia en replanteo186_respaldo, para la inversa (reversas/186_todo_por_juego_3b.sql).

begin;


do $$ begin
  if to_regclass('public.replanteo186_respaldo') is not null then raise exception 'replanteo 186: ya se aplicó'; end if;
  if to_regclass('public.replanteo185_respaldo') is null then raise exception 'replanteo 186: falta el 185'; end if;
end $$;

-- ---------- respaldo y ayudantes (los mismos del 185) ----------

create table public.replanteo186_respaldo (
  orden int generated always as identity primary key, tipo text not null, firma text not null unique, nueva text,
  def text not null, acl aclitem[], opciones text[], comentario text);
alter table public.replanteo186_respaldo enable row level security;
revoke all on public.replanteo186_respaldo from public, anon, authenticated;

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
  insert into public.replanteo186_respaldo (tipo, firma, def, acl, comentario)
  select 'function', oid::regprocedure::text, pg_get_functiondef(oid), proacl, obj_description(oid, 'pg_proc') from pg_proc where oid = fn $$;

create or replace function pg_temp.cambiar(d text, fn text, cambios text[][]) returns text language plpgsql as $$
declare i int; a text; b text;
begin
  d := replace(d, E'\r', ''); -- en producción hay cuerpos con CRLF
  for i in 1 .. array_length(cambios, 1) loop
    a := replace(cambios[i][1], E'\r', ''); b := replace(cambios[i][2], E'\r', '');
    if position(a in d) = 0 then raise exception 'replanteo 186: en % no se encontró: %', fn, left(a, 120); end if;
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
  update public.replanteo186_respaldo set nueva = v_nueva::text where firma = v_firma;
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
  if d !~ patron then raise exception 'replanteo 186: en % no se encontró: %', fn, patron; end if;
  if not exists (select 1 from public.replanteo186_respaldo where firma = fn::text) then perform pg_temp.guardar(fn); end if;
  execute regexp_replace(d, patron, por, 'g');
end $$;


-- Una vista con columnas nuevas al final (o con otra expresión en una que ya tiene): mismas opciones y permisos.
create or replace function pg_temp.vista(v text, cambios text[][]) returns void language plpgsql as $$
declare o text[] := (select reloptions from pg_class where oid = ('public.' || v)::regclass);
begin
  execute 'create or replace view public.' || v
          || case when o is null then '' else ' with (' || array_to_string(o, ', ') || ')' end
          || ' as ' || pg_temp.cambiar(pg_get_viewdef(('public.' || v)::regclass), v, cambios);
end $$;

insert into public.replanteo186_respaldo (tipo, firma, def, acl, opciones, comentario)
select 'view', relname, pg_get_viewdef(oid), relacl, reloptions, obj_description(oid, 'pg_class')
  from pg_class where relnamespace = 'public'::regnamespace
   and relname in ('match_clip_ranked', 'match_clip_list', 'featured_clips_shown', 'admin_demo_list',
                   'admin_elo_adjustment_list', 'player_elo_adjustment_list');

-- =====================================================================================================
-- 1. ELO del staff: los ajustes a mano, del juego elegido
-- =====================================================================================================

-- Los ajustes se guardan con la clave de ELO del juego (la de player_elo: 7656… en v34, csgo:7656… en CS:GO), que es
-- la que ya espera season_rank. Los de hoy son todos de v34.
alter table public.elo_adjustments drop constraint elo_adjustments_steam_id_check;
alter table public.elo_adjustments add constraint elo_adjustments_steam_id_check
  check (steam_id ~ '^((csgo|csso):)?(7656119[0-9]{10}|765612[0-9]{11})$'::text);

select pg_temp.cambiar_firma('public.elo_adjust_players(uuid[], integer, integer, text)', array[
  ['p_set_elo integer, p_reason text)', 'p_set_elo integer, p_reason text, p_game text DEFAULT ''v34''::text)'],
  ['  select count(distinct x) into v_n',
   E'  -- (replanteo 186) el juego del ajuste\n'
   '  if not exists (select 1 from games where code = coalesce(p_game, ''v34'')) then\n'
   '    raise exception ''Ese juego no existe'' using errcode = ''22023'';\n'
   '  end if;\n'
   '  select count(distinct x) into v_n'],
  ['where e.steam_id in (select pl.steam_id from players pl where pl.id = any(p_players))',
   'where e.steam_id in (select elo_key_game(pl.steam_id, p_game) from players pl where pl.id = any(p_players))'],
  ['for p in select pl.id, pl.nick, pl.steam_id from players pl',
   'for p in select pl.id, pl.nick, elo_key_game(pl.steam_id, p_game) as steam_id from players pl']]);

select pg_temp.cambiar_firma('public.elo_add_adjustment(text[], integer, text, timestamp with time zone)', array[
  ['p_at timestamp with time zone DEFAULT now())', 'p_at timestamp with time zone DEFAULT now(), p_game text DEFAULT ''v34''::text)'],
  ['values (x, p_delta, btrim(p_reason), coalesce(p_at, now()));
    perform elo_apply_adjustment(x, p_delta);',
   'values (case when coalesce(p_game, ''v34'') = ''v34'' then x else elo_key_game(x, p_game) end, p_delta, btrim(p_reason), coalesce(p_at, now()));
    perform elo_apply_adjustment(case when coalesce(p_game, ''v34'') = ''v34'' then x else elo_key_game(x, p_game) end, p_delta);   -- (replanteo 186)']]);

-- El recálculo de un jugador aplica los ajustes del juego que recalcula (antes, solo los de v34).
select pg_temp.reemplazar('public.elo_recompute_player_base(text, text[])', array[
  ['elo_adjustments where steam_id = any(ids) and v_g = ''v34''',
   'elo_adjustments where steam_id = any(array(select v_pre || x from unnest(ids) x)) /* (replanteo 186) */']]);

-- Borrar un mix de CS:GO toca el ELO de CS:GO (antes, el de v34).
select pg_temp.reemplazar('public.admin_delete_mix(uuid, text)', array[
  ['where steam_id in (select elo_key(s.steam_id) from match_player_stats s where s.match_id = p_match)',
   'where steam_id in (select elo_key_game(s.steam_id, m.game) from match_player_stats s where s.match_id = p_match)'],
  ['values (r.steam_id, r.elo_delta,',
   'values (case when m.game = ''v34'' then r.steam_id else elo_key_game(r.steam_id, m.game) end, r.elo_delta,   -- (replanteo 186)'],
  ['perform elo_apply_adjustment(r.steam_id, -r.elo_delta);',
   'perform elo_apply_adjustment(elo_key_game(r.steam_id, m.game), -r.elo_delta);'],
  ['where steam_id = elo_key(r.steam_id);', 'where steam_id = elo_key_game(r.steam_id, m.game);']]);

-- (QA) Deshacer el último ajuste de otro juego de alguien que no jugó en ese juego no le deja un ELO de 1000:
-- sin partidas ni ajustes, no tiene ELO de ese juego (ni nivel, ni puesto en su ranking).
select pg_temp.reemplazar('public.elo_remove_adjustment(bigint)', array[
  ['    perform elo_apply_adjustment(a.steam_id, -a.delta);
  end if;',
   '    perform elo_apply_adjustment(a.steam_id, -a.delta);
  end if;
  delete from player_elo e   -- (replanteo 186)
   where e.steam_id = a.steam_id and a.steam_id ~ ''^(csgo|csso):'' and e.matches = 0
     and not exists (select 1 from elo_adjustments b where b.steam_id = a.steam_id);']]);

-- (QA 2) Los avisos de un mix interrumpido dicen su juego: el admin lo revisa con ese juego elegido arriba.
select pg_temp.reemplazar('public.tg_notify_match_crashes()', array[
  ['jsonb_build_object(''match_id'', new.match_id, ''map'', m.map))',
   'jsonb_build_object(''match_id'', new.match_id, ''map'', m.map, ''game'', m.game))'],
  ['''applied'', new.decision = ''applied''))',
   '''applied'', new.decision = ''applied'', ''game'', m.game))']]);

select pg_temp.reemplazar('public.tg_notify_elo_adjustments()', array[
  ['users_of_steam(array[a.steam_id])', 'users_of_steam(array[regexp_replace(a.steam_id, ''^(csgo|csso):'', '''')])'],
  ['''removed'', tg_op = ''DELETE'')',
   '''removed'', tg_op = ''DELETE'', ''game'', coalesce(substring(a.steam_id from ''^(csgo|csso):''), ''v34''))']]);

-- "Ya estás en la tabla de la temporada" también en CS:GO: desde la etapa 2 cada juego tiene su tabla.
select pg_temp.reemplazar('public.tg_notify_player_elo()', array[
  ['if new.matches > old.matches and new.steam_id !~ ''^(csgo|csso):'' then  -- (replanteo 180) las temporadas son de v34',
   'if new.matches > old.matches then  -- (replanteo 186) en cada juego, con sus mixes'],
  ['where elo_key(mps.steam_id) = new.steam_id and m.kind = ''mix''',
   'where elo_key_game(mps.steam_id, m.game) = new.steam_id and m.kind = ''mix'''],
  ['''min_matches'', s.min_matches)',
   '''min_matches'', s.min_matches, ''game'', coalesce(substring(new.steam_id from ''^(csgo|csso):''), ''v34''))']]);

-- Las listas: la ficha sale del SteamID sin el prefijo del juego, y el juego, del prefijo.
select pg_temp.vista('admin_elo_adjustment_list', array[
  ['a.steam_id,', 'regexp_replace(a.steam_id, ''^(csgo|csso):''::text, ''''::text) AS steam_id,'],
  ['ON ((x.steam_id = a.steam_id)))', 'ON ((x.steam_id = regexp_replace(a.steam_id, ''^(csgo|csso):''::text, ''''::text))))'],
  [E'a.source\n   FROM', E'a.source,\n    COALESCE(SUBSTRING(a.steam_id FROM ''^(csgo|csso):''::text), ''v34''::text) AS game\n   FROM']]);
select pg_temp.vista('player_elo_adjustment_list', array[
  ['ON ((x.steam_id = a.steam_id)))', 'ON ((x.steam_id = regexp_replace(a.steam_id, ''^(csgo|csso):''::text, ''''::text))))'],
  [E'a.applied_at\n   FROM', E'a.applied_at,\n    COALESCE(SUBSTRING(a.steam_id FROM ''^(csgo|csso):''::text), ''v34''::text) AS game\n   FROM']]);

-- =====================================================================================================
-- 2. Balance del matchmaking: el ajuste y el rating, del juego del modo
-- =====================================================================================================

alter table public.mm_balance_overrides add column game text not null default 'v34' references public.games(code);
alter table public.mm_balance_overrides drop constraint mm_balance_overrides_pkey;
alter table public.mm_balance_overrides add constraint mm_balance_overrides_pkey primary key (player_id, game);
comment on column public.mm_balance_overrides.game is 'Juego del ajuste: vale para las salas de ese juego. Replanteo 186';
alter table public.mm_balance_override_log add column game text not null default 'v34';
comment on column public.mm_balance_override_log.game is 'Juego del ajuste. Replanteo 186';

select pg_temp.reemplazar('public.tg_mm_balance_override_log()', array[
  ['insert into mm_balance_override_log (player_id, action, points_after, expires_after, reason, set_by)
    values (new.player_id, ''set'',',
   'insert into mm_balance_override_log (game, player_id, action, points_after, expires_after, reason, set_by)
    values (new.game, new.player_id, ''set'','],
  ['insert into mm_balance_override_log (player_id, action, points_before, points_after, expires_before, expires_after, reason, set_by)
    values (new.player_id, ''update'',',
   'insert into mm_balance_override_log (game, player_id, action, points_before, points_after, expires_before, expires_after, reason, set_by)
    values (new.game, new.player_id, ''update'','],
  ['insert into mm_balance_override_log (player_id, action, points_before, expires_before, reason, set_by)
    values (old.player_id, ''clear'',',
   'insert into mm_balance_override_log (game, player_id, action, points_before, expires_before, reason, set_by)
    values (old.game, old.player_id, ''clear'',']]);

select pg_temp.cambiar_firma('public.mm_balance_override_set(uuid, integer, text, text, integer)', array[
  ['p_days integer DEFAULT 30)', 'p_days integer DEFAULT 30, p_game text DEFAULT ''v34''::text)'],
  ['  if p_points is null or p_points = 0 then',
   E'  if not exists (select 1 from games where code = coalesce(p_game, ''v34'')) then   -- (replanteo 186)\n'
   '    raise exception ''mm_balance_override_set: no existe el juego %'', p_game;\n'
   '  end if;\n'
   '  if p_points is null or p_points = 0 then'],
  ['insert into mm_balance_overrides (player_id, points, reason, set_by, expires_at)
  values (p_player,',
   'insert into mm_balance_overrides (game, player_id, points, reason, set_by, expires_at)
  values (coalesce(p_game, ''v34''), p_player,'],
  ['on conflict (player_id) do update', 'on conflict (player_id, game) do update']]);

select pg_temp.cambiar_firma('public.mm_balance_override_clear(uuid, text, text)', array[
  ['p_reason text, p_by text)', 'p_reason text, p_by text, p_game text DEFAULT ''v34''::text)'],
  ['delete from mm_balance_overrides where player_id = p_player;',
   'delete from mm_balance_overrides where player_id = p_player and game = coalesce(p_game, ''v34'');   -- (replanteo 186)']]);

select pg_temp.cambiar_firma('public.mm_balance_elos(uuid[], integer[])', array[
  ['p_elos integer[])', 'p_elos integer[], p_game text DEFAULT ''v34''::text)'],
  ['where o.player_id = any (p_players) and o.expires_at > now())',
   'where o.player_id = any (p_players) and o.expires_at > now() and o.game = coalesce(p_game, ''v34''))'],
  ['c.balance_rating_days) r on', 'c.balance_rating_days, coalesce(p_game, ''v34'')) r on'],
  ['on ov.player_id = e.player_id and ov.expires_at > now()',
   'on ov.player_id = e.player_id and ov.expires_at > now() and ov.game = coalesce(p_game, ''v34'')   -- (replanteo 186) del juego del modo']]);

select pg_temp.reemplazar('public.mm_try_build(text)', array[
  ['v_bal := mm_balance_elos(v_players, v_elos);', 'v_bal := mm_balance_elos(v_players, v_elos, mm_mode_game(p_mode));   -- (replanteo 186)']]);

-- =====================================================================================================
-- 3. El nivel junto al nombre, del juego elegido
-- =====================================================================================================

-- En v34, como siempre (sin ELO, el inicial). En otro juego, sin ELO de ese juego no hay nivel.
create function public.player_level_game(p_player uuid, p_game text) returns integer
language sql stable set search_path to 'public' as $$
  select case when coalesce(p_game, 'v34') = 'v34' then elo_level(mm_player_elo(p_player))
              else elo_level((select e.elo from players p join player_elo e on e.steam_id = elo_key_game(p.steam_id, p_game)
                               where p.id = p_player)) end $$;
comment on function public.player_level_game(uuid, text) is
  'Nivel (1 a 10) de una ficha en un juego: en v34, como mm_player_elo; en otro, null sin ELO de ese juego. Replanteo 186';

select pg_temp.cambiar_firma('public.my_profile_visits()', array[
  ['my_profile_visits()', 'my_profile_visits(p_game text DEFAULT ''v34''::text)'],
  ['''level'', elo_level(mm_player_elo(p.id))', '''level'', player_level_game(p.id, p_game)']]);

select pg_temp.cambiar_firma('public.profile_wall(uuid, timestamp with time zone)', array[
  ['p_before timestamp with time zone DEFAULT NULL::timestamp with time zone)',
   'p_before timestamp with time zone DEFAULT NULL::timestamp with time zone, p_game text DEFAULT ''v34''::text)'],
  ['''level'', elo_level(mm_player_elo(a.id))', '''level'', player_level_game(a.id, p_game)']]);

select pg_temp.cambiar_firma('public.staff_public()', array[
  ['staff_public()', 'staff_public(p_game text DEFAULT ''v34''::text)'],
  ['elo_level(mm_player_elo(p.id)) as level', 'player_level_game(p.id, p_game) as level']]);

select pg_temp.cambiar_firma('public.tierlist_author_json(uuid)', array[
  ['tierlist_author_json(p_player uuid)', 'tierlist_author_json(p_player uuid, p_game text DEFAULT ''v34''::text)'],
  ['''level'', elo_level(mm_player_elo(p.id))', '''level'', player_level_game(p.id, p_game)']]);

-- =====================================================================================================
-- 4. Tierlists por juego
-- =====================================================================================================

alter table public.tierlists add column game text not null default 'v34' references public.games(code);
comment on column public.tierlists.game is 'Juego de la tierlist: el elegido al crearla (una copia, el de la original). Replanteo 186';
drop index public.tierlists_one_featured;
create unique index tierlists_one_featured on public.tierlists (player_id, game) where featured;

select pg_temp.cambiar_firma('public.tierlist_create(text, text)', array[
  ['tierlist_create(p_name text, p_kind text)', 'tierlist_create(p_name text, p_kind text, p_game text DEFAULT ''v34''::text)'],
  ['  perform pg_advisory_xact_lock(hashtext(''tierlists:'' || auth.uid()::text));',
   E'  if not exists (select 1 from games where code = coalesce(p_game, ''v34'')) then   -- (replanteo 186)\n'
   '    raise exception ''Ese juego no existe'' using errcode = ''P0001'';\n'
   '  end if;\n'
   '  perform pg_advisory_xact_lock(hashtext(''tierlists:'' || auth.uid()::text));'],
  ['if (select count(*) from tierlists where owner = auth.uid()) >= 10 then
    raise exception ''Llegaste al tope de 10 tierlists: borra una para armar otra''',
   'if (select count(*) from tierlists where owner = auth.uid() and game = coalesce(p_game, ''v34'')) >= 10 then
    raise exception ''Llegaste al tope de 10 tierlists en este juego: borra una para armar otra'''],
  ['insert into tierlists (owner, player_id, name, kind) values (auth.uid(), v_player, v_name, p_kind)',
   'insert into tierlists (owner, player_id, name, kind, game) values (auth.uid(), v_player, v_name, p_kind, coalesce(p_game, ''v34''))'],
  ['from (select id, elo from player_overview where elo is not null order by elo desc, id limit 30) o;',
   'from (select id, elo from player_overview where elo is not null and coalesce(p_game, ''v34'') = ''v34''
             union all   -- (replanteo 186) el ranking del juego
            select id, elo from player_ranking_by_game where game = p_game and p_game <> ''v34'' and elo is not null
             order by elo desc, id limit 30) o;'],
  ['where t.game = ''v34'' and t.kind <> ''pcw''', 'where t.game = coalesce(p_game, ''v34'') and t.kind <> ''pcw''']]);

select pg_temp.reemplazar('public.tierlist_copy(uuid)', array[
  ['if (select count(*) from tierlists where owner = auth.uid()) >= 10 then
    raise exception ''Llegaste al tope de 10 tierlists: borra una para copiar otra''',
   'if (select count(*) from tierlists where owner = auth.uid() and game = t.game) >= 10 then
    raise exception ''Llegaste al tope de 10 tierlists en este juego: borra una para copiar otra'''],
  ['insert into tierlists (owner, player_id, name, kind, copied_from)
  values (auth.uid(), v_player, left(t.name, 32) || '' (copia)'', t.kind, t.id)',
   'insert into tierlists (owner, player_id, name, kind, copied_from, game)
  values (auth.uid(), v_player, left(t.name, 32) || '' (copia)'', t.kind, t.id, t.game)']]);

select pg_temp.reemplazar('public.tierlist_feature(uuid, boolean)', array[
  ['where player_id = t.player_id and featured and id <> t.id', 'where player_id = t.player_id and game = t.game and featured and id <> t.id']]);

select pg_temp.reemplazar('public.tierlist_insert_items(tierlists, uuid, jsonb)', array[
  ['raise exception ''Uno de los equipos ya no existe'' using errcode = ''P0001''; end if;',
   E'raise exception ''Uno de los equipos ya no existe'' using errcode = ''P0001''; end if;\n'
   '      if not exists (select 1 from teams where id = v_ref and game = t.game) then   -- (replanteo 186)\n'
   '        raise exception ''Uno de los equipos es de otro juego: esta tierlist es de %'', (select name from games where code = t.game) using errcode = ''P0001'';\n'
   '      end if;']]);

select pg_temp.cambiar_firma('public.tierlists_of(uuid)', array[
  ['tierlists_of(p_player uuid)', 'tierlists_of(p_player uuid, p_game text DEFAULT NULL::text)'],
  ['''count'', (select count(*) from tierlists where owner = me)',
   '''count'', (select count(*) from tierlists where owner = me and game = coalesce(p_game, ''v34''))'],
  ['''id'', t.id, ''name'', t.name, ''kind'', t.kind,', '''id'', t.id, ''name'', t.name, ''kind'', t.kind, ''game'', t.game,'],
  ['from tierlists t where t.player_id = p_player));',
   'from tierlists t where t.player_id = p_player and (p_game is null or t.game = p_game)));   -- (replanteo 186)']]);

select pg_temp.reemplazar('public.tierlist_get(uuid)', array[
  ['''id'', t.id, ''name'', t.name, ''kind'', t.kind,', '''id'', t.id, ''name'', t.name, ''kind'', t.kind, ''game'', t.game,'],
  ['tierlist_author_json(t.player_id)', 'tierlist_author_json(t.player_id, t.game)'],
  ['(select count(*) from tierlists where owner = me) < 10', '(select count(*) from tierlists where owner = me and game = t.game) < 10']]);

select pg_temp.reemplazar('public.tierlist_comment_json(tierlist_comments, uuid, boolean)', array[
  ['tierlist_author_json(p.id)', 'tierlist_author_json(p.id, (select game from tierlists where id = c.tierlist_id))']]);

-- =====================================================================================================
-- 5. Clips: el juego de la partida; el renderizador, solo v34
-- =====================================================================================================

select pg_temp.vista('match_clip_ranked', array[[E'c.video_review AS review\n   FROM', E'c.video_review AS review,\n    m.game\n   FROM']]);
select pg_temp.vista('match_clip_list', array[[E'    review\n   FROM', E'    review,\n    game\n   FROM']]);

-- El renderizador graba con el cliente de CS:S v34: las jugadas de otro juego se guardan, sin video, hasta que haya uno.
select pg_temp.reemplazar('public.clip_render_claim(text)', array[
  ['and l.demo_status = ''uploaded''
   order by', 'and l.demo_status = ''uploaded'' and l.game = ''v34''   -- (replanteo 186)
   order by']]);

-- =====================================================================================================
-- 6. Administración: servidores, demos, salas, métricas y aceptaciones del juego
-- =====================================================================================================

select pg_temp.vista('admin_demo_list', array[[E'AS search\n   FROM', E'AS search,\n    m.game\n   FROM']]);

-- El resumen de Demos por juego (admin_demo_summary sigue igual: lo lee la API de antes).
create view public.admin_demo_summary_by_game as
 select m.game,
    (count(*) filter (where m.demo_status = 'pending'))::integer as pending,
    (count(*) filter (where m.demo_status = 'uploaded'))::integer as uploaded,
    (count(*) filter (where m.demo_status = 'missing'))::integer as missing,
    (count(*) filter (where m.demo_status = 'expired'))::integer as expired,
    (coalesce(sum(m.demo_size) filter (where m.demo_status = 'uploaded'), 0::numeric))::bigint as uploaded_bytes,
    min(coalesce(m.played_at, m.starts_at)) filter (where m.demo_status = 'pending') as oldest_pending_at,
    (select max(w.last_seen_at) from demo_workers w where w.active) as worker_last_seen_at,
    (exists (select 1 from demo_workers w where w.active and w.last_seen_at > now() - '00:25:00'::interval)) as worker_online
   from matches m
  where m.demo_status <> 'none' and is_admin()
  group by m.game;
select pg_temp.como('admin_demo_summary_by_game', 'admin_demo_summary');
comment on view public.admin_demo_summary_by_game is 'admin_demo_summary de cada juego (Administración › Servidores › Demos). Replanteo 186';

select pg_temp.reemplazar('public.mm_admin_lists(text, text, text)', array[
  ['from mm_lobbies l where l.status not in (''finished'', ''cancelled''))',
   'from mm_lobbies l where l.status not in (''finished'', ''cancelled'') and (p_game is null or mm_mode_game(l.mode) = p_game))'],
  ['from game_servers s left join mm_server_state st on st.server_id = s.id)',
   'from game_servers s left join mm_server_state st on st.server_id = s.id where p_game is null or s.game = p_game)'],
  ['from mm_lobbies l where l.created_at > now() - make_interval(days => coalesce(p_arg::int, 7)) group by 1, 2)',
   'from mm_lobbies l where l.created_at > now() - make_interval(days => coalesce(p_arg::int, 7))
                         and (p_game is null or mm_mode_game(l.mode) = p_game) group by 1, 2)']]);

select pg_temp.cambiar_firma('public.mm_admin_accept_times(integer)', array[
  ['p_days integer DEFAULT 30)', 'p_days integer DEFAULT 30, p_game text DEFAULT NULL::text)'],
  ['where l.created_at > now() - make_interval(days => greatest(1, least(coalesce(p_days, 30), 365)))',
   'where l.created_at > now() - make_interval(days => greatest(1, least(coalesce(p_days, 30), 365)))
         and (p_game is null or mm_mode_game(l.mode) = p_game)   -- (replanteo 186)']]);

notify pgrst, 'reload schema';
commit;
