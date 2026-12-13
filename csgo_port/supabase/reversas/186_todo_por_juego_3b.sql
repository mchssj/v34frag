-- Inversa del replanteo 186 (ajustes del ELO, balance, nivel, tierlists, clips y Administración por juego): todo vuelve
-- a como quedó en el 185. Se niega si hay tierlists, ajustes de balance o ajustes de ELO de otro juego (al quitar la
-- columna pasarían a ser de v34, o quedarían sin quién los muestre): hay que borrarlos antes. La API y la web del
-- parche 186 dejan de andar: volver también a las de antes.

begin;

do $$ begin
  if to_regclass('public.replanteo186_respaldo') is null then raise exception 'inversa 186: no está aplicada'; end if;
  if exists (select 1 from public.tierlists where game <> 'v34') then raise exception 'inversa 186: hay tierlists de otro juego'; end if;
  if exists (select 1 from public.mm_balance_overrides where game <> 'v34') then
    raise exception 'inversa 186: hay ajustes de balance de otro juego'; end if;
  if exists (select 1 from public.elo_adjustments where steam_id ~ '^(csgo|csso):') then
    raise exception 'inversa 186: hay ajustes de ELO de otro juego'; end if;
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

-- Crea la vista de antes (borrada antes por quien llama).
create or replace function pg_temp.crear_de_antes(v text) returns void language plpgsql as $$
declare r public.replanteo186_respaldo%rowtype;
begin
  select * into strict r from public.replanteo186_respaldo where tipo = 'view' and firma = v;
  execute 'create view public.' || v || case when r.opciones is null then '' else ' with (' || array_to_string(r.opciones, ', ') || ')' end
          || ' as ' || r.def;
  perform pg_temp.poner_acl('table', 'public.' || v, r.acl, (select relowner from pg_class where oid = ('public.' || v)::regclass));
  if r.comentario is not null then execute format('comment on view public.%s is %L', v, r.comentario); end if;
end $$;

-- Vistas (pierden la columna game). Las de clips dependen una de otra: se borran de arriba abajo.
drop view public.featured_clips_shown;
drop view public.match_clip_list;
drop view public.match_clip_ranked;
drop view public.admin_demo_list;
drop view public.admin_elo_adjustment_list;
drop view public.player_elo_adjustment_list;
drop view public.admin_demo_summary_by_game;
select pg_temp.crear_de_antes('match_clip_ranked'), pg_temp.crear_de_antes('match_clip_list'),
       pg_temp.crear_de_antes('featured_clips_shown'), pg_temp.crear_de_antes('admin_demo_list'),
       pg_temp.crear_de_antes('admin_elo_adjustment_list'), pg_temp.crear_de_antes('player_elo_adjustment_list');

-- Funciones: fuera las que cambiaron de argumentos, y todas como antes.
do $$
declare r record;
begin
  for r in select nueva from public.replanteo186_respaldo where tipo = 'function' and nueva is not null loop
    execute 'drop function ' || r.nueva;
  end loop;
  for r in select * from public.replanteo186_respaldo where tipo = 'function' order by orden loop
    execute r.def;
    perform pg_temp.poner_acl('function', r.firma, r.acl, (select proowner from pg_proc where oid = r.firma::regprocedure));
    if r.comentario is not null then execute format('comment on function %s is %L', r.firma, r.comentario); end if;
  end loop;
end $$;
drop function public.player_level_game(uuid, text);

-- Tierlists.
drop index public.tierlists_one_featured;
alter table public.tierlists drop column game;
create unique index tierlists_one_featured on public.tierlists (player_id) where featured;

-- Ajustes de ELO: solo el SteamID, sin el juego.
alter table public.elo_adjustments drop constraint elo_adjustments_steam_id_check;
alter table public.elo_adjustments add constraint elo_adjustments_steam_id_check
  check (steam_id ~ '^(7656119[0-9]{10}|765612[0-9]{11})$'::text);

-- Balance.
alter table public.mm_balance_overrides drop constraint mm_balance_overrides_pkey;
alter table public.mm_balance_overrides drop column game;
alter table public.mm_balance_overrides add constraint mm_balance_overrides_pkey primary key (player_id);
alter table public.mm_balance_override_log drop column game;

drop table public.replanteo186_respaldo;

notify pgrst, 'reload schema';
commit;
