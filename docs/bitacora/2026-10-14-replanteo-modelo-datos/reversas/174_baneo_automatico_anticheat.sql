-- Inversa del replanteo 174 (baneo automático del anticheat). Los baneos que ya puso siguen activos: se levantan desde la web.
-- Falla si quedan baneos con source 'anticheat' (cámbialos a 'web' antes, si hace falta).
begin;

delete from public.ac_signatures where overlay_class is not null;
update public.ac_signatures set auto_ban = false where auto_ban;

create or replace function public.ac_flag_event() returns trigger
  language plpgsql security definer set search_path = public as $$
declare
  v_name text := lower(new.name);
  v_good boolean;
  v_bad  ac_signatures%rowtype;
  v_info jsonb := jsonb_build_object('kind', new.kind, 'name', new.name, 'path', new.path, 'sha256', new.sha256, 'signature', new.signature,
                                     'publisher', new.publisher, 'detail', new.detail);
  v_parent boolean := coalesce((new.detail->>'parent')::boolean, false);
begin
  select * into v_bad from ac_signatures s
   where s.verdict = 'bad' and (s.kinds is null or new.kind = any(s.kinds))
     and ((s.sha256 is not null and s.sha256 = new.sha256) or (s.sha256 is null and s.name = v_name))
   limit 1;
  if v_bad.id is not null then
    perform ac_flag(new.session_id, case when v_bad.sha256 is not null then 'signature' else 'signature_name' end, 3::smallint,
                    coalesce(new.sha256, v_name), v_info || jsonb_build_object('label', v_bad.label), new.id);
    return new;
  end if;

  v_good := exists (select 1 from ac_signatures s
                     where s.verdict = 'good' and (s.kinds is null or new.kind = any(s.kinds))
                       and ((s.sha256 is not null and s.sha256 = new.sha256) or (s.sha256 is null and s.name = v_name)));
  if v_good then return new; end if;

  if new.kind = 'module' and new.signature in ('unsigned', 'invalid') then
    perform ac_flag(new.session_id, 'module_unsigned', (case when new.signature = 'invalid' then 3 else 2 end)::smallint, coalesce(new.sha256, v_name), v_info, new.id);
  elsif new.kind = 'handle' then
    perform ac_flag(new.session_id, case when v_parent then 'handle_parent' else 'handle_to_game' end,
                    (case when v_parent then 1 when coalesce(new.signature, 'unknown') <> 'valid' then 3 else 2 end)::smallint,
                    coalesce(new.sha256, v_name) || ':' || coalesce(new.detail->>'access', ''), v_info, new.id);
  elsif new.kind = 'overlay' then
    perform ac_flag(new.session_id, 'overlay', (case when coalesce(new.signature, 'unknown') <> 'valid' then 2 else 1 end)::smallint,
                    coalesce(new.sha256, v_name) || ':' || coalesce(new.detail->>'class', ''), v_info, new.id);
  elsif new.kind = 'driver' and new.signature in ('unsigned', 'invalid') then
    perform ac_flag(new.session_id, 'driver_unsigned', (case when new.signature = 'invalid' then 3 else 2 end)::smallint, coalesce(new.sha256, v_name), v_info, new.id);
  elsif new.kind = 'game_file' and new.sha256 is not null
        and exists (select 1 from ac_signatures s where s.verdict = 'good' and s.name = v_name and 'game_file' = any(s.kinds) and s.sha256 is not null) then
    perform ac_flag(new.session_id, 'game_file_unknown', 2::smallint, v_name || ':' || new.sha256, v_info, new.id);
  end if;
  return new;
end $$;

drop function public.ac_auto_ban(uuid, bigint, uuid);

alter table public.bans drop constraint bans_source_check;
alter table public.bans add constraint bans_source_check check (source in ('web', 'server', 'import', 'evasion'));

drop index public.ac_signatures_class;
alter table public.ac_signatures drop constraint ac_signatures_auto_ban;
alter table public.ac_signatures drop constraint ac_signatures_algo;
alter table public.ac_signatures drop column auto_ban, drop column overlay_class;
alter table public.ac_signatures add constraint ac_signatures_algo check (sha256 is not null or name is not null);

commit;
