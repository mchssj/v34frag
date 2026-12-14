-- Replanteo 189: habilitar y deshabilitar juegos desde Administración (plan docs/bitacora/2026-12-14-juegos-habilitables).
-- Va después del 188. Pedido por Daniel el 2026-12-14. CS:GO queda deshabilitado, sin aviso.
--
--   games.enabled   Un juego deshabilitado no se elige en la web (salvo un admin) y la base rechaza su matchmaking y su
--                   tienda (comprar, poner, ajustar, stickers y presets). Lo comprado se conserva. CS:S v34 siempre queda
--                   habilitado. Los servidores de juego no se tocan.
--   avisos          game_enabled y game_disabled (Novedades) a todas las cuentas, como máximo uno de cada tipo por juego
--                   y por día (hora de Argentina). Vienen encendidos por defecto, aunque las Novedades vengan apagadas.
--   cola            Al deshabilitar, se saca de la cola a quien buscaba en ese juego. Las salas en curso siguen.
--
-- Respaldo de lo que cambia en replanteo189_respaldo, para la inversa (reversas/189_juegos_habilitables.sql).

begin;

do $$ begin
  if to_regclass('public.replanteo189_respaldo') is not null then raise exception 'replanteo 189: ya se aplicó'; end if;
  if to_regclass('public.game_loadout_presets') is null then raise exception 'replanteo 189: falta el 188'; end if;
end $$;

create table public.replanteo189_respaldo (
  orden int generated always as identity primary key, firma text not null unique, def text not null, acl aclitem[],
  comentario text);
alter table public.replanteo189_respaldo enable row level security;
revoke all on public.replanteo189_respaldo from public, anon, authenticated;

create or replace function pg_temp.reemplazar(fn regprocedure, cambios text[][]) returns void language plpgsql as $$
declare d text := replace(pg_get_functiondef(fn), E'\r', ''); i int; a text; b text;
begin
  insert into public.replanteo189_respaldo (firma, def, acl, comentario)
  select oid::regprocedure::text, pg_get_functiondef(oid), proacl, obj_description(oid, 'pg_proc') from pg_proc where oid = fn;
  for i in 1 .. array_length(cambios, 1) loop
    a := replace(cambios[i][1], E'\r', ''); b := replace(cambios[i][2], E'\r', '');
    if position(a in d) = 0 then raise exception 'replanteo 189: en % no se encontró: %', fn, left(a, 120); end if;
    d := replace(d, a, b);
  end loop;
  execute d;
end $$;

-- =====================================================================================================
-- 1. El estado de cada juego
-- =====================================================================================================
alter table public.games
  add column enabled boolean not null default true,
  add column enabled_changed_at timestamptz,
  add column enabled_changed_by uuid references public.profiles(id) on delete set null,
  add constraint games_v34_siempre check (code <> 'v34' or enabled);
comment on column public.games.enabled is
  'Se puede jugar: false bloquea su matchmaking y su tienda, y la web no lo deja elegir (salvo a un admin). v34 siempre. Replanteo 189';

create function public.game_enabled(p_game text) returns boolean
  language sql stable security definer set search_path = public as $$
  select coalesce((select enabled from games where code = p_game), false) $$;

-- El aviso de cada tipo que ya salió hoy, por juego (hora de Argentina): habilitar y deshabilitar muchas veces en un día
-- manda uno de cada uno.
create table public.game_status_notices (
  game text not null references public.games(code) on delete cascade,
  kind text not null check (kind in ('game_enabled', 'game_disabled')),
  day  date not null,
  at   timestamptz not null default now(),
  primary key (game, kind, day)
);
comment on table public.game_status_notices is 'Los avisos de juego habilitado o deshabilitado que ya salieron, uno por tipo, juego y día. Replanteo 189';
alter table public.game_status_notices enable row level security;
revoke all on table public.game_status_notices from public, anon, authenticated;
grant all on table public.game_status_notices to service_role;

-- Habilitar o deshabilitar un juego: solo admin.
create function public.admin_set_game_enabled(p_game text, p_enabled boolean) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare g games; v_kind text; v_day date := (now() at time zone 'America/Argentina/Buenos_Aires')::date; v_notified boolean := false;
begin
  if not is_admin() then raise exception 'Solo un admin habilita o deshabilita juegos' using errcode = '42501'; end if;
  if p_enabled is null then raise exception 'Di si se habilita o no'; end if;
  select * into g from games where code = p_game for update;
  if not found then raise exception 'No existe ese juego' using errcode = 'P0002'; end if;
  if p_game = 'v34' and not p_enabled then raise exception 'CS:S v34 siempre queda habilitado'; end if;
  if g.enabled = p_enabled then
    return jsonb_build_object('code', g.code, 'name', g.name, 'enabled', g.enabled, 'changed_at', g.enabled_changed_at,
                              'notified', false);
  end if;
  update games set enabled = p_enabled, enabled_changed_at = now(), enabled_changed_by = auth.uid()
   where code = p_game returning * into g;
  if not p_enabled then
    -- Fuera de la cola de ese juego. Las salas y las partidas en curso no se tocan.
    delete from mm_queue q using game_modes m where m.code = q.mode and m.game = p_game;
  end if;
  v_kind := case when p_enabled then 'game_enabled' else 'game_disabled' end;
  insert into game_status_notices (game, kind, day) values (p_game, v_kind, v_day) on conflict do nothing;
  if found then
    -- También al admin que lo cambió (notify deja afuera a quien hace la acción salvo con p_keep_actor).
    perform notify(array(select id from profiles), v_kind, jsonb_build_object('game', g.code, 'name', g.name), null, true);
    v_notified := true;
  end if;
  return jsonb_build_object('code', g.code, 'name', g.name, 'enabled', g.enabled, 'changed_at', g.enabled_changed_at,
                            'notified', v_notified);
end $$;

-- =====================================================================================================
-- 2. Los avisos
-- =====================================================================================================
select pg_temp.reemplazar('public.notification_category(text)', array[[
  $a$    when p_type in ('event_new', 'season_started') then 'news'$a$,
  $b$    when p_type in ('event_new', 'season_started') then 'news'
    when p_type in ('game_enabled', 'game_disabled') then 'news' -- (replanteo 189)$b$]]);

-- Las Novedades vienen apagadas por defecto; los avisos de juego, encendidos (quien apagó Novedades a mano no los recibe).
select pg_temp.reemplazar('public.notification_wants(uuid, text)', array[[
  $a$    notification_category(p_type) <> 'news')$a$,
  $b$    notification_category(p_type) <> 'news' or p_type in ('game_enabled', 'game_disabled')) -- (replanteo 189)$b$]]);

-- =====================================================================================================
-- 3. Lo que un juego deshabilitado no deja hacer
-- =====================================================================================================
select pg_temp.reemplazar('public.mm_join(text, text)', array[[
  $a$  if v_size is null then raise exception 'Ese modo no está habilitado'; end if;$a$,
  $b$  if v_size is null then raise exception 'Ese modo no está habilitado'; end if;
  if not game_enabled(mm_mode_game(p_mode)) then -- (replanteo 189)
    raise exception '% está deshabilitado por ahora', (select name from games where code = mm_mode_game(p_mode));
  end if;$b$]]);

select pg_temp.reemplazar('public.shop_buy(text)', array[[
  $a$  if not found or not i.active then raise exception 'Ese artículo no está en la tienda'; end if;$a$,
  $b$  if not found or not i.active then raise exception 'Ese artículo no está en la tienda'; end if;
  if i.game is not null and not game_enabled(i.game) then -- (replanteo 189)
    raise exception '% está deshabilitado por ahora: su tienda vuelve cuando se habilite', (select name from games where code = i.game);
  end if;$b$]]);

-- Poner o sacar (la web, !knife y !ws en el juego y los presets pasan por acá).
select pg_temp.reemplazar('public.loadout_set(uuid, text, text, text, real, integer)', array[[
  $a$  if not exists (select 1 from games where code = p_game) then raise exception 'Juego desconocido'; end if;$a$,
  $b$  if not exists (select 1 from games where code = p_game) then raise exception 'Juego desconocido'; end if;
  if not game_enabled(p_game) then -- (replanteo 189)
    raise exception '% está deshabilitado por ahora', (select name from games where code = p_game);
  end if;$b$]]);

-- Nombre, StatTrak y stickers.
select pg_temp.reemplazar('public.item_mods_target(uuid, text)', array[[
  $a$    raise exception 'Solo se personalizan los cuchillos y las skins de CS:GO';
  end if;$a$,
  $b$    raise exception 'Solo se personalizan los cuchillos y las skins de CS:GO';
  end if;
  if not game_enabled(i.game) then raise exception 'CS:GO está deshabilitado por ahora'; end if; -- (replanteo 189)$b$]]);

select pg_temp.reemplazar('public.csgo_preset_save(uuid, text)', array[[
  $a$  if not is_vip(v_uid) then raise exception 'Los presets son para VIP' using errcode = '42501'; end if;$a$,
  $b$  if not is_vip(v_uid) then raise exception 'Los presets son para VIP' using errcode = '42501'; end if;
  if not game_enabled('csgo') then raise exception 'CS:GO está deshabilitado por ahora'; end if; -- (replanteo 189)$b$]]);

select pg_temp.reemplazar('public.csgo_preset_apply(uuid)', array[[
  $a$  if not is_vip(v_uid) then raise exception 'Los presets son para VIP' using errcode = '42501'; end if;$a$,
  $b$  if not is_vip(v_uid) then raise exception 'Los presets son para VIP' using errcode = '42501'; end if;
  if not game_enabled('csgo') then raise exception 'CS:GO está deshabilitado por ahora'; end if; -- (replanteo 189)$b$]]);

-- CS:GO arranca deshabilitado (Daniel, 2026-12-14). Directo y no con admin_set_game_enabled: no se avisa a nadie,
-- porque nunca estuvo habilitado. Se habilita desde Administración › Servidores y ELO › Juegos (eso sí avisa).
update public.games set enabled = false where code = 'csgo';

-- =====================================================================================================
-- 4. Permisos
-- =====================================================================================================
revoke all on function public.game_enabled(text) from public;
revoke all on function public.admin_set_game_enabled(text, boolean) from public, anon;
grant execute on function public.game_enabled(text) to anon, authenticated, service_role;
grant execute on function public.admin_set_game_enabled(text, boolean) to authenticated, service_role;

notify pgrst, 'reload schema';
commit;
