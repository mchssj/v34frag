-- Inversa de supabase/replanteo/163_anticheat_por_riesgo.sql. Deja mm_block_reason, mm_my_live y ac_bridge_player como estaban
-- en producción antes de la 163 (copiadas de producción el 2026-11-28) y borra lo nuevo. "Anticheat obligatorio" queda como esté.
begin;


CREATE OR REPLACE FUNCTION public.mm_block_reason(p_user uuid)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  c mm_config%rowtype;
  p players%rowtype;
  u auth.users%rowtype;
  dev ac_devices%rowtype;
  n int;
begin
  select * into c from mm_config;
  select * into p from players where user_id = p_user;
  -- Sin ficha también: mm_join se la crea con el alias y el !claim la une con la vieja si la hay (replanteo 52).
  -- Sin SteamID también: se vincula con !claim al entrar al servidor de su primera sala (replanteo 49).
  select * into u from auth.users where id = p_user;
  if u.email_confirmed_at is null then return 'Confirmá tu correo para jugar'; end if;
  if exists (select 1 from mm_penalties where user_id = p_user and until > now()) then return 'Tenés una sanción vigente'; end if;
  if exists (select 1 from mm_bans where user_id = p_user and until > now()) then return 'Estás excluido del matchmaking'; end if;
  if exists (select 1 from bans b where b.lifted_at is null and (b.expires_at is null or b.expires_at > now())
              and (b.player_id = p.id or b.steam_id = p.steam_id)) then return 'Tenés un baneo activo en los servidores'; end if;
  if c.min_mixes > 0 then
    n := coalesce((select maps from player_overview where id = p.id), 0);
    if n < c.min_mixes then return format('Te faltan %s mixes para jugar matchmaking', c.min_mixes - n); end if;
  end if;
  if u.created_at > now() - make_interval(days => c.min_account_days) then
    return 'Tu cuenta es muy nueva para jugar matchmaking';
  end if;
  if c.require_anticheat then
    select * into dev from ac_devices where user_id = p_user and revoked_at is null order by last_seen_at desc nulls last limit 1;
    if dev.id is null then return 'Para jugar tenés que vincular el anticheat'; end if;
    if dev.last_seen_at is null or dev.last_seen_at < now() - interval '90 seconds' then return 'Tu anticheat no está activo'; end if;
  end if;
  return null;
end $function$
;

CREATE OR REPLACE FUNCTION public.mm_my_live(p_full boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  me uuid := auth.uid();
  c mm_config%rowtype;
  q mm_queue%rowtype;
  v_party uuid;
  v_lobby uuid;
  v_ban record;
  v_season_end timestamptz;
  v_lobby_json jsonb;
  v_last uuid;
begin
  if me is null then raise exception 'Tenés que iniciar sesión' using errcode = '42501'; end if;
  select * into c from mm_config;
  select * into q from mm_queue where user_id = me;
  select party_id into v_party from mm_party_members where user_id = me;
  -- Sala abierta, o la que terminó en la última hora: el resumen sigue a la vista.
  -- (replanteo 60) `lobby` es la sala abierta; la última terminada va en `last_lobby_ref` (la pestaña "Tu última partida").
  -- Con p_full (mm_my_state, la web ya desplegada) `lobby` sigue como antes: la abierta o la terminada en la última hora.
  v_lobby := mm_active_lobby(me);
  v_last := (select l.id from mm_lobby_players lp join mm_lobbies l on l.id = lp.lobby_id
     where lp.user_id = me and l.status = 'finished' order by l.ended_at desc limit 1);
  if p_full and v_lobby is null then
    v_lobby := (select id from mm_lobbies where id = v_last and ended_at > now() - interval '1 hour');
  end if;
  select until, reason into v_ban from mm_bans where user_id = me and until > now() order by until desc limit 1;
  select ends_at into v_season_end from seasons where status = 'active' and ends_at < now() + interval '1 hour' limit 1;
  v_lobby_json := mm_lobby_json(v_lobby, me);
  if not p_full then v_lobby_json := v_lobby_json #- '{match,stats}'; end if;
  return jsonb_build_object(
    'open', c.open,
    'queue_size', (select count(*) from mm_queue),
    'active_players', (select count(distinct x.user_id) from (select user_id from mm_queue union all select lp.user_id from mm_lobby_players lp join mm_lobbies l on l.id = lp.lobby_id where l.status not in ('finished', 'cancelled')) x),
    'live_matches', (select count(*) from mm_lobbies where status = 'live'),
    'queue', case when q.user_id is not null then jsonb_build_object('mode', q.mode, 'region', q.region, 'joined_at', q.joined_at,
        'position', (select count(*) + 1 from mm_queue o where o.mode = q.mode and o.joined_at < q.joined_at),
        'elo_window', mm_elo_window(extract(epoch from now() - q.joined_at)),
        'eta_s', (select round(extract(epoch from avg(left_at - joined_at))) from mm_queue_log where mode = q.mode and outcome = 'matched' and left_at > now() - interval '7 days')) end,
    'lobby', v_lobby_json,
    -- (replanteo 115) Solo la referencia: la sala se pide aparte (mm_my_last_lobby) cuando cambia rev.
    'last_lobby_ref', case when v_last is not null then jsonb_build_object('id', v_last, 'rev', mm_lobby_rev(v_last, me)) end,
    'party', case when v_party is not null then jsonb_build_object('id', v_party, 'max_size', c.max_party_size,
        'members', (select jsonb_agg(jsonb_build_object('player_id', p.id, 'nick', p.nick, 'photo_url', mm_player_photo(p.id), 'level', elo_level(mm_player_elo(p.id)), 'elo', mm_player_elo(p.id),
                       'is_me', pm.user_id = me, 'is_leader', pm.user_id = pa.leader_id) order by pm.joined_at)
                      from mm_party_members pm join players p on p.user_id = pm.user_id join mm_parties pa on pa.id = pm.party_id where pm.party_id = v_party),
        'pending', (select jsonb_build_object('to_nick', p.nick, 'expires_at', i.expires_at) from mm_party_invites i join players p on p.user_id = i.to_user
                     where i.party_id = v_party and i.status = 'pending' and i.expires_at > now() limit 1)) end,
    'invites', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'expires_at', i.expires_at,
          'from', jsonb_build_object('player_id', p.id, 'nick', p.nick, 'level', elo_level(mm_player_elo(p.id)), 'elo', mm_player_elo(p.id)))), '[]')
        from mm_party_invites i join players p on p.user_id = i.from_user where i.to_user = me and i.status = 'pending' and i.expires_at > now()),
    'queue_dropped_at', (select l.left_at from mm_queue_log l where l.user_id = me and not exists (select 1 from mm_queue where user_id = me)
        and l.id = (select max(id) from mm_queue_log where user_id = me) and l.outcome = 'disconnected' and l.left_at > now() - interval '10 minutes'),
    'penalty', (select jsonb_build_object('until', until, 'level', level) from mm_penalties where user_id = me and until > now()),
    'queue_activity', jsonb_build_object(
        'modes', (select coalesce(jsonb_agg(jsonb_build_object('mode', s.mode, 'searching', n.c, 'missing', g.players_per_team * 2 - n.c % (g.players_per_team * 2)) order by s.position), '[]')
                    from mm_mode_settings s join game_modes g on g.code = s.mode cross join lateral (select count(*)::int c from mm_queue q2 where q2.mode = s.mode) n where s.enabled),
        'levels', jsonb_build_array(
          jsonb_build_object('label', 'Nivel 1 a 3', 'count', (select count(*) from mm_queue where elo_level(elo) between 1 and 3)),
          jsonb_build_object('label', 'Nivel 4 a 7', 'count', (select count(*) from mm_queue where elo_level(elo) between 4 and 7)),
          jsonb_build_object('label', 'Nivel 8 a 10', 'count', (select count(*) from mm_queue where elo_level(elo) >= 8))),
        'players', (select coalesce(jsonb_agg(jsonb_build_object('player_id', x.id, 'nick', x.nick, 'level', elo_level(x.elo), 'mode', x.mode) order by x.joined_at), '[]')
                      from (select p.id, p.nick, q3.elo, q3.mode, q3.joined_at from mm_queue q3 join players p on p.id = q3.player_id order by q3.joined_at limit 50) x)),
    'anticheat', jsonb_build_object('required', c.require_anticheat, 'status', case
        when exists (select 1 from ac_devices d where d.user_id = me and d.revoked_at is null and d.last_seen_at > now() - interval '90 seconds') then 'ok'
        when exists (select 1 from ac_devices d where d.user_id = me and d.revoked_at is null) then 'stale' else 'no_agent' end),
    'ban', case when v_ban.until is not null then jsonb_build_object('until', v_ban.until, 'reason', v_ban.reason) end,
    'servers', jsonb_build_object(
        'total', (select count(*) from game_servers where mm_enabled and active),
        'free', (select count(*) from game_servers s where server_is_free(s.id, 'mm'))),
    'season', case when v_season_end is not null then jsonb_build_object('ends_at', v_season_end,
        'queue_closes_at', v_season_end - make_interval(mins => c.season_queue_close_minutes)) end,
    'block_reason', mm_block_reason(me));
end $function$
;

CREATE OR REPLACE FUNCTION public.ac_bridge_player(p_token text, p_steam text, p_ip text, p_in_mix boolean DEFAULT false, p_match_uid text DEFAULT NULL::text, p_port integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_server uuid := csstv_auth(p_token);
  rule     record;
  c        ac_config%rowtype;
  v_player uuid;
  v_user   uuid;
  d        ac_devices%rowtype;
  v_reason text;
  v_sess   uuid;
  v_force  boolean;
  v_family boolean := true;
begin
  if not is_steam64(p_steam) then raise exception 'SteamID inválido'; end if;
  select * into rule from ac_server_rule(v_server);  -- La del matchmaking si el servidor toma salas
  if not rule.protected then
    return jsonb_build_object('protected', false, 'always', false, 'action', 'allow');
  end if;
  select * into c from ac_config where id = 1;

  v_player := steam_owner(p_steam);
  select user_id into v_user from players where id = v_player;
  if v_user is null then
    v_reason := 'no_profile';
  elsif exists (select 1 from ac_devices x where x.user_id = v_user and ac_device_machine_banned(x.id)) then
    v_reason := 'machine_banned';
  else
    select * into d from ac_devices where user_id = v_user and revoked_at is null order by last_seen_at desc nulls last limit 1;
    v_family := d.id is null or ac_same_ip_family(d.last_ip, p_ip);
    if d.id is null then v_reason := 'no_agent';
    elsif d.last_seen_at is null or d.last_seen_at < now() - interval '90 seconds' then v_reason := 'agent_stale';
    elsif v_family and d.last_ip is distinct from p_ip then v_reason := 'ip_mismatch';
    elsif d.agent_ok is false then v_reason := 'agent_modified';
    elsif c.agent_min_version is not null and (d.agent_version is null or ac_version_lt(d.agent_version, c.agent_min_version)) then v_reason := 'agent_outdated';
    elsif coalesce(d.game_hl2, false) then v_reason := 'hl2_detected';
    elsif d.game_reported_at is null or d.game_reported_at < now() - interval '90 seconds'
          or not coalesce(d.game_clientmod, false) then v_reason := 'game_not_seen';
    elsif coalesce(d.game_eac, false) then v_reason := 'eac_on';
    else v_reason := 'ok';
    end if;
  end if;

  if v_reason = 'ok' then
    update ac_sessions set status = 'closed', ended_at = now(), end_reason = 'moved'
     where device_id = d.id and status = 'open' and server_id <> v_server;
    insert into ac_sessions (device_id, user_id, player_id, steam_id, server_id, match_uid)
      values (d.id, v_user, v_player, p_steam, v_server, p_match_uid)
      on conflict (steam_id, server_id) where status = 'open'
      do update set device_id = excluded.device_id, last_contact_at = now(),
                    match_uid = coalesce(excluded.match_uid, ac_sessions.match_uid)
      returning id into v_sess;
    -- Indicio leve de otra PC: el puerto que ve el servidor no es ninguno de los del juego. Con NAT puede cambiar.
    if p_port is not null and cardinality(d.game_ports) > 0 and not (p_port = any(d.game_ports)) then
      perform ac_flag(v_sess, 'port_mismatch', 1::smallint, p_port::text, jsonb_build_object('server_port', p_port, 'game_ports', to_jsonb(d.game_ports)));
    end if;
    -- El agente llegó por IPv6 y el juego por IPv4 (o al revés): no se pueden comparar. Queda para revisar.
    if not v_family then
      perform ac_flag(v_sess, 'ip_family', 1::smallint, '', jsonb_build_object('agent_ip', d.last_ip, 'server_ip', p_ip));
    end if;
  else
    update ac_sessions set status = 'lost', ended_at = now(), end_reason = v_reason
     where steam_id = p_steam and server_id = v_server and status = 'open';
  end if;

  v_force := (rule.always or (rule.mixes and coalesce(p_in_mix, false)))
    and coalesce((select open_until <= now() from ac_config where id = 1), true);
  if v_reason in ('hl2_detected', 'agent_modified', 'agent_outdated', 'machine_banned') then v_force := true; end if;
  -- always: el Bridge lo recuerda para AC-0, que no le pregunta a la base porque no tiene SteamID.
  return jsonb_build_object('protected', true, 'always', rule.always, 'linked', v_reason = 'ok', 'reason', v_reason, 'session_id', v_sess,
    'action', case when v_reason <> 'ok' and v_force then 'kick' else 'allow' end);
end $function$
;

drop function public.ac_admin_required_search(text);
drop function public.ac_admin_required_player(uuid);
drop function public.ac_admin_required_remove(uuid);
drop function public.ac_admin_required_set(uuid, text, text, timestamptz);
drop function public.ac_admin_required_accounts(text, text, text, boolean, integer, text, text, integer, integer);
drop function public.ac_admin_set_required(text, integer, boolean, integer);
drop function public.ac_admin_required_preview(text, integer, boolean, integer);
drop function public.ac_admin_required_get();
drop function public.ac_required_summary(text, integer, boolean, integer, integer);
drop function public.ac_active_accounts(integer);
drop function public.ac_required_core(uuid);
drop function public.ac_required_eval(uuid, text, integer, boolean, integer);
drop function public.ac_user_ip_exception(uuid);
drop function public.ac_user_shares_banned_ip(uuid, integer);
drop function public.ac_user_recent_ips(uuid, integer);
drop function public.ac_user_matches(uuid);
drop function public.ac_try_inet(text);
drop table public.ac_required_overrides;
alter table public.ac_config drop column require_scope, drop column risk_min_matches, drop column risk_ip_enabled, drop column risk_ip_days;

notify pgrst, 'reload schema';

commit;
