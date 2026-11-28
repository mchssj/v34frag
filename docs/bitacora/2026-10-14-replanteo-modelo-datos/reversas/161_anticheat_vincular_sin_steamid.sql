-- Inversa del replanteo 161: ac_link_approve vuelve a pedir el SteamID en la ficha (como en la 158).
begin;

create or replace function public.ac_link_approve(p_user_code text) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare
  r ac_link_requests%rowtype;
begin
  if auth.uid() is null then raise exception 'Hay que iniciar sesión' using errcode = '42501'; end if;
  if not exists (select 1 from players where user_id = auth.uid() and steam_id is not null) then
    raise exception 'Primero vincula tu SteamID a tu perfil';
  end if;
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
