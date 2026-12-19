-- Inversa del replanteo 190 (cuenta oficial de Steam para CS:GO). Las funciones y las vistas quedan como en el 189.
-- Se pierden las cuentas vinculadas y su registro: si ya hay, guardar antes player_steam_accounts y steam_account_log. El
-- ELO y las partidas de CS:GO quedan con el número de la cuenta, que en el 189 se lee como un SteamID de ClientMod.

begin;

do $$ begin
  if to_regclass('public.replanteo190_respaldo') is null then raise exception 'inversa 190: no está aplicada'; end if;
end $$;

-- create or replace conserva los permisos y los comentarios, que el 190 no tocó.
do $$
declare r record;
begin
  for r in select * from public.replanteo190_respaldo order by orden desc loop execute r.def; end loop;
end $$;

drop trigger clip_rank_steam_account on public.player_steam_accounts;
drop function public.steam_link_begin(uuid, text), public.steam_link_take(uuid, text), public.steam_link_save(uuid, text),
  public.admin_set_steam_account(uuid, text, text), public.admin_remove_steam_account(uuid, text);
-- Una por una y sin cascade: si algo más las usa, falla y no borra nada.
do $$
declare r record;
begin
  for r in select oid::regprocedure f from pg_proc where pronamespace = 'interno'::regnamespace loop execute 'drop function ' || r.f; end loop;
end $$;
drop view interno.steams;
drop schema interno;
drop table public.steam_link_states, public.steam_account_log, public.player_steam_accounts, public.replanteo190_respaldo;

notify pgrst, 'reload schema';
commit;
