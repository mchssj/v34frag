\set ON_ERROR_STOP 1
begin;
-- Replanteo 174: baneo automático por un cheat conocido (bitácora docs/bitacora/2026-12-04-baneo-automatico-anticheat, Daniel 2026-12-04).
-- Una firma "bad" de ac_signatures con auto_ban, por hash del .exe o por la clase de la ventana que dibuja (overlay_class),
-- banea sola y para siempre a quien la usa: su ficha (todas sus SteamID) o su SteamID, su máquina y la IP exacta del agente.
-- Motivo "Cheats confirmados: Proceso malicioso detectado por CMLeague Anticheat: <archivo> (<etiqueta>)", origen 'anticheat'.
-- Si el baneo falla, la evidencia y la marca se guardan igual. Carga las firmas de L Project (Dr. Lemon, mix fd33e803).
-- Reemplaza ac_flag_event (la de la 157). No depende de la 173. Inversa: reversas/174_baneo_automatico_anticheat.sql.

do $$
begin
  if to_regprocedure('public.ac_session_machine(uuid)') is null then raise exception 'replanteo 174: falta la 158 (ac_session_machine)'; end if;
  if to_regprocedure('public.ban_compose_reason(text, text)') is null then raise exception 'replanteo 174: falta la 170 (ban_compose_reason)'; end if;
end $$;

-- 1. Firmas por clase de ventana y con baneo automático.
alter table public.ac_signatures
  add column overlay_class text check (char_length(overlay_class) between 1 and 256),
  add column auto_ban boolean not null default false;
alter table public.ac_signatures drop constraint ac_signatures_algo;
alter table public.ac_signatures add constraint ac_signatures_algo check (sha256 is not null or name is not null or overlay_class is not null);
alter table public.ac_signatures add constraint ac_signatures_auto_ban check (not auto_ban or (verdict = 'bad' and (sha256 is not null or overlay_class is not null)));
create index ac_signatures_class on public.ac_signatures (overlay_class) where overlay_class is not null;
comment on column public.ac_signatures.overlay_class is 'Clase exacta de la ventana que dibuja encima del juego (eventos overlay, detail.class). Replanteo 174';
comment on column public.ac_signatures.auto_ban is 'Solo bad, por hash o clase (nunca por nombre): banea solo y permanente ficha, máquina e IP (ac_auto_ban). Replanteo 174';

-- 2. Origen del baneo.
alter table public.bans drop constraint bans_source_check;
alter table public.bans add constraint bans_source_check check (source in ('web', 'server', 'import', 'evasion', 'anticheat'));

-- 3. El baneo. Idempotente: un evento repetido no crea nada nuevo. Devuelve lo que creó.
create function public.ac_auto_ban(p_session uuid, p_event bigint, p_sig uuid) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare
  s        ac_sessions%rowtype;
  g        ac_signatures%rowtype;
  v_file   text;
  v_desc   text;
  v_player uuid;
  v_ban    uuid;
  v_new    boolean := false;
  v_mach   uuid;
  v_mban   uuid;
  v_ip     inet;
  v_ipban  uuid;
begin
  select * into s from ac_sessions where id = p_session;
  select * into g from ac_signatures where id = p_sig;
  if s.id is null or g.id is null or not g.auto_ban then return null; end if;
  select coalesce(e.name, g.name, g.overlay_class) into v_file from ac_process_events e where e.id = p_event;
  -- "Cheats confirmados: " ocupa 20 de los 200 del motivo.
  v_desc := left(format('Proceso malicioso detectado por CMLeague Anticheat: %s (%s)', coalesce(v_file, g.overlay_class, 'desconocido'), g.label), 180);

  v_player := coalesce(s.player_id, case when is_steam64(s.steam_id) then steam_owner(s.steam_id) end);
  if v_player is not null or is_steam64(s.steam_id) then
    select id into v_ban from ban_active_target(v_player, s.steam_id) where expires_at is null limit 1;
    if v_ban is null then
      v_ban := ban_insert(v_player, case when v_player is null then s.steam_id end, null, ban_compose_reason('cheats', v_desc), null,
                          'anticheat', null, null, 'CMLeague Anticheat', null, 'cheats', v_desc);
      v_new := true;
    end if;
  end if;

  v_mach := ac_session_machine(p_session);
  if v_mach is not null and not exists (select 1 from ac_machine_bans where machine_id = v_mach and lifted_at is null) then
    insert into ac_machine_bans (machine_id, ban_id, reason) values (v_mach, v_ban, v_desc) returning id into v_mban;
  end if;

  if v_ban is not null then
    begin
      select ban_ip_parse(d.last_ip) into v_ip from ac_devices d where d.id = s.device_id and nullif(btrim(d.last_ip), '') is not null;
    exception when others then v_ip := null;  -- IP ilegible: se banea lo demás
    end;
    if v_ip is not null then
      insert into ban_ips (ban_id, ip, expires_at, created_by_name) values (v_ban, v_ip, 'infinity', 'CMLeague Anticheat')
      on conflict (ban_id, ip) do nothing returning id into v_ipban;
    end if;
  end if;

  if v_new or v_mban is not null or v_ipban is not null then
    insert into ac_admin_actions (actor, action, detail)
    values (null, 'auto_ban', jsonb_build_object('session', p_session, 'event', p_event, 'signature', p_sig, 'ban', v_ban, 'new_ban', v_new,
                                                 'machine_ban', v_mban, 'ip', host(v_ip), 'ip_ban', v_ipban));
  end if;
  return jsonb_build_object('ban', v_ban, 'new_ban', v_new, 'machine_ban', v_mban, 'ip_ban', v_ipban);
end $$;
revoke all on function public.ac_auto_ban(uuid, bigint, uuid) from public, anon, authenticated;

-- 4. Las reglas (como en la 157), con la clase de ventana y el baneo automático.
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
  -- Trampa conocida, por hash, por clase de ventana o por nombre. Primero las que banean.
  select * into v_bad from ac_signatures s
   where s.verdict = 'bad' and (s.kinds is null or new.kind = any(s.kinds))
     and ((s.sha256 is not null and s.sha256 = new.sha256)
          or (s.overlay_class is not null and new.kind = 'overlay' and s.overlay_class = new.detail->>'class')
          or (s.sha256 is null and s.overlay_class is null and s.name = v_name))
   order by s.auto_ban desc
   limit 1;
  if v_bad.id is not null then
    perform ac_flag(new.session_id,
                    case when v_bad.sha256 is not null then 'signature' when v_bad.overlay_class is not null then 'signature_class' else 'signature_name' end,
                    3::smallint, coalesce(new.sha256, v_name), v_info || jsonb_build_object('label', v_bad.label), new.id);
    if v_bad.auto_ban then
      begin
        perform ac_auto_ban(new.session_id, new.id, v_bad.id);
      exception when others then
        raise warning 'ac_auto_ban (sesión %, evento %): %', new.session_id, new.id, sqlerrm;  -- la evidencia se guarda igual
      end;
    end if;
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

-- 5. L Project.
insert into public.ac_signatures (sha256, name, kinds, verdict, label, overlay_class, auto_ban) values
  ('5bbaa81fd80f4dd32235c7285a3e438cecd5855775ff27652ee9b75d155f81c0', 'l project (2).exe', null, 'bad',
   'L Project, wallhack externo para ClientMod v34 (Telegram)', null, true),
  (null, null, array['overlay'], 'bad', 'L Project, wallhack externo para ClientMod v34 (Telegram)', 'CmEspOvCls_v34', true);

-- Dr. Lemon ya tiene un baneo y su máquina baneada (a mano, 2026-12-05): se levantan acá para probar el camino completo.
update bans set lifted_at = now() where lifted_at is null and steam_id = '76561199942895820';
update ac_machine_bans set lifted_at = now() where lifted_at is null and machine_id = ac_session_machine('b6992e64-205d-4256-b140-292833443ef6');
-- Evento falso: el overlay de L Project en la sesión de Dr. Lemon, renombrado y con otro hash (lo atrapa la clase).
insert into ac_process_events (session_id, client_id, kind, pid, name, path, sha256, signature, detail, observed_at)
values ('b6992e64-205d-4256-b140-292833443ef6', 'prueba-174-a', 'overlay', 1, 'otro nombre.exe', 'C:\x\otro nombre.exe',
        repeat('a', 64), 'unsigned', '{"class":"CmEspOvCls_v34","cover":1}', now());
insert into ac_process_events (session_id, client_id, kind, pid, name, path, sha256, signature, detail, observed_at)
values ('b6992e64-205d-4256-b140-292833443ef6', 'prueba-174-b', 'handle', 1, 'L Project (2).exe', 'C:\x\L Project (2).exe',
        '5bbaa81fd80f4dd32235c7285a3e438cecd5855775ff27652ee9b75d155f81c0', 'unsigned', '{"access":"0x1410"}', now());
\echo '--- baneos'
select source, reason_code, expires_at, created_by_name, reason, (select count(*) from ban_steams(b.player_id, b.steam_id)) as steams
  from bans b where source = 'anticheat';
\echo '--- máquina e IP'
select count(*) maquinas, max(reason) from ac_machine_bans where reason like 'Proceso malicioso%' and lifted_at is null;
select i.ip, i.expires_at from ban_ips i join bans b on b.id = i.ban_id where b.source = 'anticheat';
\echo '--- acciones (una sola, aunque hubo dos eventos) y marcas'
select action, detail->>'new_ban' nuevo, detail->>'ip' ip from ac_admin_actions where action = 'auto_ban';
select rule, severity from ac_flags where event_id in (select id from ac_process_events where client_id like 'prueba-174-%');
\echo '--- firmas con auto_ban'
select count(*) from ac_signatures where auto_ban;
\echo '--- con el baneo manual activo, se reusa (no crea otro)'
select ac_auto_ban('b6992e64-205d-4256-b140-292833443ef6', null, (select id from ac_signatures where overlay_class is not null))->>'new_ban';
\echo '--- inversa'
update bans set source = 'web' where source = 'anticheat';
-- Inversa del replanteo 174 (baneo automático del anticheat). Los baneos que ya puso siguen activos: se levantan desde la web.
-- Falla si quedan baneos con source 'anticheat' (cámbialos a 'web' antes, si hace falta).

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

select 'inversa ok', to_regprocedure('public.ac_auto_ban(uuid,bigint,uuid)') is null;
rollback;
