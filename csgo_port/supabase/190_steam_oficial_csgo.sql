-- Replanteo 190: la cuenta oficial de Steam para CS:GO (plan docs/bitacora/2026-12-18-steam-oficial-csgo).
-- Va después del 189.
--
--   v34 (ClientMod) y CSSO  El SteamID del juego, con !claim, como hasta ahora (players.steam_id y player_extra_steam_ids).
--   CS:GO                   La cuenta oficial de Steam: una por ficha (player_steam_accounts), vinculada desde la web con
--                           el inicio de sesión de Steam, o por un admin. En un servidor de CS:GO, !claim solo avisa.
--
-- El mismo número puede existir en los dos lados y ser de personas distintas: un SteamID de ClientMod no es una cuenta de
-- Steam. Por eso todo lo que busca de quién es un SteamID ahora lo hace en el "espacio" de su juego ('v34' o 'csgo').
--
-- Las funciones que resuelven cuentas viven en el esquema interno, que PostgREST no publica: las vistas públicas las
-- necesitan con los permisos de quien consulta, y en public cualquiera podría preguntar por RPC de quién es una cuenta.
--
-- Respaldo de lo que cambia en replanteo190_respaldo, para la inversa (reversas/190_steam_oficial_csgo.sql).

begin;

do $$ begin
  if to_regclass('public.replanteo190_respaldo') is not null then raise exception 'replanteo 190: ya se aplicó'; end if;
  if to_regprocedure('public.game_enabled(text)') is null then raise exception 'replanteo 190: falta el 189'; end if;
end $$;

create table public.replanteo190_respaldo (
  orden int generated always as identity primary key, tipo text not null default 'funcion', firma text not null unique,
  def text not null, acl aclitem[], comentario text);
alter table public.replanteo190_respaldo enable row level security;
revoke all on public.replanteo190_respaldo from public, anon, authenticated;

create or replace function pg_temp.reemplazar(fn regprocedure, cambios text[][]) returns void language plpgsql as $$
declare d text := replace(pg_get_functiondef(fn), E'\r', ''); i int; a text; b text;
begin
  insert into public.replanteo190_respaldo (firma, def, acl, comentario)
  select oid::regprocedure::text, pg_get_functiondef(oid), proacl, obj_description(oid, 'pg_proc') from pg_proc where oid = fn;
  for i in 1 .. array_length(cambios, 1) loop
    a := replace(cambios[i][1], E'\r', ''); b := replace(cambios[i][2], E'\r', '');
    if position(a in d) = 0 then raise exception 'replanteo 190: en % no se encontró: %', fn, left(a, 120); end if;
    d := replace(d, a, b);
  end loop;
  execute d;
end $$;

-- Lo mismo con una vista. Conserva security_invoker; las columnas no cambian, así que las que dependen de ella siguen.
create or replace function pg_temp.reemplazar_vista(v regclass, cambios text[][]) returns void language plpgsql as $$
declare d text := pg_get_viewdef(v); i int; opt text; a text; b text; v_name text;
begin
  select relname, case when reloptions is null then '' else ' with (' || array_to_string(reloptions, ', ') || ')' end into v_name, opt
    from pg_class where oid = v;
  insert into public.replanteo190_respaldo (tipo, firma, def)
  values ('vista', v_name, format('create or replace view public.%I%s as %s', v_name, opt, d));
  for i in 1 .. array_length(cambios, 1) loop
    a := replace(cambios[i][1], E'\r', ''); b := replace(cambios[i][2], E'\r', '');
    if position(a in d) = 0 then raise exception 'replanteo 190: en % no se encontró: %', v_name, left(a, 120); end if;
    d := replace(d, a, b);
  end loop;
  execute format('create or replace view public.%I%s as %s', v_name, opt, d);
end $$;

-- =====================================================================================================
-- 1. Las tablas
-- =====================================================================================================
create table public.player_steam_accounts (
  player_id uuid primary key references public.players(id) on delete cascade,
  steam_id  text not null unique check (public.is_steam64(steam_id)),
  source    text not null check (source in ('openid', 'admin')),
  linked_at timestamptz not null default now(),
  linked_by uuid references public.profiles(id) on delete set null
);
comment on table public.player_steam_accounts is
  'La cuenta oficial de Steam de cada ficha, para CS:GO. Una por ficha. No es el SteamID de ClientMod (players.steam_id). Replanteo 190';
alter table public.player_steam_accounts enable row level security;
revoke all on public.player_steam_accounts from public, anon, authenticated;
grant select on public.player_steam_accounts to authenticated;
grant all on public.player_steam_accounts to service_role;
create policy "cuenta de steam: el dueño y el staff" on public.player_steam_accounts for select to authenticated
  using (is_support() or exists (select 1 from players p where p.id = player_id and p.user_id = auth.uid()));

-- Quién vinculó, cambió o quitó cada cuenta.
create table public.steam_account_log (
  id           bigint generated always as identity primary key,
  player_id    uuid references public.players(id) on delete cascade,
  action       text not null check (action in ('link', 'change', 'remove')),
  source       text not null check (source in ('openid', 'admin')),
  old_steam_id text,
  new_steam_id text,
  actor_id     uuid references public.profiles(id) on delete set null,
  reason       text,
  at           timestamptz not null default now()
);
comment on table public.steam_account_log is 'Cada vinculación, cambio o baja de una cuenta de Steam (CS:GO) y quién la hizo. Replanteo 190';
create index steam_account_log_player on public.steam_account_log (player_id, at desc);
alter table public.steam_account_log enable row level security;
revoke all on public.steam_account_log from public, anon, authenticated;
grant select on public.steam_account_log to authenticated;
grant all on public.steam_account_log to service_role;
create policy "registro de cuentas de steam: admin" on public.steam_account_log for select to authenticated using (is_admin());

-- El estado de cada vinculación empezada en la web: se guarda el hash, vence a los 10 minutos y sirve una sola vez.
create table public.steam_link_states (
  state_hash text primary key check (state_hash ~ '^[0-9a-f]{64}$'),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  expires_at timestamptz not null default now() + interval '10 minutes'
);
comment on table public.steam_link_states is 'Vinculaciones con Steam empezadas en la web y todavía sin volver (10 minutos, un solo uso). Replanteo 190';
create index steam_link_states_user on public.steam_link_states (user_id);
alter table public.steam_link_states enable row level security;
revoke all on public.steam_link_states from public, anon, authenticated;
grant all on public.steam_link_states to service_role;

-- =====================================================================================================
-- 2. El esquema interno: de quién es un SteamID en cada juego
-- =====================================================================================================
create schema interno;
comment on schema interno is 'Funciones y vistas que usan las de public y que la API no publica. Replanteo 190';
grant usage on schema interno to anon, authenticated, service_role;

create function interno.espacio(p_game text) returns text language sql immutable parallel safe as $$
  select case when p_game = 'csgo' then 'csgo' else 'v34' end $$;

create function interno.espacio_servidor(p_server uuid) returns text
  language sql stable security definer set search_path = public as $$
  select interno.espacio((select game from game_servers where id = p_server)) $$;

create function interno.espacio_partida(p_match uuid) returns text
  language sql stable security definer set search_path = public as $$
  select interno.espacio((select game from matches where id = p_match)) $$;

create view interno.steams as
  select player_id, steam_id, is_primary, added_at, 'v34'::text as espacio from public.player_steam_all
  union all
  select player_id, steam_id, true, linked_at, 'csgo'::text from public.player_steam_accounts;
grant select on interno.steams to anon, authenticated, service_role;

create function interno.steam_owner_in(p_steam text, p_game text) returns uuid
  language sql stable security definer set search_path = public as $$
  select case when p_game = 'csgo' then (select player_id from player_steam_accounts where steam_id = p_steam)
              else steam_owner(p_steam) end $$;

-- El SteamID de la ficha en un juego: la cuenta de Steam en CS:GO, el principal en los demás.
create function interno.steam_de(p_player uuid, p_game text) returns text
  language sql stable security definer set search_path = public as $$
  select case when p_game = 'csgo' then (select steam_id from player_steam_accounts where player_id = p_player)
              else (select steam_id from players where id = p_player) end $$;

create function interno.steam_group_in(p_steam text, p_game text) returns text[]
  language sql stable security definer set search_path = public as $$
  select case when p_game = 'csgo' then array[p_steam] else steam_group(p_steam) end $$;

create function interno.users_of_steam_in(p_steam text[], p_game text) returns uuid[]
  language sql stable security definer set search_path = public as $$
  select users_of_players(array(select interno.steam_owner_in(s, p_game) from unnest(p_steam) s)) $$;

-- La clave de ELO de la ficha en un juego. La de CS:GO es csgo:<cuenta de Steam>.
create function interno.clave_elo(p_player uuid, p_game text) returns text
  language sql stable security definer set search_path = public as $$
  select case when coalesce(p_game, 'v34') = 'v34' then '' else p_game || ':' end || interno.steam_de(p_player, p_game) $$;

-- Cómo se nombra lo que hay que vincular en cada juego.
create function interno.vinculo(p_game text) returns text language sql immutable parallel safe as $$
  select case when p_game = 'csgo' then 'la cuenta de Steam' else 'el SteamID' end $$;

-- ---- Baneos ----
-- bans.steam_id es del espacio de bans.game. Sin juego (todos): el SteamID de una ficha es el de v34; sin ficha, vale en los dos.
create function interno.ban_espacio(p_ban_player uuid, p_ban_game text, p_game text) returns boolean
  language sql immutable parallel safe as $$
  select case when p_game = 'csgo' then coalesce(p_ban_game = 'csgo', p_ban_player is null)
              else p_ban_game is distinct from 'csgo' end $$;

-- ¿El baneo es de esa ficha?
create function interno.ban_es_de(p_ban_player uuid, p_ban_steam text, p_ban_game text, p_player uuid) returns boolean
  language sql stable security definer set search_path = public as $$
  select coalesce(case when p_ban_player is not null then p_ban_player = p_player
    else (p_ban_game is distinct from 'csgo' and steam_owner(p_ban_steam) = p_player)
      or (coalesce(p_ban_game, 'csgo') = 'csgo' and interno.steam_owner_in(p_ban_steam, 'csgo') = p_player) end, false) $$;

-- Un baneo puesto al número de la cuenta de Steam que hoy es de esta ficha: sin ficha, o de CS:GO a la ficha que la tenía
-- antes. Como en v34, el baneo sigue al número: el servidor lo frena, así que la cola también.
create function interno.ban_de_su_cuenta(p_ban_player uuid, p_ban_steam text, p_ban_game text, p_player uuid) returns boolean
  language sql stable security definer set search_path = public as $$
  select coalesce(interno.ban_espacio(p_ban_player, p_ban_game, 'csgo')
                  and interno.steam_owner_in(p_ban_steam, 'csgo') = p_player, false) $$;

-- La ficha de un baneo, en el espacio de su juego. Sin juego: primero la del SteamID de ClientMod, como siempre.
create function interno.ban_ficha(p_ban_player uuid, p_ban_steam text, p_ban_game text) returns uuid
  language sql stable security definer set search_path = public as $$
  select coalesce(p_ban_player, case when p_ban_game is distinct from 'csgo' then steam_owner(p_ban_steam) end,
                  case when coalesce(p_ban_game, 'csgo') = 'csgo' then interno.steam_owner_in(p_ban_steam, 'csgo') end) $$;

-- El número de un baneo tal como lo puede ver quien consulta: si es la cuenta de Steam de una ficha, solo el staff.
create function interno.ban_steam_visible(p_ficha uuid, p_steam text) returns text
  language sql stable security definer set search_path = public as $$
  select case when p_ficha is null or is_support() then p_steam end $$;

-- Los SteamID que tiene que frenar un servidor de p_game por ese baneo.
create function interno.ban_steams_in(p_ban_player uuid, p_ban_steam text, p_ban_game text, p_game text) returns text[]
  language sql stable security definer set search_path = public as $$
  select array_agg(distinct s) from (
    select p_ban_steam as s where interno.ban_espacio(p_ban_player, p_ban_game, p_game)
    union all
    select x.steam_id from interno.steams x
     where x.espacio = interno.espacio(p_game)
       and x.player_id in (p_ban_player,
                           case when p_ban_player is null and p_ban_game is distinct from 'csgo' then steam_owner(p_ban_steam) end,
                           case when p_ban_player is null and coalesce(p_ban_game, 'csgo') = 'csgo' then interno.steam_owner_in(p_ban_steam, 'csgo') end)
  ) t where s is not null $$;

create function interno.conn_block_staff_in(p_steam text, p_game text) returns table (user_id uuid, name text)
  language sql stable security definer set search_path = public as $$
  select pr.id, coalesce(pr.tag, pl.nick) from players pl join profiles pr on pr.id = pl.user_id
   where pl.id = interno.steam_owner_in(csstv_steam64(p_steam), p_game) and pr.role in ('support', 'moderator', 'admin') $$;

-- =====================================================================================================
-- 3. Vincular, cambiar y quitar la cuenta
-- =====================================================================================================
-- Las partidas de CS:GO que jugó esa cuenta pasan a la ficha p_player. Con p_player null, quedan sin dueño (eran de p_old).
create function interno.historia_csgo(p_steam text, p_player uuid, p_old uuid default null) returns void
  language plpgsql security definer set search_path = public as $$
begin
  update match_player_stats s set player_id = p_player from matches m
   where m.id = s.match_id and m.game = 'csgo' and s.steam_id = p_steam and s.player_id is distinct from p_player;
  if p_player is not null then
    update matches m
       set lineup1      = case when s.team = 1 and not (p_player = any(m.lineup1)) then array_append(m.lineup1, p_player) else m.lineup1 end,
           lineup2      = case when s.team = 2 and not (p_player = any(m.lineup2)) then array_append(m.lineup2, p_player) else m.lineup2 end,
           side1_guests = case when s.team = 1 then array_remove(m.side1_guests, s.nick) else m.side1_guests end,
           side2_guests = case when s.team = 2 then array_remove(m.side2_guests, s.nick) else m.side2_guests end
      from match_player_stats s
     where s.steam_id = p_steam and s.match_id = m.id and m.kind = 'mix' and m.game = 'csgo';
  else
    update matches m
       set lineup1      = case when s.team = 1 then array_remove(m.lineup1, p_old) else m.lineup1 end,
           lineup2      = case when s.team = 2 then array_remove(m.lineup2, p_old) else m.lineup2 end,
           side1_guests = case when s.team = 1 and not (s.nick = any(m.side1_guests)) then array_append(m.side1_guests, s.nick) else m.side1_guests end,
           side2_guests = case when s.team = 2 and not (s.nick = any(m.side2_guests)) then array_append(m.side2_guests, s.nick) else m.side2_guests end
      from match_player_stats s
     where s.steam_id = p_steam and s.match_id = m.id and m.kind = 'mix' and m.game = 'csgo';
  end if;
end $$;

-- Vincula la primera cuenta de una ficha. Si ya tiene otra, la cambia un admin.
create function interno.vincular_cuenta(p_player uuid, p_steam text, p_source text, p_by uuid, p_reason text default null) returns void
  language plpgsql security definer set search_path = public as $$
declare v_now text; v_user uuid;
begin
  if not is_steam64(p_steam) then raise exception 'Esa cuenta de Steam no es válida'; end if;
  perform pg_advisory_xact_lock(hashtext('steam_account:' || p_steam));
  select user_id into v_user from players where id = p_player for update;
  if not found then raise exception 'No existe esa ficha' using errcode = 'P0002'; end if;
  select steam_id into v_now from player_steam_accounts where player_id = p_player;
  if v_now = p_steam then return; end if;
  if v_now is not null then
    raise exception 'Ya tienes otra cuenta de Steam vinculada: para cambiarla, pídeselo a un admin';
  end if;
  if exists (select 1 from player_steam_accounts where steam_id = p_steam) then
    raise exception 'Esa cuenta de Steam ya está vinculada a otro jugador' using errcode = 'V9002';
  end if;
  insert into player_steam_accounts (player_id, steam_id, source, linked_by) values (p_player, p_steam, p_source, p_by);
  insert into steam_account_log (player_id, action, source, new_steam_id, actor_id, reason)
  values (p_player, 'link', p_source, p_steam, p_by, nullif(btrim(p_reason), ''));
  perform interno.historia_csgo(p_steam, p_player);
  if v_user is not null then perform mm_after_claim(v_user); end if;
end $$;

-- ---- Las que usa la API con la clave de servicio (la respuesta de Steam se verifica en la API, no acá) ----
create function public.steam_link_begin(p_user uuid, p_state_hash text) returns void
  language plpgsql security definer set search_path = public as $$
begin
  delete from steam_link_states where expires_at < now();
  -- Hasta 5 a la vez por cuenta: se van las más viejas.
  delete from steam_link_states where state_hash in (
    select state_hash from steam_link_states where user_id = p_user order by expires_at desc offset 4);
  insert into steam_link_states (state_hash, user_id) values (p_state_hash, p_user);
end $$;

-- Gasta el estado. Falso si no existe, venció, ya se usó o lo empezó otra cuenta.
create function public.steam_link_take(p_user uuid, p_state_hash text) returns boolean
  language plpgsql security definer set search_path = public as $$
begin
  delete from steam_link_states where state_hash = p_state_hash and user_id = p_user and expires_at > now();
  return found;
end $$;

create function public.steam_link_save(p_user uuid, p_steam text) returns void
  language plpgsql security definer set search_path = public as $$
begin
  perform interno.vincular_cuenta(mm_ensure_player(p_user), p_steam, 'openid', p_user);
end $$;

revoke all on function public.steam_link_begin(uuid, text), public.steam_link_take(uuid, text), public.steam_link_save(uuid, text)
  from public, anon, authenticated;
grant execute on function public.steam_link_begin(uuid, text), public.steam_link_take(uuid, text), public.steam_link_save(uuid, text)
  to service_role;

-- ---- Admin ----
-- Pone o cambia la cuenta. Al cambiarla, la persona es la misma: sus partidas de CS:GO y su ELO pasan a la cuenta nueva.
create function public.admin_set_steam_account(p_player uuid, p_steam text, p_reason text) returns void
  language plpgsql security definer set search_path = public as $$
declare v_new text := csstv_steam64(p_steam); v_old text; v_user uuid; v_extra match_player_extra[]; v_mix boolean;
begin
  if not is_admin() then raise exception 'Solo un admin cambia la cuenta de Steam de una ficha' using errcode = '42501'; end if;
  if v_new is null then raise exception 'Esa cuenta de Steam no es válida: usa el SteamID64 o el link del perfil'; end if;
  if char_length(btrim(coalesce(p_reason, ''))) not between 3 and 200 then raise exception 'Escribe el motivo (de 3 a 200 caracteres)'; end if;
  perform pg_advisory_xact_lock(hashtext('steam_account:' || v_new));
  select user_id into v_user from players where id = p_player for update;
  if not found then raise exception 'No existe esa ficha' using errcode = 'P0002'; end if;
  select steam_id into v_old from player_steam_accounts where player_id = p_player;
  if exists (select 1 from player_steam_accounts where steam_id = v_new and player_id <> p_player) then
    raise exception 'Esa cuenta de Steam ya es de %: quítasela primero a esa ficha',
      (select p.nick from players p join player_steam_accounts s on s.player_id = p.id where s.steam_id = v_new) using errcode = 'V9002';
  end if;
  if v_old is null then
    perform interno.vincular_cuenta(p_player, v_new, 'admin', auth.uid(), p_reason);
    return;
  end if;
  if v_old = v_new then raise exception 'Esa ya es la cuenta de Steam de la ficha'; end if;
  if exists (select 1 from match_player_stats a join match_player_stats b on b.match_id = a.match_id and b.steam_id = v_new
               join matches m on m.id = a.match_id where m.game = 'csgo' and a.steam_id = v_old) then
    raise exception 'Las dos cuentas jugaron una misma partida de CS:GO: no pueden ser la misma persona';
  end if;

  update player_steam_accounts set steam_id = v_new, source = 'admin', linked_at = now(), linked_by = auth.uid() where player_id = p_player;
  insert into steam_account_log (player_id, action, source, old_steam_id, new_steam_id, actor_id, reason)
  values (p_player, 'change', 'admin', v_old, v_new, auth.uid(), btrim(p_reason));

  lock table player_elo in exclusive mode;   -- como steam_make_primary: frena los envíos mientras cambia la clave
  v_mix := exists (select 1 from player_elo where steam_id = 'csgo:' || v_new)
        or exists (select 1 from elo_adjustments where steam_id = 'csgo:' || v_new);
  -- match_player_extra apunta a match_player_stats por el SteamID: se saca, se cambia y se vuelve a poner.
  v_extra := array(select e from match_player_extra e join matches m on m.id = e.match_id where m.game = 'csgo' and e.steam_id = v_old);
  delete from match_player_extra e using matches m where m.id = e.match_id and m.game = 'csgo' and e.steam_id = v_old;
  update match_player_stats s set steam_id = v_new from matches m where m.id = s.match_id and m.game = 'csgo' and s.steam_id = v_old;
  insert into match_player_extra
  select (jsonb_populate_record(x, jsonb_build_object('steam_id', v_new))).* from unnest(v_extra) x;
  update match_clips c set player_steamid = v_new from matches m where m.id = c.match_id and m.game = 'csgo' and c.player_steamid = v_old;
  update elo_adjustments set steam_id = 'csgo:' || v_new where steam_id = 'csgo:' || v_old;
  perform interno.historia_csgo(v_new, p_player);
  if v_mix then
    perform elo_recompute_player('csgo:' || v_new, array[v_old]);   -- las dos tenían ELO: se junta
  else
    update player_elo set steam_id = 'csgo:' || v_new, updated_at = now() where steam_id = 'csgo:' || v_old;
  end if;
  if v_user is not null then perform mm_after_claim(v_user); end if;
end $$;

-- Quita la cuenta: era de otra persona. Sus partidas de CS:GO y su ELO quedan con la cuenta, sin ficha, hasta que se vincule.
create function public.admin_remove_steam_account(p_player uuid, p_reason text) returns void
  language plpgsql security definer set search_path = public as $$
declare v_old text; v_user uuid; v_lobby uuid;
begin
  if not is_admin() then raise exception 'Solo un admin quita la cuenta de Steam de una ficha' using errcode = '42501'; end if;
  if char_length(btrim(coalesce(p_reason, ''))) not between 3 and 200 then raise exception 'Escribe el motivo (de 3 a 200 caracteres)'; end if;
  select user_id into v_user from players where id = p_player for update;
  select steam_id into v_old from player_steam_accounts where player_id = p_player;
  if v_old is null then raise exception 'Esa ficha no tiene una cuenta de Steam vinculada' using errcode = 'P0002'; end if;
  if v_user is not null then
    v_lobby := mm_active_lobby(v_user);
    if v_lobby is not null and (select mm_mode_game(mode) from mm_lobbies where id = v_lobby) = 'csgo' then
      raise exception 'Está en una sala de CS:GO: espera a que termine';
    end if;
    if exists (select 1 from mm_queue where user_id = v_user and mm_mode_game(mode) = 'csgo') then
      perform mm_queue_remove(v_user, 'cancelled');
      perform mm_emit('party.changed', null, array[v_user]); -- su pantalla deja de mostrar "Buscando", como en mm_ban_kick
    end if;
  end if;
  delete from player_steam_accounts where player_id = p_player;
  insert into steam_account_log (player_id, action, source, old_steam_id, actor_id, reason)
  values (p_player, 'remove', 'admin', v_old, auth.uid(), btrim(p_reason));
  perform interno.historia_csgo(v_old, null, p_player);
end $$;

revoke all on function public.admin_set_steam_account(uuid, text, text), public.admin_remove_steam_account(uuid, text) from public, anon;
grant execute on function public.admin_set_steam_account(uuid, text, text), public.admin_remove_steam_account(uuid, text)
  to authenticated, service_role;

-- ---- El !claim en un servidor de CS:GO ----
-- No vincula (Daniel, 2026-12-18): Steam ya dice quién es cada uno y la cuenta se vincula en la web. Responde si ya está
-- vinculada, para quien lo escribe por costumbre de v34. No mira el código, así que un plugin viejo tampoco vincula.
select pg_temp.reemplazar('public.claim_with_code(text, text, text, text)', array[[
  $a$  if (select count(*) from claim_log l where l.steam_id = s64 and not l.ok$a$,
  $b$  if server_game(t.sid) = 'csgo' then -- (replanteo 190) solo avisa
    select coalesce(pr.tag, p.nick) into v_alias from player_steam_accounts a join players p on p.id = a.player_id
      left join profiles pr on pr.id = p.user_id where a.steam_id = s64;
    return jsonb_build_object('ok', found, 'pending', false, 'alias', v_alias, 'message', case
      when found then 'Tu cuenta de Steam ya está vinculada: no tienes que hacer nada'
      else 'Vincula tu cuenta de Steam en cmleague.lat: Mi perfil > Vinculación, con CS:GO elegido arriba' end);
  end if;

  if (select count(*) from claim_log l where l.steam_id = s64 and not l.ok$b$]]);

-- Los clips de la cuenta cambian de prioridad según de quién son, igual que con un SteamID adicional.
create trigger clip_rank_steam_account after insert or delete or update on public.player_steam_accounts
  for each row execute function public.tg_clip_rank_extra_steam();

-- =====================================================================================================
-- 4. Matchmaking: para CS:GO hace falta la cuenta, y la pide al entrar a la cola
-- =====================================================================================================
create function interno.exigir_cuenta(p_users uuid[], p_me uuid) returns void
  language plpgsql stable security definer set search_path = public as $$
declare v_yo boolean; v_otros text[];
begin
  select bool_or(u = p_me),
         array_agg(coalesce((select tag from profiles where id = u), p.nick, 'alguien') order by u) filter (where u <> p_me)
    into v_yo, v_otros
    from unnest(p_users) u left join players p on p.user_id = u
   where not exists (select 1 from player_steam_accounts a where a.player_id = p.id);
  if v_yo is null then return; end if;
  raise exception '%', case
      when v_yo then 'Para jugar CS:GO vincula tu cuenta de Steam'
      when cardinality(v_otros) = 1 then 'A ' || v_otros[1] || ' le falta vincular su cuenta de Steam'
      else 'A ' || array_to_string(v_otros, ', ') || ' les falta vincular su cuenta de Steam' end
    using errcode = 'V9001', detail = jsonb_build_object('me', v_yo, 'others', coalesce(to_jsonb(v_otros), '[]'::jsonb))::text;
end $$;

-- Las internas que escriben y las que dicen quién es del staff no se llaman desde afuera. Las demás son de
-- solo lectura y las usan las vistas con los permisos de quien consulta.
revoke all on function interno.historia_csgo(text, uuid, uuid), interno.vincular_cuenta(uuid, text, text, uuid, text),
  interno.conn_block_staff_in(text, text), interno.exigir_cuenta(uuid[], uuid)
  from public, anon, authenticated;

select pg_temp.reemplazar('public.mm_join(text, text)', array[[
  $a$    raise exception '% está deshabilitado por ahora', (select name from games where code = mm_mode_game(p_mode));
  end if;$a$,
  $b$    raise exception '% está deshabilitado por ahora', (select name from games where code = mm_mode_game(p_mode));
  end if;
  if mm_mode_game(p_mode) = 'csgo' then -- (replanteo 190)
    perform interno.exigir_cuenta(array(select me union select user_id from mm_party_members where party_id = v_party), me);
  end if;$b$]]);

select pg_temp.reemplazar('public.mm_replace_take(text)', array[[
  $a$  razon := mm_replace_reason(me, x.lobby_id);$a$,
  $b$  if (select mm_mode_game(mode) from mm_lobbies where id = x.lobby_id) = 'csgo' then perform interno.exigir_cuenta(array[me], me); end if; -- (replanteo 190)
  razon := mm_replace_reason(me, x.lobby_id);$b$]]);

select pg_temp.reemplazar('public.mm_replace_reason(uuid, uuid)', array[[
  $a$  if p.id is null or p.steam_id is null then return$a$,
  $b$  if (select mm_mode_game(mode) from mm_lobbies where id = p_lobby) = 'csgo' then -- (replanteo 190)
    if interno.steam_de(p.id, 'csgo') is null then return 'Para entrar como reemplazo en CS:GO tienes que vincular tu cuenta de Steam (Mi perfil › Vinculación)'; end if;
  elsif p.id is null or p.steam_id is null then return$b$]]);

select pg_temp.reemplazar('public.mm_player_card(uuid, uuid, mm_lobby_players, text)', array[[
  $a$'linked', p.steam_id is not null$a$, $b$'linked', interno.steam_de(p.id, g.game) is not null /* (replanteo 190) */$b$]]);

select pg_temp.reemplazar('public.csstv_mm_poll(text, text, text)', array[
  [$a$join player_steam_all x on x.player_id = lp.player_id$a$,
   $b$join interno.steams x on x.espacio = interno.espacio(mm_mode_game(l.mode)) and x.player_id = lp.player_id$b$],
  [$a$where lp.lobby_id = l.id and p.steam_id is null)$a$, $b$where lp.lobby_id = l.id and interno.steam_de(p.id, mm_mode_game(l.mode)) is null)$b$],
  [$a$csstv_steam2(p.steam_id) || '|'$a$, $b$csstv_steam2(interno.steam_de(p.id, mm_mode_game(l.mode))) || '|'$b$],
  [$a$and not lp.abandoned and p.steam_id is not null and$a$,
   $b$and not lp.abandoned and interno.steam_de(p.id, mm_mode_game(l.mode)) is not null and$b$]]);

select pg_temp.reemplazar('public.csstv_mm_report(text, uuid, text, text)', array[[
  $a$from player_steam_all x where x.player_id = p.id$a$,
  $b$from interno.steams x where x.espacio = interno.espacio(mm_mode_game(l.mode)) and x.player_id = p.id$b$]]);

-- =====================================================================================================
-- 5. Partidas, planteles, clips y consultas del plugin
-- =====================================================================================================
select pg_temp.reemplazar('public.csstv_ingest_base(uuid, jsonb)', array[[
  $a$v_pid := steam_owner(v_s64)$a$, $b$v_pid := interno.steam_owner_in(v_s64, server_game(p_server))$b$]]);

select pg_temp.reemplazar('public.booking_poll_text(uuid)', array[[
  $a$join player_steam_all x on x.player_id = r)$a$,
  $b$join interno.steams x on x.espacio = interno.espacio_partida(m.id) and x.player_id = r)$b$]]);
select pg_temp.reemplazar('public.csstv_match_lookup(text, text)', array[[
  $a$join player_steam_all x on x.player_id = r$a$,
  $b$join interno.steams x on x.espacio = interno.espacio(m.game) and x.player_id = r$b$]]);

select pg_temp.reemplazar('public.csstv_web_nick(text, text)', array[
  [$a$declare s64 text;$a$, $b$declare v_game text; s64 text;$b$],
  [$a$  perform csstv_auth(p_token);$a$, $b$  v_game := server_game(csstv_auth(p_token)); -- (replanteo 190)$b$],
  [$a$steam_owner(s64)$a$, $b$interno.steam_owner_in(s64, v_game)$b$]]);

select pg_temp.reemplazar('public.loadout_user(text, text)', array[[
  $a$steam_owner(s64)$a$, $b$interno.steam_owner_in(s64, 'csgo')$b$]]);

select pg_temp.reemplazar('public.csstv_whois(text, text, text, text)', array[
  [$a$  s64 text; q text;$a$, $b$  v_game text; v_esp text; s64 text; q text;$b$],
  [$a$  perform csstv_auth(p_token);$a$, $b$  v_game := server_game(csstv_auth(p_token)); -- (replanteo 190) cada juego con sus SteamID
  v_esp := interno.espacio(v_game);$b$],
  [$a$where s.nick ilike pat and is_steam64(s.steam_id)$a$,
   $b$where s.nick ilike pat and is_steam64(s.steam_id) and interno.espacio(m.game) = v_esp$b$],
  [$a$      select pl.steam_id, null$a$, $b$      select interno.steam_de(pl.id, v_game), null$b$],
  [$a$where pl.steam_id is not null and (pl.nick ilike pat$a$,
   $b$where interno.steam_de(pl.id, v_game) is not null and (pl.nick ilike pat$b$],
  [$a$coalesce(pl.steam_id, c.steam_id)$a$, $b$coalesce(interno.steam_de(pl.id, v_game), c.steam_id)$b$],
  [$a$left join player_steam_all a on a.steam_id = c.steam_id$a$,
   $b$left join interno.steams a on a.steam_id = c.steam_id and a.espacio = v_esp$b$],
  [$a$steam_group(g.steam_id)$a$, $b$interno.steam_group_in(g.steam_id, v_game)$b$],
  [$a$steam_group(s64)$a$, $b$interno.steam_group_in(s64, v_game)$b$],
  [$a$steam_owner(k.steam_id)$a$, $b$interno.steam_owner_in(k.steam_id, v_game)$b$],
  [$a$steam_owner(s64)$a$, $b$interno.steam_owner_in(s64, v_game)$b$],
  [$a$s.steam_id = any(k.steams)$a$, $b$s.steam_id = any(k.steams) and interno.espacio_partida(s.match_id) = v_esp$b$],
  [$a$s.steam_id = any(v_steams)$a$, $b$s.steam_id = any(v_steams) and interno.espacio_partida(s.match_id) = v_esp$b$]]);

-- El historial de un SteamID de ClientMod no toca las partidas de CS:GO, aunque el número coincida.
select pg_temp.reemplazar('public.steam_history_to(text, uuid)', array[
  [$a$set player_id = p_player where steam_id = p_steam;$a$,
   $b$set player_id = p_player where steam_id = p_steam and interno.espacio_partida(match_id) = 'v34'; -- (replanteo 190)$b$],
  [$a$and m.kind = 'mix';$a$, $b$and m.kind = 'mix' and m.game <> 'csgo';$b$]]);
select pg_temp.reemplazar('public.steam_history_release(text, uuid)', array[
  [$a$set player_id = null where steam_id = p_steam;$a$,
   $b$set player_id = null where steam_id = p_steam and interno.espacio_partida(match_id) = 'v34'; -- (replanteo 190)$b$],
  [$a$and m.kind = 'mix';$a$, $b$and m.kind = 'mix' and m.game <> 'csgo';$b$]]);

select pg_temp.reemplazar('public.clip_rank_refresh(uuid[])', array[[
  $a$steam_owner(c.player_steamid)$a$, $b$interno.steam_owner_in(c.player_steamid, m_1.game)$b$]]);
select pg_temp.reemplazar('public.clip_rank_player_steams(uuid)', array[[
  $a$union select steam_id from player_extra_steam_ids where player_id = p_player$a$,
  $b$union select steam_id from player_extra_steam_ids where player_id = p_player
               union select steam_id from player_steam_accounts where player_id = p_player$b$]]);

-- Los avisos, a quien corresponde en el juego de la partida.
select pg_temp.reemplazar('public.clips_notify_detected(uuid)', array[[
  $a$users_of_steam(array[r.player_steamid])$a$,
  $b$interno.users_of_steam_in(array[r.player_steamid], (select game from matches where id = p_match))$b$]]);
select pg_temp.reemplazar('public.tg_notify_match_clips()', array[[
  $a$users_of_steam(array[new.player_steamid])$a$,
  $b$interno.users_of_steam_in(array[new.player_steamid], (select game from matches where id = new.match_id))$b$]]);
select pg_temp.reemplazar('public.mix_users(uuid)', array[[
  $a$users_of_steam(array(select steam_id from match_player_stats where match_id = p_match))$a$,
  $b$interno.users_of_steam_in(array(select steam_id from match_player_stats where match_id = p_match),
                                    (select game from matches where id = p_match))$b$]]);
select pg_temp.reemplazar('public.tg_notify_elo_adjustments()', array[[
  $a$users_of_steam(array[regexp_replace(a.steam_id, '^(csgo|csso):', '')])$a$,
  $b$interno.users_of_steam_in(array[regexp_replace(a.steam_id, '^(csgo|csso):', '')], substring(a.steam_id from '^(csgo|csso):'))$b$]]);

-- =====================================================================================================
-- 6. ELO: la clave de CS:GO es csgo:<cuenta de Steam>
-- =====================================================================================================
select pg_temp.reemplazar('public.elo_key_game(text, text)', array[[
  $a$|| coalesce((select p.steam_id$a$,
  $b$|| coalesce(case when p_game = 'csgo' then p_steam end /* (replanteo 190) una cuenta por ficha */, (select p.steam_id$b$]]);
select pg_temp.reemplazar('public.elo_key(text)', array[[
  $a$|| coalesce((select p.steam_id$a$,
  $b$|| coalesce(case when current_setting('cml.elo_game', true) = 'csgo' then p_steam end /* (replanteo 190) */, (select p.steam_id$b$]]);

-- El recálculo de una ficha de v34 no toca la clave de CS:GO con el mismo número, y al revés.
select pg_temp.reemplazar('public.elo_recompute_player(text, text[])', array[[
  $a$for g in select code from games order by sort loop$a$,
  $b$for g in select code from games where (code = 'csgo') = (p_key ~ '^csgo:') order by sort loop -- (replanteo 190)$b$]]);
select pg_temp.reemplazar('public.elo_recompute_player_base(text, text[])', array[[
  $a$where a.player_id = (select id from players where steam_id = v_raw);$a$,
  $b$where v_g <> 'csgo' and a.player_id = (select id from players where steam_id = v_raw); -- (replanteo 190) en CS:GO, solo esa cuenta$b$]]);

select pg_temp.reemplazar('public.mm_elo_abandoned(uuid, text)', array[[
  $a$elo_key(p.steam_id) = p_key$a$, $b$elo_key(interno.steam_de(p.id, g.game)) = p_key$b$]]);
select pg_temp.reemplazar('public.mm_elo_delta(uuid, text, integer, double precision, double precision, integer)', array[[
  $a$elo_key(p.steam_id)$a$, $b$elo_key(interno.steam_de(p.id, g.game))$b$]]);
select pg_temp.reemplazar('public.mm_elo_stake_base(uuid, uuid)', array[[
  $a$elo_key(pl.steam_id)$a$, $b$elo_key(interno.steam_de(pl.id, (select mm_mode_game(mode) from mm_lobbies where id = p_lobby)))$b$]]);
select pg_temp.reemplazar('public.mm_player_elo_game(uuid, text)', array[[
  $a$elo_key_game(p.steam_id, p_game)$a$, $b$interno.clave_elo(p.id, p_game)$b$]]);
select pg_temp.reemplazar('public.player_level_game(uuid, text)', array[[
  $a$elo_key_game(p.steam_id, p_game)$a$, $b$interno.clave_elo(p.id, p_game)$b$]]);
select pg_temp.reemplazar('public.player_game_elos(uuid)', array[[
  $a$elo_key_game(p.steam_id, g.code)$a$, $b$interno.clave_elo(p.id, g.code)$b$]]);
select pg_temp.reemplazar('public.game_ranking(text, integer, integer)', array[[
  $a$elo_key_game(p.steam_id, p_game)$a$, $b$interno.clave_elo(p.id, p_game)$b$]]);
select pg_temp.reemplazar('public.event_seed_ranking(uuid)', array[[
  $a$elo_key_game(p.steam_id, e.game)$a$, $b$interno.clave_elo(p.id, e.game)$b$]]);
select pg_temp.reemplazar('public.pcw_my_context(text)', array[
  [$a$elo_key_game(me.steam_id, p_game)$a$, $b$interno.clave_elo(me.id, p_game)$b$],
  [$a$elo_key_game(p.steam_id, p_game)$a$, $b$interno.clave_elo(p.id, p_game)$b$]]);
select pg_temp.reemplazar('public.elo_adjust_players(uuid[], integer, integer, text, text)', array[
  [$a$and pl.steam_id is not null) <> v_n then$a$, $b$and interno.steam_de(pl.id, p_game) is not null) <> v_n then$b$],
  [$a$no tiene SteamID (sin SteamID no tiene ELO)';$a$,
   $b$no vinculó % (sin eso no tiene ELO)', interno.vinculo(p_game);$b$],
  [$a$elo_key_game(pl.steam_id, p_game)$a$, $b$interno.clave_elo(pl.id, p_game)$b$]]);
select pg_temp.reemplazar('public.tg_notify_player_elo()', array[[
  $a$users_of_steam(array[regexp_replace(new.steam_id, '^(csgo|csso):', '')])$a$,
  $b$interno.users_of_steam_in(array[regexp_replace(new.steam_id, '^(csgo|csso):', '')], substring(new.steam_id from '^(csgo|csso):'))$b$]]);
select pg_temp.reemplazar('public.points_mixes_of(uuid)', array[[
  $a$or s.steam_id in (select steam_id from steams))$a$, $b$or (m.game <> 'csgo' and s.steam_id in (select steam_id from steams)))$b$]]);

select pg_temp.reemplazar(f, array[[
  $a$join player_steam_all x on x.steam_id = ps.steam_id$a$,
  $b$join interno.steams x on x.steam_id = ps.steam_id and x.espacio = interno.espacio(p_game)$b$]])
  from unnest(array['public.season_mix_rows(timestamptz, timestamptz, text)',
                    'public.season_player_stats(timestamptz, timestamptz, text)']::regprocedure[]) f;
select pg_temp.reemplazar('public.season_rank(timestamptz, timestamptz, integer, text)', array[
  [$a$join player_steam_all x on x.steam_id = ps.steam_id$a$,
   $b$join interno.steams x on x.steam_id = ps.steam_id and x.espacio = interno.espacio(p_game)$b$],
  [$a$join player_steam_all x on x.steam_id = regexp_replace($a$,
   $b$join interno.steams x on x.espacio = interno.espacio(p_game) and x.steam_id = regexp_replace($b$],
  [$a$else p_game || ':' || p.steam_id end$a$, $b$else interno.clave_elo(p.id, p_game) end$b$]]);
select pg_temp.reemplazar('public.draft_scores(uuid)', array[[
  $a$join player_steam_all x on x.steam_id = mps.steam_id$a$,
  $b$join interno.steams x on x.espacio = interno.espacio(event_game(p_event)) and x.steam_id = mps.steam_id$b$]]);

-- =====================================================================================================
-- 7. Equipos y torneos: cada juego pide lo suyo
-- =====================================================================================================
select pg_temp.reemplazar(f, array[
  [$a$if pl.steam_id is null then$a$, $b$if interno.steam_de(pl.id, t.game) is null then$b$],
  [$a$raise exception '% no tiene el SteamID vinculado: hace falta para entrar a un equipo', pl.nick;$a$,
   $b$raise exception '% no vinculó %: hace falta para entrar a un equipo', pl.nick, interno.vinculo(t.game); -- (replanteo 190)$b$]])
  from unnest(array['public.team_can_join(uuid, uuid)', 'public.team_members_rules()']::regprocedure[]) f;
select pg_temp.reemplazar('public.team_create(text, text, text)', array[
  [$a$where user_id = auth.uid() and steam_id is not null;$a$, $b$where user_id = auth.uid() and interno.steam_de(id, p_game) is not null;$b$],
  [$a$raise exception 'Para crear un equipo tenés que tener tu SteamID vinculado';$a$,
   $b$raise exception 'Para crear un equipo tienes que vincular % (Mi perfil › Vinculación)', interno.vinculo(p_game);$b$]]);
select pg_temp.reemplazar('public.team_request_join(uuid, text)', array[
  [$a$if pl.steam_id is null then raise exception 'Para entrar a un equipo tenés que tener tu SteamID vinculado'; end if;$a$,
   $b$if interno.steam_de(pl.id, (select game from teams where id = p_team)) is null then -- (replanteo 190)
    raise exception 'Para entrar a un equipo tienes que vincular % (Mi perfil › Vinculación)', interno.vinculo((select game from teams where id = p_team));
  end if;$b$]]);
select pg_temp.reemplazar('public.event_register(uuid, uuid, uuid[], uuid[], integer)', array[
  [$a$where p.id = any(todos) and p.steam_id is null;$a$, $b$where p.id = any(todos) and interno.steam_de(p.id, e.game) is null; -- (replanteo 190)$b$],
  [$a$'% no tiene el SteamID vinculado', sin[1] using$a$, $b$'% no vinculó %', sin[1], interno.vinculo(e.game) using$b$],
  [$a$'No tienen el SteamID vinculado: %', array_to_string(sin, ', ') using$a$,
   $b$'Les falta vincular %: %', interno.vinculo(e.game), array_to_string(sin, ', ') using$b$]]);

-- =====================================================================================================
-- 8. Baneos: alcanzan la cuenta de Steam de la ficha, y un número no frena a otra persona del otro juego
-- =====================================================================================================
select pg_temp.reemplazar('public.ban_active_for(text, text)', array[[
  $a$(b.steam_id = p_steam or ban_owner(b.player_id, b.steam_id) = steam_owner(p_steam))$a$,
  $b$((b.steam_id = p_steam and interno.ban_espacio(b.player_id, b.game, p_game))  -- (replanteo 190)
          or interno.ban_es_de(b.player_id, b.steam_id, b.game, interno.steam_owner_in(p_steam, p_game)))$b$]]);
select pg_temp.reemplazar('public.ban_active_target(uuid, text, text)', array[
  [$a$(b.steam_id = p_steam or ban_owner(b.player_id, b.steam_id) = steam_owner(p_steam))$a$,
   $b$((b.steam_id = p_steam and interno.ban_espacio(b.player_id, b.game, p_game))  -- (replanteo 190)
            or interno.ban_es_de(b.player_id, b.steam_id, b.game, interno.steam_owner_in(p_steam, p_game)))$b$],
  [$a$ban_owner(b.player_id, b.steam_id) = p_player$a$, $b$interno.ban_es_de(b.player_id, b.steam_id, b.game, p_player)$b$]]);
select pg_temp.reemplazar('public.ban_support_count(uuid, text)', array[[
  $a$ban_owner(b.player_id, b.steam_id) = p_player$a$, $b$interno.ban_es_de(b.player_id, b.steam_id, b.game, p_player)$b$]]);
select pg_temp.reemplazar('public.ban_create(uuid, text, text, text, timestamptz, text)', array[
  [$a$v_steam := ban_target_steam(p_player, p_steam);$a$,
   $b$v_steam := case when p_player is not null then interno.steam_de(p_player, p_game) else p_steam end; -- (replanteo 190)$b$],
  [$a$coalesce(p_player, steam_owner(v_steam))$a$, $b$coalesce(p_player, interno.steam_owner_in(v_steam, p_game))$b$]]);
select pg_temp.reemplazar('public.ban_support_quota(uuid, text, text)', array[[
  $a$ban_target_steam(p_player, p_steam)$a$,
  $b$case when p_player is not null then interno.steam_de(p_player, p_game) else p_steam end$b$]]);
select pg_temp.reemplazar('public.ban_insert(uuid, text, text, text, timestamptz, text, uuid, text, text, uuid, text, text, text)', array[
  [$a$select id, steam_id, nick into v_player, v_steam, v_nick from players where id = p_player;$a$,
   $b$select id, interno.steam_de(id, p_game), nick into v_player, v_steam, v_nick from players where id = p_player; -- (replanteo 190)$b$],
  [$a$v_player := steam_owner(p_steam);$a$,
   $b$v_player := interno.steam_owner_in(p_steam, p_game);$b$]]);

select pg_temp.reemplazar('public.csstv_ban_check_ip(text, text, text)', array[[
  $a$steam_owner(s64)$a$, $b$interno.steam_owner_in(s64, v_game)$b$]]);
select pg_temp.reemplazar(f, array[[
  $a$ban_steams(b.player_id, b.steam_id)$a$, $b$interno.ban_steams_in(b.player_id, b.steam_id, b.game, v_game)$b$]])
  from unnest(array['public.csstv_ban_list(text)', 'public.csstv_bans_compact(text)']::regprocedure[]) f;
select pg_temp.reemplazar('public.csstv_bans_since(text, text)', array[
  [$a$ban_steams(b.player_id, b.steam_id)$a$, $b$interno.ban_steams_in(b.player_id, b.steam_id, b.game, v_game)$b$],
  [$a$and (exists (select 1 from player_extra_steam_ids x$a$,
   $b$and ((v_game = 'csgo' and exists (select 1 from player_steam_accounts x -- (replanteo 190)
                                          where x.linked_at > v_cursor and interno.ban_es_de(b.player_id, b.steam_id, b.game, x.player_id)))
                                or exists (select 1 from player_extra_steam_ids x$b$]]);
select pg_temp.reemplazar('public.csstv_ban_ips_active(text)', array[[
  $a$join player_steam_all s on s.player_id =$a$, $b$join interno.steams s on s.espacio = interno.espacio(v_game) and s.player_id =$b$]]);
select pg_temp.reemplazar('public.csstv_ban_ips_compact(text)', array[[
  $a$join player_steam_all st on st.player_id =$a$, $b$join interno.steams st on st.espacio = interno.espacio(v_game) and st.player_id =$b$]]);

select pg_temp.reemplazar('public.mm_block_reason(uuid, text)', array[[
  $a$(b.player_id = p.id or b.steam_id = p.steam_id)$a$,
  $b$(b.player_id = p.id or (b.steam_id = p.steam_id and b.game is distinct from 'csgo') -- (replanteo 190)
                   or interno.ban_de_su_cuenta(b.player_id, b.steam_id, b.game, p.id))$b$]]);
select pg_temp.reemplazar('public.mm_user_banned(uuid, text)', array[[
  $a$b.player_id = p.id or b.steam_id = p.steam_id$a$,
  $b$b.player_id = p.id or (b.steam_id = p.steam_id and b.game is distinct from 'csgo') -- (replanteo 190)
                                         or interno.ban_de_su_cuenta(b.player_id, b.steam_id, b.game, p.id)$b$]]);
select pg_temp.reemplazar('public.mm_ban_kick(uuid)', array[
  [$a$v_player := coalesce(b.player_id, steam_owner(b.steam_id));$a$,
   $b$v_player := coalesce(b.player_id, interno.steam_owner_in(b.steam_id, b.game)); -- (replanteo 190)$b$],
  [$a$(p.id = v_player or p.steam_id = b.steam_id)$a$,
   $b$(p.id = v_player or (p.steam_id = b.steam_id and b.game is distinct from 'csgo')
                           or interno.ban_de_su_cuenta(b.player_id, b.steam_id, b.game, p.id))$b$]]);
select pg_temp.reemplazar('public.draft_banned(uuid, text)', array[[
  $a$b.steam_id in (select x.steam_id from player_steam_all x where x.player_id = p_player)$a$,
  $b$(b.game is distinct from 'csgo' and b.steam_id in (select x.steam_id from player_steam_all x where x.player_id = p_player))
                         or interno.ban_de_su_cuenta(b.player_id, b.steam_id, b.game, p_player)$b$]]);

-- La lista pública de baneos: la ficha, en el espacio del juego; y la cuenta de Steam de una ficha, solo para el staff (antes
-- se leía sin sesión, también buscando por el número en search_all).
select pg_temp.reemplazar_vista('public.ban_list', array[
  [$a$ban_owner(b.player_id, b.steam_id)$a$, $b$interno.ban_ficha(b.player_id, b.steam_id, b.game)$b$],
  [$a$    b.steam_id,$a$, $b$    case when b.game = 'csgo' or (b.game is null and b.player_id is null) then interno.ban_steam_visible(o.player_id, b.steam_id) else b.steam_id end as steam_id,$b$],
  [$a$b.reason, b.steam_id)$a$, $b$b.reason, case when b.game = 'csgo' or (b.game is null and b.player_id is null) then interno.ban_steam_visible(o.player_id, b.steam_id) else b.steam_id end)$b$]]);

-- Borrar una ficha. Su cuenta de Steam y su registro se irían sin aviso; un baneo de todos los juegos pasaría a frenar en
-- CS:GO a quien tenga ese número como cuenta de Steam; y uno sin SteamID quedaría sin a quién apuntar (bans_destino).
select pg_temp.reemplazar('public.players_safe_delete()', array[[$a$  return old;$a$, $b$  if exists (select 1 from player_steam_accounts where player_id = old.id) then -- (replanteo 190)
    raise exception '% tiene una cuenta de Steam vinculada: quítasela antes de borrar la ficha', old.nick;
  end if;
  if exists (select 1 from bans where player_id = old.id and game is null and lifted_at is null and (expires_at is null or expires_at > now())) then
    raise exception '% tiene un baneo activo en todos los juegos: levántalo antes de borrar la ficha', old.nick;
  end if;
  if exists (select 1 from bans where player_id = old.id and steam_id is null) then
    raise exception '% tiene baneos sin SteamID en su historial: no se puede borrar', old.nick;
  end if;
  return old;$b$]]);

select pg_temp.reemplazar('public.csstv_conn_block_lift(text, text, uuid)', array[[
  $a$conn_block_staff(p_steam)$a$, $b$interno.conn_block_staff_in(p_steam, server_game(v_server))$b$]]);
select pg_temp.reemplazar('public.csstv_conn_block_list(text, text)', array[
  [$a$declare v text;$a$, $b$declare v text; v_game text;$b$],
  [$a$  perform csstv_auth(p_token);$a$, $b$  v_game := server_game(csstv_auth(p_token)); -- (replanteo 190)$b$],
  [$a$conn_block_staff(p_steam)$a$, $b$interno.conn_block_staff_in(p_steam, v_game)$b$]]);

-- =====================================================================================================
-- 9. IPs y anticheat
-- =====================================================================================================
select pg_temp.reemplazar('public.ac_bridge_player(text, text, text, boolean, text, integer)', array[[
  $a$steam_owner(p_steam)$a$, $b$interno.steam_owner_in(p_steam, v_game)$b$]]);
select pg_temp.reemplazar('public.ac_aim_report(text, jsonb, text, text)', array[[
  $a$steam_owner(v_steam)$a$, $b$interno.steam_owner_in(v_steam, server_game(v_server))$b$]]);
select pg_temp.reemplazar('public.ac_admin_ban_machine(uuid, text)', array[[
  $a$ban_active_for(v_steam)$a$,
  $b$ban_active_for(v_steam, (select 'csgo' from ac_sessions x where x.id = p_session and server_game(x.server_id) = 'csgo')) /* (replanteo 190) */$b$]]);
select pg_temp.reemplazar('public.ac_evasion_ban(uuid, uuid)', array[[
  $a$and steam_id is not null limit 1;$a$, $b$and (steam_id is not null or interno.steam_de(id, 'csgo') is not null) limit 1;$b$]]);
select pg_temp.reemplazar('public.ac_admin_required_search(text)', array[[
  $a$from player_steam_all s$a$, $b$from interno.steams s$b$]]);
select pg_temp.reemplazar(f, array[[
  $a$join player_steam_all s on s.player_id = p.id join player_ips pi on pi.steam_id = s.steam_id$a$,
  $b$join interno.steams s on s.player_id = p.id join player_ips pi on pi.steam_id = s.steam_id and interno.espacio_servidor(pi.last_server_id) = s.espacio$b$]])
  from unnest(array['public.ac_active_accounts(integer)', 'public.ac_user_recent_ips(uuid, integer)']::regprocedure[]) f;
select pg_temp.reemplazar('public.ac_user_shares_banned_ip(uuid, integer)', array[
  [$a$mine_s as (select steam_id from player_steam_all where$a$, $b$mine_s as (select steam_id, espacio from interno.steams where$b$],
  [$a$b as (select b.player_id, b.steam_id from bans b$a$, $b$b as (select b.player_id, b.steam_id, interno.espacio(b.game) as espacio from bans b$b$],
  [$a$join player_steam_all s on s.steam_id = b.steam_id)$a$, $b$join interno.steams s on s.steam_id = b.steam_id and s.espacio = b.espacio)$b$],
  [$a$bs as (select s.steam_id from bp2 join player_steam_all s using (player_id)$a$,
   $b$bs as (select s.steam_id, s.espacio from bp2 join interno.steams s using (player_id)$b$],
  [$a$union select b.steam_id from b where b.steam_id is not null and b.steam_id not in (select steam_id from mine_s))$a$,
   $b$union select b.steam_id, b.espacio from b where b.steam_id is not null and (b.steam_id, b.espacio) not in (select steam_id, espacio from mine_s))$b$],
  [$a$join bs on bs.steam_id = pi.steam_id)$a$,
   $b$join bs on bs.steam_id = pi.steam_id and bs.espacio = interno.espacio_servidor(pi.last_server_id))$b$]]);
select pg_temp.reemplazar('public.admin_ban_ip_candidates(uuid, uuid)', array[
  [$a$join player_steam_all s on s.steam_id = i.steam_id$a$,
   $b$join interno.steams s on s.steam_id = i.steam_id and s.espacio = interno.espacio_servidor(i.last_server_id)$b$],
  [$a$join player_steam_all s2 on s2.steam_id = j.steam_id$a$,
   $b$join interno.steams s2 on s2.steam_id = j.steam_id and s2.espacio = interno.espacio_servidor(j.last_server_id)$b$]]);
select pg_temp.reemplazar('public.admin_ip_range_accounts(text)', array[[
  $a$join player_steam_all s on s.steam_id = i.steam_id$a$,
  $b$join interno.steams s on s.steam_id = i.steam_id and s.espacio = interno.espacio_servidor(i.last_server_id)$b$]]);
select pg_temp.reemplazar('public.admin_player_ips(uuid)', array[
  [$a$join player_steam_all s on s.steam_id = j.steam_id$a$,
   $b$join interno.steams s on s.steam_id = j.steam_id and s.espacio = interno.espacio_servidor(j.last_server_id)$b$],
  [$a$from player_steam_all s where s.steam_id = j.steam_id)$a$,
   $b$from interno.steams s where s.steam_id = j.steam_id and s.espacio = interno.espacio_servidor(j.last_server_id))$b$],
  [$a$join player_steam_all a on a.steam_id = i.steam_id$a$,
   $b$join interno.steams a on a.steam_id = i.steam_id and a.espacio = interno.espacio_servidor(i.last_server_id)$b$]]);

-- =====================================================================================================
-- 10. Vistas
-- =====================================================================================================
select pg_temp.reemplazar_vista('public.player_overview_by_game', array[
  [$a$(p.steam_id IS NOT NULL) AS has_steam$a$,
   $b$CASE WHEN g.code = 'csgo' THEN cs.steam_id IS NOT NULL ELSE p.steam_id IS NOT NULL END AS has_steam$b$],
  [$a$     LEFT JOIN player_elo e ON$a$,
   $b$     LEFT JOIN interno.steams cs ON cs.player_id = p.id AND cs.espacio = 'csgo' AND g.code = 'csgo')
     LEFT JOIN player_elo e ON$b$],
  [$a$FROM ((((players p$a$, $b$FROM (((((players p$b$],
  [$a$            ELSE ((g.code || ':'::text) || p.steam_id)$a$,
   $b$            WHEN g.code = 'csgo' THEN 'csgo:' || cs.steam_id
            ELSE ((g.code || ':'::text) || p.steam_id)$b$]]);
select pg_temp.reemplazar_vista('public.team_members_view', array[
  [$a$(p.steam_id IS NOT NULL) AS has_steam$a$,
   $b$CASE WHEN t.game = 'csgo' THEN cs.steam_id IS NOT NULL ELSE p.steam_id IS NOT NULL END AS has_steam$b$],
  [$a$FROM (((team_members tm$a$, $b$FROM ((((team_members tm$b$],
  [$a$FROM (((( SELECT c.team_id$a$, $b$FROM ((((( SELECT c.team_id$b$],
  [$a$     LEFT JOIN player_elo e ON$a$,
   $b$     LEFT JOIN interno.steams cs ON cs.player_id = p.id AND cs.espacio = 'csgo' AND t.game = 'csgo')
     LEFT JOIN player_elo e ON$b$],
  [$a$            ELSE ((t.game || ':'::text) || p.steam_id)$a$,
   $b$            WHEN t.game = 'csgo' THEN 'csgo:' || cs.steam_id
            ELSE ((t.game || ':'::text) || p.steam_id)$b$],
  -- Los equipos de draft mostraban el ELO de v34 en todos los juegos.
  [$a$ON ((e.steam_id = p.steam_id))$a$,
   $b$ON e.steam_id = CASE WHEN t.game = 'v34' THEN p.steam_id WHEN t.game = 'csgo' THEN 'csgo:' || cs.steam_id ELSE t.game || ':' || p.steam_id END$b$]]);
select pg_temp.reemplazar_vista('public.player_clutches_by_game', array[[
  $a$steam_owner(mc.steam_id)$a$, $b$interno.steam_owner_in(mc.steam_id, m.game)$b$]]);
select pg_temp.reemplazar_vista(v, array[[
  $a$steam_owner(csstv_steam64((e.value ->> 'steamid'::text)))$a$,
  $b$interno.steam_owner_in(csstv_steam64((e.value ->> 'steamid'::text)), (SELECT gs.game FROM game_servers gs WHERE gs.id = l.server_id))$b$]])
  from unnest(array['public.live_match_list', 'public.live_match_players']::regclass[]) v;
select pg_temp.reemplazar_vista('public.mix_list', array[
  [$a$elo_key_game(COALESCE(mvp.steam_id, mv.steam_id), l.game)$a$,
   $b$elo_key_game(CASE WHEN l.game = 'csgo' THEN mv.steam_id ELSE COALESCE(mvp.steam_id, mv.steam_id) END, l.game)$b$],
  [$a$elo_key_game(COALESCE(mvp.steam_id, mv.steam_id), m.game)$a$,
   $b$elo_key_game(CASE WHEN m.game = 'csgo' THEN mv.steam_id ELSE COALESCE(mvp.steam_id, mv.steam_id) END, m.game)$b$]]);
select pg_temp.reemplazar_vista(v, array[[
  $a$JOIN player_steam_all x ON (($a$,
  $b$JOIN interno.steams x ON (x.espacio = interno.espacio(substring(a.steam_id, '^(csgo|csso):')) AND ($b$]])
  from unnest(array['public.player_elo_adjustment_list', 'public.admin_elo_adjustment_list']::regclass[]) v;
-- Los perfiles sin dueño son SteamID de ClientMod: se reclaman con !claim en el juego. Los de CS:GO se vinculan con Steam.
select pg_temp.reemplazar_vista('public.steam_profile_list', array[
  [$a$((s2.steam_id = s.steam_id) AND$a$, $b$((m2.game <> 'csgo') AND (s2.steam_id = s.steam_id) AND$b$],
  [$a$WHERE ((s.player_id IS NULL)$a$, $b$WHERE ((m.game <> 'csgo') AND (s.player_id IS NULL)$b$]]);
select pg_temp.reemplazar_vista(v, array[[
  $a$WHERE ((s.player_id IS NULL)$a$, $b$WHERE ((m.game <> 'csgo') AND (s.player_id IS NULL)$b$]])
  from unnest(array['public.steam_unlinked', 'public.steam_profile_stats', 'public.steam_profile_matches',
                    'public.steam_profile_map_stats']::regclass[]) v;

notify pgrst, 'reload schema';
commit;
