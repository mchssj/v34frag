-- 183: baneos, sanciones y equipos por juego (docs/bitacora/2026-12-11-todo-por-juego, Daniel 2026-12-11). Etapa 1 de 3.
-- PROPUESTA: no aplicar en producción sin el visto bueno de Daniel. Va después del 182.
--
--   baneos     bans.game: el juego, o null para todos. Lo que había queda en 'v34'. ban_ips.game, solo para las IP sueltas
--              (las atadas a un baneo siguen al baneo). Los servidores solo ven lo de su juego y lo de todos: el juego sale
--              del servidor del token, así que los plugins no cambian. La cola, igual.
--   sanciones  mm_bans, mm_penalties y mm_penalty_log con su juego: cada juego tiene su escalón.
--   equipos    teams.game, fijo desde que se crea. Nombre, sigla, tope de capitanías, equipo principal y posiciones del
--              ranking, por juego. Torneos y PCW siguen solo en v34 (etapa 3): un equipo de otro juego no entra.
--   permisos   ban_insert quedó abierta a cualquiera en el 170 (la versión de 12 argumentos se creó sin revoke): se cierra.
--
-- Funciona con y sin el 174 (ac_auto_ban). Respaldo de lo que cambia en replanteo183_respaldo, para la inversa
-- (reversas/183_todo_por_juego.sql).

begin;

do $$ begin
  if to_regclass('public.replanteo183_respaldo') is not null then raise exception 'replanteo 183: ya se aplicó'; end if;
  if to_regprocedure('public.mm_mode_game(text)') is null or to_regprocedure('public.csstv_stattrak(text, text, jsonb)') is null then
    raise exception 'replanteo 183: faltan los replanteos 178 a 182';
  end if;
  if to_regprocedure('public.ban_create(uuid, text, text, text, timestamptz)') is null then
    raise exception 'replanteo 183: falta el 170 (ban_create con código de motivo)';
  end if;
end $$;

-- ---------- respaldo y ayudantes ----------

-- firma: la de antes. nueva: la de después, si cambió.
create table public.replanteo183_respaldo (
  orden int generated always as identity primary key, tipo text not null, firma text not null unique, nueva text,
  def text not null, acl aclitem[], opciones text[], comentario text);
alter table public.replanteo183_respaldo enable row level security;
revoke all on public.replanteo183_respaldo from public, anon, authenticated;

create or replace function pg_temp.poner_acl(kind text, obj text, acl aclitem[], v_owner oid) returns void language plpgsql as $$
declare r record;
begin
  execute format('revoke all on %s %s from public, anon, authenticated, service_role', kind, obj);
  if acl is null then   -- los de por defecto: una función la puede llamar cualquiera
    if kind = 'function' then execute format('grant execute on function %s to public', obj); end if;
    return;
  end if;
  for r in select a.privilege_type, a.grantee from aclexplode(acl) a where a.grantee <> v_owner loop
    execute format('grant %s on %s %s to %s', r.privilege_type, kind, obj,
                   case when r.grantee = 0 then 'public' else quote_ident(r.grantee::regrole::text) end);
  end loop;
end $$;

create or replace function pg_temp.guardar(fn regprocedure) returns void language sql as $$
  insert into public.replanteo183_respaldo (tipo, firma, def, acl, comentario)
  select 'function', oid::regprocedure::text, pg_get_functiondef(oid), proacl, obj_description(oid, 'pg_proc') from pg_proc where oid = fn $$;

create or replace function pg_temp.cambiar(d text, fn text, cambios text[][]) returns text language plpgsql as $$
declare i int; a text; b text;
begin
  d := replace(d, E'\r', ''); -- en producción hay cuerpos con CRLF
  for i in 1 .. array_length(cambios, 1) loop
    a := replace(cambios[i][1], E'\r', ''); b := replace(cambios[i][2], E'\r', '');
    if position(a in d) = 0 then raise exception 'replanteo 183: en % no se encontró: %', fn, left(a, 120); end if;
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
  update public.replanteo183_respaldo set nueva = v_nueva::text where firma = v_firma;
end $$;

insert into public.replanteo183_respaldo (tipo, firma, def, acl, opciones, comentario)
select 'view', relname, pg_get_viewdef(oid), relacl, reloptions, obj_description(oid, 'pg_class')
  from pg_class where relnamespace = 'public'::regnamespace
   and relname in ('ban_list', 'team_overview', 'admin_team_list', 'team_members_view', 'team_ranking', 'player_overview',
                   'season_standings_list', 'player_ranking_search');

-- ---------- 1. Columnas ----------

alter table public.bans add column game text default 'v34' references public.games(code);
comment on column public.bans.game is 'El juego del baneo; null: todos los juegos. Replanteo 183';
alter table public.ban_ips add column game text default 'v34' references public.games(code);
comment on column public.ban_ips.game is 'Solo para las IP sueltas (ban_id null): su juego; null: todos. Las de un baneo siguen a bans.game. Replanteo 183';
alter table public.mm_bans add column game text not null default 'v34' references public.games(code);
alter table public.mm_penalties add column game text not null default 'v34' references public.games(code);
alter table public.mm_penalties drop constraint mm_penalties_pkey;
alter table public.mm_penalties add constraint mm_penalties_pkey primary key (user_id, game);
alter table public.mm_penalty_log add column game text not null default 'v34' references public.games(code);
alter table public.teams add column game text not null default 'v34' references public.games(code);
create index teams_game on public.teams (game) where kind = 'official' and dissolved_at is null;
comment on column public.teams.game is 'El juego del equipo. No cambia. Replanteo 183';

-- ---------- 2. Ayudantes ----------

create function public.ban_in_game(p_ban_game text, p_game text) returns boolean language sql immutable parallel safe as $$
  select p_ban_game is null or p_game is null or p_ban_game = p_game $$;
comment on function public.ban_in_game(text, text) is 'Si algo con ese juego (null: todos) alcanza a p_game (null: cualquiera). Replanteo 183';

create function public.server_game(p_server uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce((select game from game_servers where id = p_server), 'v34') $$;

-- El juego de un reporte: el de su sala o, si no, el de su partida.
create function public.mm_report_game(p_lobby uuid, p_match uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce((select mm_mode_game(mode) from mm_lobbies where id = p_lobby), (select game from matches where id = p_match), 'v34') $$;

revoke all on function public.server_game(uuid), public.mm_report_game(uuid, uuid) from public, anon, authenticated;

-- ---------- 3. Baneos ----------

select pg_temp.cambiar_firma('public.ban_active_for(text)', array[
  ['p_steam text)', 'p_steam text, p_game text DEFAULT NULL::text)'],
  ['and (b.steam_id = p_steam', E'and ban_in_game(b.game, p_game) -- (replanteo 183)\n     and (b.steam_id = p_steam']]);
select pg_temp.cambiar_firma('public.ban_active_target(uuid, text)', array[
  ['p_steam text)', 'p_steam text, p_game text DEFAULT NULL::text)'],
  ['and ((p_steam is not null', E'and ban_in_game(b.game, p_game) -- (replanteo 183)\n     and ((p_steam is not null']]);

-- Una sola ban_insert. La de 12 argumentos (170) estaba abierta a todos: con la clave pública se podía banear a cualquiera.
select pg_temp.guardar('public.ban_insert(uuid, text, text, text, timestamptz, text, uuid, text, text, uuid)');
select pg_temp.guardar('public.ban_insert(uuid, text, text, text, timestamptz, text, uuid, text, text, uuid, text, text)');
drop function public.ban_insert(uuid, text, text, text, timestamptz, text, uuid, text, text, uuid);
drop function public.ban_insert(uuid, text, text, text, timestamptz, text, uuid, text, text, uuid, text, text);
create function public.ban_insert(p_player uuid, p_steam text, p_nick text, p_reason text, p_expires timestamptz, p_source text, p_by uuid,
    p_by_steam text, p_by_name text, p_server uuid, p_reason_code text default null, p_description text default null, p_game text default null)
  returns uuid language plpgsql security definer set search_path = public as $$
declare v_player uuid; v_steam text; v_nick text; v_id uuid; v_perm uuid;
begin
  if p_player is not null then
    select id, steam_id, nick into v_player, v_steam, v_nick from players where id = p_player;
    if v_player is null then raise exception 'No existe esa ficha'; end if;
    -- Sin SteamID también: el baneo saca de la cola y les llega a los servidores cuando vincule uno (replanteo 147).
  else
    if not coalesce(is_steam64(p_steam), false) then raise exception 'SteamID inválido'; end if;
    v_steam := p_steam;
    v_player := steam_owner(p_steam);
    select nick into v_nick from players where id = v_player;
  end if;
  v_nick := left(coalesce(nullif(btrim(p_nick), ''), v_nick,
    (select s.nick from match_player_stats s join matches m on m.id = s.match_id
      where v_steam is not null and s.steam_id = v_steam and s.nick is not null
      order by coalesce(m.played_at, s.created_at) desc limit 1)), 64);

  -- Uno a la vez por ficha (o por SteamID sin ficha).
  perform pg_advisory_xact_lock(hashtext('ban:' || coalesce(v_player::text, v_steam)));

  -- (replanteo 183) Desde el servidor, un permanente que ya lo frena ahí alcanza. Desde la web, solo importa el que se reemplazaría.
  select id into v_perm from ban_active_target(v_player, v_steam, p_game)
   where expires_at is null and (p_source <> 'web' or game is not distinct from p_game) limit 1;
  if v_perm is not null and p_source = 'server' then return v_perm; end if;
  if v_perm is not null and p_source = 'web' and not is_admin() then
    raise exception 'Ya tiene un baneo permanente: solo un admin lo puede cambiar' using errcode = '42501';
  end if;

  insert into bans (player_id, steam_id, nick, reason, reason_code, description, expires_at, source,
                    created_by, created_by_steam, created_by_name, server_id, game)
  values (v_player, v_steam, v_nick, btrim(p_reason), p_reason_code, nullif(btrim(coalesce(p_description, '')), ''),
          p_expires, p_source, p_by, p_by_steam, left(nullif(btrim(p_by_name), ''), 64), p_server, p_game)
  returning id into v_id;

  -- (replanteo 183) Reemplaza al del mismo juego. Uno de todos los juegos, además, a los de cada juego que no duren más que él:
  -- si no, un baneo corto de todos le acortaría uno largo de un juego. Uno de un juego no toca al de todos.
  update bans set lifted_at = now(), lifted_by = p_by, lifted_by_steam = p_by_steam, lifted_by_name = left(nullif(btrim(p_by_name), ''), 64),
                  lift_reason = 'Reemplazado por un baneo nuevo', replaced_by = v_id
   where id in (select a.id from ban_active_target(v_player, v_steam, p_game) a
                 where a.id <> v_id and (a.game is not distinct from p_game
                                         or (p_game is null and (p_expires is null or a.expires_at <= p_expires))));
  return v_id;
end $$;
comment on function public.ban_insert(uuid, text, text, text, timestamptz, text, uuid, text, text, uuid, text, text, text)
  is 'Pone un baneo sin revisar permisos: solo la llaman otras funciones. p_game null: todos los juegos. Replanteos 31, 170 y 183';
revoke all on function public.ban_insert(uuid, text, text, text, timestamptz, text, uuid, text, text, uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.ban_insert(uuid, text, text, text, timestamptz, text, uuid, text, text, uuid, text, text, text) to service_role;

select pg_temp.cambiar_firma('public.ban_create(uuid, text, text, text, timestamptz)', array[
  ['p_expires timestamp with time zone)', 'p_expires timestamp with time zone, p_game text DEFAULT ''v34''::text)'],
  ['  if p_reason_code is not null and ban_reason_label(p_reason_code) is null then',
   $b$  -- (replanteo 183) null: todos los juegos
  if p_game is not null and not exists (select 1 from games where code = p_game) then raise exception 'No existe ese juego'; end if;
  if p_reason_code is not null and ban_reason_label(p_reason_code) is null then$b$],
  ['ban_active_target(p_player, v_steam)', 'ban_active_target(p_player, v_steam, p_game)'],
  [E'null, null, null,\n                     p_reason_code, v_desc)', E'null, null, null,\n                     p_reason_code, v_desc, p_game)']]);
select pg_temp.cambiar_firma('public.ban_support_quota(uuid, text)', array[
  ['p_steam text)', 'p_steam text, p_game text DEFAULT NULL::text)'],
  ['ban_active_target(p_player, ban_target_steam(p_player, p_steam))', 'ban_active_target(p_player, ban_target_steam(p_player, p_steam), p_game)']]);

-- El que evade queda baneado donde lo estaba el original (sin baneo detrás de la máquina, en todos).
select pg_temp.reemplazar('public.ac_evasion_ban(uuid, uuid)', array[
  ['''CMLeague Anticheat'', null);', '''CMLeague Anticheat'', null, null, null, (select game from bans where id = v_orig)); -- (replanteo 183)']]);
-- El baneo automático (174) es de todos los juegos: uno permanente de un solo juego no alcanza.
do $$ begin
  if to_regprocedure('public.ac_auto_ban(uuid, bigint, uuid)') is not null then
    perform pg_temp.reemplazar('public.ac_auto_ban(uuid, bigint, uuid)', array[
      ['from ban_active_target(v_player, s.steam_id) where expires_at is null limit 1',
       'from ban_active_target(v_player, s.steam_id) where expires_at is null and game is null limit 1 /* (replanteo 183) */']]);
  end if;
end $$;

-- Por IP
select pg_temp.cambiar_firma('public.ip_ban_match(inet, uuid, uuid)', array[
  ['p_user uuid)', 'p_user uuid, p_game text DEFAULT NULL::text)'],
  ['i.lifted_at is null and i.expires_at > now()', E'i.lifted_at is null and i.expires_at > now()\n     and ban_in_game(case when i.ban_id is null then i.game else b.game end, p_game) -- (replanteo 183)']]);
select pg_temp.cambiar_firma('public.ip_banned_for(inet, uuid)', array[
  ['p_user uuid)', 'p_user uuid, p_game text DEFAULT NULL::text)'], ['ip_ban_match(p_ip, null, p_user)', 'ip_ban_match(p_ip, null, p_user, p_game)']]);
select pg_temp.cambiar_firma('public.request_ip_banned()', array[
  ['request_ip_banned()', 'request_ip_banned(p_game text DEFAULT NULL::text)'], ['ip_banned_for(request_ip(), auth.uid())', 'ip_banned_for(request_ip(), auth.uid(), p_game)']]);
-- También corre al entrar a un grupo, que no es de ningún juego: ahí cuenta una IP baneada en cualquiera, como antes.
select pg_temp.reemplazar('public.mm_ip_guard()', array[
  ['request_ip_banned()', 'request_ip_banned((select g.game from game_modes g where g.code = to_jsonb(new)->>''mode''))']]);
select pg_temp.cambiar_firma('public.admin_ban_ip_add_loose(text, text, integer, uuid[], uuid[])', array[
  ['p_except_users uuid[] DEFAULT ''{}''::uuid[])', 'p_except_users uuid[] DEFAULT ''{}''::uuid[], p_game text DEFAULT ''v34''::text)'],
  ['expires_at, created_by, reason, source)', 'expires_at, created_by, reason, source, game)'],
  ['auth.uid(), v_reason, ''web'')', 'auth.uid(), v_reason, ''web'', p_game)']]);
select pg_temp.cambiar_firma('public.admin_ban_ips_loose()', array[
  ['admin_ban_ips_loose()', 'admin_ban_ips_loose(p_game text DEFAULT NULL::text)'],
  ['active boolean, exceptions jsonb)', 'active boolean, exceptions jsonb, game text)'],
  ['where e.ban_ip_id = i.id), ''[]''::jsonb)', 'where e.ban_ip_id = i.id), ''[]''::jsonb), i.game'],
  ['where i.ban_id is null and', 'where i.ban_id is null and ban_in_game(i.game, p_game) and']]);
-- Los bloqueos por reconexión son de un servidor: el juego, el suyo (para la lista de Administración).
select pg_temp.cambiar_firma('public.admin_conn_blocks()', array[
  ['status text, search text)', 'status text, search text, game text)'],
  ['coalesce(x.steam_id, ''''))', 'coalesce(x.steam_id, '''')), x.game'],
  ['coalesce(s.internal_name, s.name) as server_name,', 'coalesce(s.internal_name, s.name) as server_name, s.game,']]);

-- Lo que preguntan los servidores: el juego sale de su token.
select pg_temp.reemplazar('public.csstv_ban_add(text, text, text, text, text, integer, text)', array[
  ['p_admin_name, v_server);', 'p_admin_name, v_server, null, null, server_game(v_server)); -- (replanteo 183)']]);
select pg_temp.reemplazar('public.csstv_ban_check(text, text)', array[
  ['declare s64 text; b bans;', 'declare s64 text; b bans; v_game text;'],
  ['perform csstv_auth(p_token);', 'v_game := server_game(csstv_auth(p_token)); -- (replanteo 183)'],
  ['ban_active_for(s64)', 'ban_active_for(s64, v_game)']]);
select pg_temp.reemplazar('public.csstv_ban_check_ip(text, text, text)', array[
  ['v_user uuid; m record;', 'v_user uuid; m record; v_game text;'],
  ['perform csstv_auth(p_token);', 'v_game := server_game(csstv_auth(p_token)); -- (replanteo 183)'],
  ['ban_active_for(s64)', 'ban_active_for(s64, v_game)'],
  ['ip_ban_match(v_ip, v_player, v_user)', 'ip_ban_match(v_ip, v_player, v_user, v_game)']]);
select pg_temp.reemplazar('public.csstv_ban_ip_add(text, text, integer, text, text, text, uuid)', array[
  ['created_by_name, server_id, source)', 'created_by_name, server_id, source, game)'],
  ['v_server, ''server'')', 'v_server, ''server'', server_game(v_server)) -- (replanteo 183)']]);
select pg_temp.reemplazar('public.csstv_ban_ip_lift(text, text, text, text)', array[
  ['where ip = v and lifted_at is null;',
   $b$where ip = v and lifted_at is null -- (replanteo 183) lo que frena en el juego de este servidor
     and ban_in_game(case when ban_id is null then game else (select b.game from bans b where b.id = ban_id) end, server_game(v_server));$b$]]);
select pg_temp.reemplazar('public.csstv_ban_lift(text, text, text, text)', array[
  ['from ban_active_for(s64) a', 'from ban_active_for(s64, server_game(v_server)) a']]);
select pg_temp.reemplazar('public.csstv_ban_ips_active(text)', array[
  ['declare v_items jsonb;', 'declare v_items jsonb; v_game text;'],
  ['perform csstv_auth(p_token);', 'v_game := server_game(csstv_auth(p_token)); -- (replanteo 183)'],
  ['where i.lifted_at is null and i.expires_at > now()',
   E'where i.lifted_at is null and i.expires_at > now()\n     and ban_in_game(case when i.ban_id is null then i.game else b.game end, v_game)']]);
select pg_temp.reemplazar('public.csstv_ban_ips_compact(text)', array[
  ['declare v text;', 'declare v text; v_game text;'],
  ['perform csstv_auth(p_token);', 'v_game := server_game(csstv_auth(p_token)); -- (replanteo 183)'],
  ['and i.lifted_at is null and i.expires_at > now()',
   E'and i.lifted_at is null and i.expires_at > now()\n     and ban_in_game(case when i.ban_id is null then i.game else b.game end, v_game)']]);
select pg_temp.reemplazar('public.csstv_ban_list(text)', array[
  ['declare v text;', 'declare v text; v_game text;'],
  ['perform csstv_auth(p_token);', 'v_game := server_game(csstv_auth(p_token)); -- (replanteo 183)'],
  ['where b.lifted_at is null and (b.expires_at is null or b.expires_at > now())',
   'where b.lifted_at is null and (b.expires_at is null or b.expires_at > now()) and ban_in_game(b.game, v_game)'],
  ['where i.lifted_at is null and i.expires_at > now()',
   'where i.lifted_at is null and i.expires_at > now() and ban_in_game(case when i.ban_id is null then i.game else b.game end, v_game)']]);
-- Ahora puede haber dos activos a la vez (el del juego y el de todos): por SteamID va el que más dura, uno solo.
select pg_temp.reemplazar('public.csstv_bans_compact(text)', array[
  ['declare v text;', 'declare v text; v_game text;'],
  ['perform csstv_auth(p_token);', 'v_game := server_game(csstv_auth(p_token)); -- (replanteo 183)'],
  [$a$  select coalesce(string_agg(distinct csstv_steam0(s) || '|' || coalesce(extract(epoch from b.expires_at)::bigint, 0), ';'), '')
    into v
    from bans b, unnest(ban_steams(b.player_id, b.steam_id)) s
   where s is not null and b.lifted_at is null and (b.expires_at is null or b.expires_at > now());$a$,
   $b$  select coalesce(string_agg(x.steam || '|' || x.vence, ';' order by x.steam), '') into v
    from (select csstv_steam0(s) as steam,
                 case when bool_or(b.expires_at is null) then 0 else extract(epoch from max(b.expires_at))::bigint end as vence
            from bans b, unnest(ban_steams(b.player_id, b.steam_id)) s
           where s is not null and b.lifted_at is null and (b.expires_at is null or b.expires_at > now()) and ban_in_game(b.game, v_game)
           group by 1) x;$b$]]);
select pg_temp.reemplazar('public.csstv_bans_since(text, text)', array[
  ['v_items jsonb;', 'v_items jsonb; v_game text;'],
  ['perform csstv_auth(p_token);', 'v_game := server_game(csstv_auth(p_token)); -- (replanteo 183)'],
  ['where s is not null', 'where s is not null and ban_in_game(b.game, v_game)'],
  [E'             end\n    ) t;', E'             end\n    ) t\n   where t.active or not exists (select 1 from ban_active_for(t.s, v_game)); -- (replanteo 183) sigue baneado por otro']]);

create or replace view public.ban_list as
 select b.id, o.player_id, coalesce(p.nick, b.nick) as nick, b.steam_id, b.reason, b.reason_code, b.description, b.created_at, b.expires_at,
    (b.expires_at is null) as permanent,
    case when b.lifted_at is not null then 'lifted'::text
         when b.expires_at is not null and b.expires_at <= now() then 'expired'::text else 'active'::text end as status,
    b.source, b.server_id, g.name as server_name, b.created_by, pc.tag as created_by_alias, b.created_by_name, b.updated_at, b.lifted_at,
    b.lift_reason, b.lifted_by, pl.tag as lifted_by_alias, b.lifted_by_name, b.replaced_by,
    search_norm(concat_ws(' '::text, coalesce(p.nick, b.nick), b.reason, case when o.player_id is null then b.steam_id else null::text end)) as search,
    search_norm(concat_ws(' '::text, coalesce(p.nick, b.nick), b.reason, b.steam_id)) as search_all,
    b.game
   from bans b
     cross join lateral (select ban_owner(b.player_id, b.steam_id) as player_id) o
     left join players p on p.id = o.player_id
     left join game_servers g on g.id = b.server_id
     left join profiles pc on pc.id = b.created_by
     left join profiles pl on pl.id = b.lifted_by;

-- ---------- 4. La cola ----------

select pg_temp.cambiar_firma('public.mm_block_reason(uuid)', array[
  ['p_user uuid)', 'p_user uuid, p_game text DEFAULT ''v34''::text)'],
  ['from mm_penalties where user_id = p_user and', 'from mm_penalties where user_id = p_user and game = p_game and'],
  ['from mm_bans where user_id = p_user and', 'from mm_bans where user_id = p_user and game = p_game and'],
  ['from bans b where b.lifted_at is null and', 'from bans b where ban_in_game(b.game, p_game) and b.lifted_at is null and'],
  -- Ahora se ven también en CS:GO: de tú, como el resto de la web.
  ['''Confirmá tu correo para jugar''', '''Confirma tu correo para jugar'''],
  ['''Tenés una sanción vigente''', '''Tienes una sanción vigente'''],
  ['''Tenés un baneo activo en los servidores''', '''Tienes un baneo activo en los servidores''']]);
select pg_temp.cambiar_firma('public.mm_user_banned(uuid)', array[
  ['p_user uuid)', 'p_user uuid, p_game text DEFAULT NULL::text)'],
  ['where p.user_id = p_user and', 'where p.user_id = p_user and ban_in_game(b.game, p_game) and']]);
select pg_temp.reemplazar('public.mm_unit_banned(text)', array[
  ['mm_user_banned(q.user_id)', 'mm_user_banned(q.user_id, mm_mode_game(q.mode))']]);
select pg_temp.reemplazar('public.mm_join(text, text)', array[
  ['mm_block_reason(r.uid)', 'mm_block_reason(r.uid, mm_mode_game(p_mode))']]);
select pg_temp.reemplazar('public.mm_replace_reason(uuid, uuid)', array[
  ['mm_block_reason(p_user)', 'mm_block_reason(p_user, (select mm_mode_game(mode) from mm_lobbies where id = p_lobby))']]);
select pg_temp.reemplazar('public.draft_banned(uuid)', array[
  ['where b.lifted_at is null and', 'where ban_in_game(b.game, ''v34'') and b.lifted_at is null and']]);
select pg_temp.reemplazar('public.mm_ban_kick(uuid)', array[
  [$a$for update;
    if l.status in ('accepting'$a$, $b$for update;
    continue when not ban_in_game(b.game, mm_mode_game(l.mode)); -- (replanteo 183) su sala es de otro juego
    if l.status in ('accepting'$b$],
  ['where q.user_id = any(v_users) and q.party_id is not null);',
   'where q.user_id = any(v_users) and q.party_id is not null and ban_in_game(b.game, mm_mode_game(q.mode)));'],
  ['where q.user_id = any(v_users) or q.party_id = any(v_parties) for update loop',
   'where (q.user_id = any(v_users) and ban_in_game(b.game, mm_mode_game(q.mode))) or q.party_id = any(v_parties) for update loop']]);

select pg_temp.cambiar_firma('public.mm_penalize(uuid, text)', array[
  ['p_reason text)', 'p_reason text, p_game text DEFAULT ''v34''::text)'],
  ['from mm_penalties where user_id = p_user;', 'from mm_penalties where user_id = p_user and game = p_game;'],
  ['insert into mm_penalties (user_id, level, until, last_offense_at) values (p_user, lvl, fin, now())',
   'insert into mm_penalties (user_id, game, level, until, last_offense_at) values (p_user, p_game, lvl, fin, now())'],
  ['on conflict (user_id)', 'on conflict (user_id, game)'],
  ['insert into mm_penalty_log (user_id, reason, until) values (p_user, p_reason, fin)',
   'insert into mm_penalty_log (user_id, game, reason, until) values (p_user, p_game, p_reason, fin)']]);
select pg_temp.reemplazar('public.mm_decline()', array[
  ['''Rechazaste una partida'')', '''Rechazaste una partida'', mm_mode_game(l.mode))']]);
select pg_temp.reemplazar('public.csstv_mm_report(text, uuid, text, text)', array[
  ['(tu equipo pidió un reemplazo)'')', '(tu equipo pidió un reemplazo)'', mm_mode_game(l.mode))']]);
select pg_temp.reemplazar('public.mm_tick()', array[
  ['''No aceptaste una partida'')', '''No aceptaste una partida'', mm_mode_game(l.mode))'],
  ['''No te conectaste a la partida'')', '''No te conectaste a la partida'', mm_mode_game(l.mode))'],
  ['''Abandonaste una partida'')', '''Abandonaste una partida'', mm_mode_game(l.mode))']]);
select pg_temp.reemplazar('public.mm_replace_sweep(uuid)', array[
  ['que tomaste como reemplazo'')', 'que tomaste como reemplazo'', (select mm_mode_game(mode) from mm_lobbies where id = p_lobby))']]);

select pg_temp.cambiar_firma('public.mm_admin_lift_penalty(uuid, text)', array[
  ['p_reason text)', 'p_reason text, p_game text DEFAULT ''v34''::text)'],
  ['from mm_penalties where user_id = p_user and', 'from mm_penalties where user_id = p_user and game = p_game and'],
  ['level = greatest(0, level - 1) where user_id = p_user;', 'level = greatest(0, level - 1) where user_id = p_user and game = p_game;'],
  ['from mm_penalty_log where user_id = p_user and', 'from mm_penalty_log where user_id = p_user and game = p_game and']]);
select pg_temp.cambiar_firma('public.mm_admin_unban(uuid)', array[
  ['p_user uuid)', 'p_user uuid, p_game text DEFAULT NULL::text)'],
  ['where user_id = p_user and', 'where user_id = p_user and ban_in_game(game, p_game) and']]);
select pg_temp.reemplazar('public.mm_admin_resolve_report(uuid, text, integer)', array[
  ['insert into mm_bans (user_id, until, reason, report_id, created_by) values (r.reported_id,',
   'insert into mm_bans (game, user_id, until, reason, report_id, created_by) values (mm_report_game(r.lobby_id, r.match_id), r.reported_id,']]);
select pg_temp.cambiar_firma('public.mm_admin_lists(text, text)', array[
  ['p_arg text DEFAULT NULL::text)', 'p_arg text DEFAULT NULL::text, p_game text DEFAULT NULL::text)'],
  ['''id'', r.id, ''lobby_id'', r.lobby_id,', '''id'', r.id, ''game'', mm_report_game(r.lobby_id, r.match_id), ''lobby_id'', r.lobby_id,'],
  ['from mm_reports r)', 'from mm_reports r where p_game is null or mm_report_game(r.lobby_id, r.match_id) = p_game)'],
  ['''user_id'', b.user_id,', '''user_id'', b.user_id, ''game'', b.game,'],
  ['from mm_bans b where b.until > now())', 'from mm_bans b where b.until > now() and ban_in_game(b.game, p_game))'],
  ['''user_id'', p.user_id,', '''user_id'', p.user_id, ''game'', p.game,'],
  ['from mm_penalty_log where user_id = p.user_id order', 'from mm_penalty_log where user_id = p.user_id and game = p.game order'],
  ['where p.until > now())', 'where p.until > now() and ban_in_game(p.game, p_game))']]);

-- Lo que frena a una cuenta en cada juego con cola (siempre v34).
create function public.mm_game_blocks(p_user uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_object_agg(j.game, jsonb_build_object(
      'ban', (select jsonb_build_object('until', b.until, 'reason', b.reason) from mm_bans b
               where b.user_id = p_user and b.game = j.game and b.until > now() order by b.until desc limit 1),
      'penalty', (select jsonb_build_object('until', p.until, 'level', p.level) from mm_penalties p
                   where p.user_id = p_user and p.game = j.game and p.until > now()),
      'block_reason', mm_block_reason(p_user, j.game)))
    from (select 'v34' as game union select g.game from mm_mode_settings s join game_modes g on g.code = s.mode where s.enabled) j $$;
revoke all on function public.mm_game_blocks(uuid) from public, anon, authenticated;

-- ban, penalty y block_reason siguen siendo los de v34 (la web ya desplegada); by_game trae los de cada juego.
select pg_temp.reemplazar('public.mm_my_live(boolean)', array[
  ['  v_ac jsonb;', E'  v_ac jsonb;\n  v_by jsonb; -- (replanteo 183)'],
  ['  select until, reason into v_ban from mm_bans where user_id = me and until > now() order by until desc limit 1;', '  v_by := mm_game_blocks(me);'],
  [E'  v_ban record;\n', ''],
  ['''penalty'', (select jsonb_build_object(''until'', until, ''level'', level) from mm_penalties where user_id = me and until > now()),',
   '''penalty'', v_by #> ''{v34,penalty}'','],
  ['''ban'', case when v_ban.until is not null then jsonb_build_object(''until'', v_ban.until, ''reason'', v_ban.reason) end,',
   '''ban'', v_by #> ''{v34,ban}'','],
  ['''block_reason'', mm_block_reason(me))', '''by_game'', v_by, ''block_reason'', v_by #> ''{v34,block_reason}'')']]);
select pg_temp.reemplazar('public.mm_my_profile()', array[
  ['''until'', until) j, created_at at from mm_penalty_log', '''until'', until, ''game'', game) j, created_at at from mm_penalty_log'],
  ['''until'', until), created_at from mm_bans', '''until'', until, ''game'', game), created_at from mm_bans'],
  ['''until'', expires_at), created_at from bans', '''until'', expires_at, ''game'', game), created_at from bans'],
  ['(select level from mm_penalties where user_id = me)', '(select level from mm_penalties where user_id = me and game = ''v34'')'],
  ['from mm_penalties where user_id = me and level > 0)',
   $b$from mm_penalties where user_id = me and game = 'v34' and level > 0),
        'levels', (select coalesce(jsonb_object_agg(game, jsonb_build_object('level', level, 'level_resets_at', last_offense_at + interval '7 days')), '{}')
                     from mm_penalties where user_id = me and level > 0) /* (replanteo 183) */$b$]]);

-- ---------- 5. Equipos ----------

-- El principal de los otros juegos. El de v34 sigue en players.primary_team_id.
create table public.player_primary_teams (
  player_id uuid not null references public.players(id) on delete cascade,
  game text not null references public.games(code),
  team_id uuid not null references public.teams(id) on delete cascade,
  primary key (player_id, game));
create index player_primary_teams_team on public.player_primary_teams (team_id);
comment on table public.player_primary_teams is 'El equipo principal de cada jugador en los juegos que no son v34 (ese va en players.primary_team_id). Lo escribe set_my_primary_team. Replanteo 183';
alter table public.player_primary_teams enable row level security;
create policy "todos ven el principal" on public.player_primary_teams for select using (true);
revoke all on public.player_primary_teams from public, anon, authenticated;
grant select on public.player_primary_teams to anon, authenticated;
grant all on public.player_primary_teams to service_role;

create function public.teams_game_rules() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.game is distinct from old.game then
    raise exception 'Un equipo no cambia de juego' using errcode = 'V3901';
  end if;
  if new.parent_team_id is not null and new.game is distinct from (select game from teams where id = new.parent_team_id) then
    raise exception 'Ese equipo es de otro juego' using errcode = 'V3901';
  end if;
  return new;
end $$;
create trigger teams_game_rules before insert or update of game, parent_team_id on public.teams for each row execute function public.teams_game_rules();

-- Los torneos son de v34 hasta la etapa 3.
create function public.tournament_registrations_game() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select game from teams where id = new.team_id) <> 'v34' then
    raise exception 'Los torneos todavía son solo de CS:S v34: ese equipo es de otro juego' using errcode = 'V3901';
  end if;
  return new;
end $$;
create trigger tournament_registrations_game before insert or update of team_id on public.tournament_registrations
  for each row execute function public.tournament_registrations_game();
revoke all on function public.teams_game_rules(), public.tournament_registrations_game() from public, anon, authenticated;

select pg_temp.cambiar_firma('public.team_name_taken(text, uuid)', array[
  ['p_except uuid)', 'p_except uuid, p_game text DEFAULT ''v34''::text)'],
  ['where t.id is distinct from p_except and', 'where t.id is distinct from p_except and t.game = p_game and']]);
select pg_temp.cambiar_firma('public.team_create(text, text)', array[
  ['p_tag text)', 'p_tag text, p_game text DEFAULT ''v34''::text)'],
  ['  if char_length(v_name) not between 2 and 40',
   $b$  -- (replanteo 183)
  if p_game is null or not exists (select 1 from games where code = p_game) then raise exception 'No existe ese juego'; end if;
  if char_length(v_name) not between 2 and 40$b$],
  ['team_name_taken(v_name, null)', 'team_name_taken(v_name, null, p_game)'],
  ['from teams where kind = ''official'' and', 'from teams where game = p_game and kind = ''official'' and'],
  ['captain_id, kind, founded_at)', 'captain_id, kind, founded_at, game)'],
  ['''official'', now()) returning', '''official'', now(), p_game) returning']]);
select pg_temp.reemplazar('public.team_rename(uuid, text, text)', array[
  ['team_name_taken(v_name, p_team)', 'team_name_taken(v_name, p_team, t.game)'],
  ['from teams where id <> p_team and', 'from teams where id <> p_team and game = t.game and']]);
select pg_temp.reemplazar('public.team_staff_rename(uuid, text, text, text)', array[
  ['team_name_taken(v_name, p_team)', 'team_name_taken(v_name, p_team, t.game)'],
  ['from teams where id <> p_team and', 'from teams where id <> p_team and game = t.game and']]);
select pg_temp.reemplazar('public.teams_lead_limit()', array[
  ['where captain_id = new.captain_id and', 'where captain_id = new.captain_id and game = new.game and']]);
select pg_temp.cambiar_firma('public.set_my_primary_team(uuid)', array[
  ['p_team uuid)', 'p_team uuid, p_game text DEFAULT ''v34''::text)'],
  ['declare pid uuid;', 'declare pid uuid; v_game text;'],
  ['  update players set primary_team_id = p_team where id = pid;',
   $b$  -- (replanteo 183) uno por juego: el del equipo o, al quitarlo, el que se pide
  v_game := coalesce((select game from teams where id = p_team), p_game, 'v34');
  if v_game = 'v34' then
    update players set primary_team_id = p_team where id = pid;
  elsif p_team is null then
    delete from player_primary_teams where player_id = pid and game = v_game;
  else
    insert into player_primary_teams (player_id, game, team_id) values (pid, v_game, p_team)
    on conflict (player_id, game) do update set team_id = excluded.team_id;
  end if;$b$]]);
select pg_temp.reemplazar('public.team_primary_order(uuid, uuid)', array[
  ['primary_team_id = p_team) then', E'primary_team_id = p_team)\n                or exists (select 1 from player_primary_teams where player_id = p_player and team_id = p_team) then']]);
select pg_temp.reemplazar('public.tg_team_members_primary_clear()', array[
  ['primary_team_id = old.team_id;', E'primary_team_id = old.team_id;\n    delete from player_primary_teams where player_id = old.player_id and team_id = old.team_id; -- (replanteo 183)']]);
select pg_temp.reemplazar('public.pcw_my_context()', array[
  ['where kind = ''official'' and', 'where game = ''v34'' and kind = ''official'' and']]);
select pg_temp.reemplazar('public.tierlist_create(text, text)', array[
  ['where t.kind <> ''pcw'' and', 'where t.game = ''v34'' and t.kind <> ''pcw'' and']]);

create or replace view public.team_overview with (security_invoker = true) as
 select id, name, tag, kind, owner_id, captain_id, parent_team_id,
    (select p.id from players p where p.user_id = t.captain_id) as captain_player_id,
    (select p.nick from players p where p.user_id = t.captain_id) as captain_nick,
    (select count(*) from team_members tm where tm.team_id = t.id and tm.left_at is null)::integer as members,
    search_norm((name || ' '::text) || coalesce(tag, ''::text)) as search,
    logo_url, founded_at,
    case when kind = 'official'::text then team_max_members() else null::integer end as max_members,
    (kind = 'official'::text and (select count(*) from team_members tm where tm.team_id = t.id and tm.left_at is null) < team_max_members()) as has_space,
    case when (select count(*) from team_members tm where tm.team_id = t.id and tm.left_at is null) >= team_max_members() then '{}'::text[]
         else looking_for end as looking_for,
    (select count(*) from tournament_registrations r join events e on e.id = r.event_id
      where r.team_id = t.id and e.status = any (array['in_progress'::text, 'finished'::text]))::integer as events_played,
    dissolved_at, name_changed_at, game
   from teams t;

create or replace view public.admin_team_list with (security_invoker = true) as
 select t.id, t.name, t.tag, t.logo_url, t.founded_at, cp.id as captain_player_id, cp.nick as captain_alias,
    (select count(*)::integer from team_members m where m.team_id = t.id and m.left_at is null) as members,
    team_players(t.id) as players,
    (select count(*)::integer from tournament_registrations r join events e on e.id = r.event_id
      where r.team_id = t.id and e.status = any (array['registration'::text, 'in_progress'::text])) as events_active,
    team_name_blocked(t.name, t.tag) as blocked,
    (select max(a.at) from team_audit a where a.team_id = t.id) as last_change_at,
    search_norm((((t.name || ' '::text) || coalesce(t.tag, ''::text)) || ' '::text) || coalesce((select string_agg(p.nick, ' '::text)
       from team_members m join players p on p.id = m.player_id where m.team_id = t.id and m.left_at is null), ''::text)) as search,
    t.kind, t.draft_event_id, team_name_reports_open(t.id) as name_reports_open, t.game
   from teams t
     left join players cp on cp.user_id = t.captain_id
  where (t.kind = 'official'::text and t.dissolved_at is null)
     or (t.kind = 'draft'::text and exists (select 1 from events de
           where de.id = t.draft_event_id and de.status <> all (array['finished'::text, 'cancelled'::text])));

-- El ELO del plantel, el del juego del equipo (player_elo lleva el juego delante, replanteo 178).
create or replace view public.team_members_view with (security_invoker = true) as
 select tm.team_id, t.name as team_name, t.tag as team_tag, t.kind as team_kind, tm.player_id, p.nick as alias,
    coalesce(p.photo_url, (select d.avatar_url from profile_details d where d.user_id = p.user_id)) as photo_url,
    (p.steam_id is not null) as has_steam, e.elo, tm.role, tm.joined_at, tm.left_at, (tm.left_at is null) as active,
    (p.user_id is not null and p.user_id = t.captain_id and tm.left_at is null) as is_captain,
    (select d.game_role from profile_details d where d.user_id = p.user_id) as game_role,
    t.logo_url as team_logo_url, t.game as team_game
   from team_members tm
     join players p on p.id = tm.player_id
     join teams t on t.id = tm.team_id
     left join player_elo e on e.steam_id = case when t.game = 'v34' then p.steam_id else (t.game || ':') || p.steam_id end
union all
 select r.team_id, t.name, t.tag, t.kind, r.player_id, p.nick,
    coalesce(p.photo_url, (select d.avatar_url from profile_details d where d.user_id = p.user_id)),
    (p.steam_id is not null), e.elo, r.role, r.joined_at, null::timestamptz, true, r.is_captain,
    (select d.game_role from profile_details d where d.user_id = p.user_id), t.logo_url, t.game
   from (select c.team_id, c.player_id, 'player'::text as role, c.answered_at as joined_at, true as is_captain
           from event_draft_captains c where c.status = 'accepted'::text and c.team_id is not null
         union all
         select k.team_id, k.player_id, case when k.sub then 'sub'::text else 'player'::text end, k.created_at, false
           from event_draft_picks k where k.team_id is not null) r
     join teams t on t.id = r.team_id and t.kind = 'draft'::text
     join players p on p.id = r.player_id
     left join player_elo e on e.steam_id = p.steam_id;

-- Las posiciones, dentro de cada juego.
create or replace view public.team_ranking with (security_invoker = true) as
 with antes as (
   select a.team_id,
      case when a.official_played > 0
           then rank() over (partition by t.game order by a.official_points desc, a.official_won desc, a.official_lost) end::integer as official_position,
      case when a.official_played + a.pcw_played > 0
           then rank() over (partition by t.game order by (a.official_points + a.pcw_points) desc, (a.official_won + a.pcw_won) desc, (a.official_lost + a.pcw_lost)) end::integer as total_position
     from team_standings_at(now() - '30 days'::interval) a join teams t on t.id = a.team_id
    where t.dissolved_at is null and team_rankable(a.team_id))
 select s.team_id, s.name, s.tag, search_norm((s.name || ' '::text) || coalesce(s.tag, ''::text)) as search,
    s.official_played, s.official_won, s.official_lost, s.official_points,
    s.official_played + s.pcw_played as total_played, s.official_won + s.pcw_won as total_won, s.official_lost + s.pcw_lost as total_lost,
    s.official_points + s.pcw_points as total_points,
    rank() over (partition by t.game order by s.official_points desc, s.official_won desc, s.official_lost)::integer as official_position,
    rank() over (partition by t.game order by (s.official_points + s.pcw_points) desc, (s.official_won + s.pcw_won) desc, (s.official_lost + s.pcw_lost))::integer as total_position,
    a.official_position as official_position_prev, a.total_position as total_position_prev,
    array(select x.r from (select case when r.gano then 'W'::text else 'L'::text end as r, r.at, r.match_id from team_results r
                            where r.team_id = s.team_id and r.tipo = 'official'::text order by r.at desc nulls last, r.match_id desc limit 5) x
           order by x.at nulls first, x.match_id) as form_official,
    array(select x.r from (select case when r.gano then 'W'::text else 'L'::text end as r, r.at, r.match_id from team_results r
                            where r.team_id = s.team_id order by r.at desc nulls last, r.match_id desc limit 5) x
           order by x.at nulls first, x.match_id) as form_total,
    t.logo_url, t.game
   from team_standings s
     join teams t on t.id = s.team_id
     left join antes a on a.team_id = s.team_id
  where t.dissolved_at is null and team_rankable(s.team_id);

-- Los equipos de un jugador, con su juego (la web muestra los del elegido). Las temporadas y el ranking son de v34.
do $$
declare d text;
begin
  d := pg_temp.cambiar(pg_get_viewdef('public.player_overview'::regclass), 'player_overview', array[
    ['jsonb_build_object(''id'', t.id, ''name'', t.name, ''tag'', t.tag)', 'jsonb_build_object(''id'', t.id, ''name'', t.name, ''tag'', t.tag, ''game'', t.game)']]);
  execute 'create or replace view public.player_overview with (security_invoker = true) as ' || d;
  d := pg_temp.cambiar(pg_get_viewdef('public.season_standings_list'::regclass), 'season_standings_list', array[
    ['(t.kind = ''official''::text)', '(t.kind = ''official''::text) AND (t.game = ''v34''::text)']]);
  execute 'create or replace view public.season_standings_list with (security_invoker = true) as ' || d;
  d := pg_temp.cambiar(pg_get_viewdef('public.player_ranking_search'::regclass), 'player_ranking_search', array[
    ['(r.teams <> ''[]''::jsonb)', '(r.teams @> ''[{"game": "v34"}]''::jsonb)']]);
  execute 'create or replace view public.player_ranking_search with (security_invoker = true) as ' || d;
end $$;

notify pgrst, 'reload schema';
commit;
