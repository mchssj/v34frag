-- Replanteo 161: el agente se vincula sin el SteamID (bitácora docs/bitacora/2026-11-28-anticheat-vincular-sin-steamid).
-- Un jugador nuevo no podía jugar: con "Anticheat obligatorio", la cola pide el agente vinculado; vincular el agente pedía
-- el SteamID en la ficha, y el SteamID se vincula con !claim en la primera partida. Ahora ac_link_approve no lo pide:
-- el equipo queda atado a la cuenta (ac_devices.user_id), que es lo que mira la cola, y en el servidor el Bridge 1.4.0
-- le da 1 minuto para el !claim (AC-1 si no). La máquina baneada sigue sin poder vincularse ({blocked: true}); sin
-- SteamID no hay ficha a la que ponerle el baneo por evasión (ac_evasion_ban devuelve null), como antes.
-- Solo reemplaza ac_link_approve (la de la 158 sin el control del SteamID). Inversa: reversas/161_anticheat_vincular_sin_steamid.sql.
begin;

create or replace function public.ac_link_approve(p_user_code text) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare
  r ac_link_requests%rowtype;
begin
  if auth.uid() is null then raise exception 'Hay que iniciar sesión' using errcode = '42501'; end if;
  select * into r from ac_link_requests where user_code = upper(trim(coalesce(p_user_code, ''))) for update;
  if r.id is null or r.expires_at <= now() or r.claimed_at is not null then
    raise exception 'El código no existe o venció';
  end if;
  if r.approved_by is not null and r.approved_by <> auth.uid() then
    raise exception 'El código no existe o venció';
  end if;
  if ac_machine_banned(r.machine_id, auth.uid()) then
    insert into ac_blocked_attempts (machine_id, stage, user_id, steam_id)
      values (r.machine_id, 'approve', auth.uid(), (select steam_id from players where user_id = auth.uid() and steam_id is not null limit 1));
    perform ac_evasion_ban(auth.uid(), r.machine_id);
    delete from ac_link_requests where id = r.id;
    return jsonb_build_object('blocked', true);
  end if;
  update ac_link_requests set approved_by = auth.uid(), approved_at = coalesce(approved_at, now()) where id = r.id;
  return jsonb_build_object('device_name', r.device_name);
end $$;

notify pgrst, 'reload schema';

commit;
