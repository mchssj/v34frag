-- Inversa del replanteo 169 (aceptar la partida a mano, docs/bitacora/2026-11-29-aceptar-a-mano).
-- Vuelve mm_accept() a la de la 64 y borra lo que agregó la 169 (se pierden los tiempos de aceptación guardados).
begin;

drop function if exists public.mm_admin_accept_times(integer);

create or replace function public.mm_accept()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_lobby uuid := mm_active_lobby(auth.uid());
  l mm_lobbies%rowtype;
begin
  -- La sala bloqueada: si el tick la está cancelando, se espera a que termine y se ve cómo quedó.
  if v_lobby is not null then select * into l from mm_lobbies where id = v_lobby for update; end if;
  if l.id is null or l.status <> 'accepting' then raise exception 'No hay nada para aceptar'; end if;
  if l.accept_deadline <= now() then raise exception 'Se terminó el tiempo para aceptar'; end if;
  update mm_lobby_players set accepted_at = coalesce(accepted_at, now()) where lobby_id = v_lobby and user_id = auth.uid();
  -- (replanteo 64) El último en aceptar arranca el veto (la sala está bloqueada: el tick espera y la ve en veto).
  if not exists (select 1 from mm_lobby_players where lobby_id = v_lobby and accepted_at is null) then perform mm_start_veto(v_lobby); end if;
end $function$

;

alter table public.mm_lobby_players drop column if exists accept_ms, drop column if exists accept_too_fast;

notify pgrst, 'reload schema';
commit;
