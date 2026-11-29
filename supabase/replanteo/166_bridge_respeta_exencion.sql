-- Replanteo 166: ac_bridge_player vuelve a respetar a quién se le exige el anticheat (Daniel, 2026-11-28).
-- La 164 (la IP no frena, worktree v34frag-anticheat) rehízo ac_bridge_player desde la 160 y se aplicó a las 22:48 UTC,
-- después de la 163 (22:38 UTC): borró v_req y el Bridge expulsaba con AC-1 a cuentas en "Nunca se le pide" (next,
-- 2026-11-28). Esta es la de la 164 con lo de la 163: sin exigencia no expulsa (salvo hl2, agente modificado o viejo, o
-- máquina baneada) y cuenta como verificado. Va después de la 163 y de la 164. Sin inversa: volver a la 164 trae de vuelta
-- el error. Para que la IP vuelva a frenar, la reversa de la 164 (que ya sale de la 163).
begin;

do $$
begin
  if to_regprocedure('public.ac_required_core(uuid)') is null then raise exception 'replanteo 166: falta la 163'; end if;
end $$;

create or replace function public.ac_bridge_player(p_token text, p_steam text, p_ip text, p_in_mix boolean default false, p_match_uid text default null,
                                                   p_port integer default null) returns jsonb
  language plpgsql security definer set search_path = public as $$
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
  v_req    boolean := true;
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
    elsif d.agent_ok is false then v_reason := 'agent_modified';
    elsif c.agent_min_version is not null and (d.agent_version is null or ac_version_lt(d.agent_version, c.agent_min_version)) then v_reason := 'agent_outdated';
    elsif coalesce(d.game_hl2, false) then v_reason := 'hl2_detected';
    elsif d.game_reported_at is null or d.game_reported_at < now() - interval '90 seconds'
          or not coalesce(d.game_clientmod, false) then v_reason := 'game_not_seen';
    elsif coalesce(d.game_eac, false) then v_reason := 'eac_on';
    else v_reason := 'ok';
    end if;
  end if;
  -- (163) ¿La cuenta lo necesita? Un SteamID sin cuenta, sí (no hay contra qué calcular).
  if v_user is not null then v_req := coalesce((ac_required_core(v_user)->>'required')::boolean, true); end if;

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
    -- La IP ya no frena (Daniel, 2026-11-28): una distinta queda como marca leve para revisar en la web. ip_family si una es
    -- IPv6 y la otra IPv4 (no se pueden comparar), ip_mismatch si son de la misma familia y distintas (CGNAT, VPN u otra PC).
    if not v_family then
      perform ac_flag(v_sess, 'ip_family', 1::smallint, '', jsonb_build_object('agent_ip', d.last_ip, 'server_ip', p_ip));
    elsif d.last_ip is distinct from p_ip then
      perform ac_flag(v_sess, 'ip_mismatch', 1::smallint, coalesce(p_ip, ''), jsonb_build_object('agent_ip', d.last_ip, 'server_ip', p_ip));
    end if;
  else
    update ac_sessions set status = 'lost', ended_at = now(), end_reason = v_reason
     where steam_id = p_steam and server_id = v_server and status = 'open';
  end if;

  v_force := (rule.always or (rule.mixes and coalesce(p_in_mix, false)))
    and coalesce((select open_until <= now() from ac_config where id = 1), true)
    and v_req;
  if v_reason in ('hl2_detected', 'agent_modified', 'agent_outdated', 'machine_banned') then v_force := true; end if;
  -- always: el Bridge lo recuerda para AC-0, que no le pregunta a la base porque no tiene SteamID.
  -- linked: el Bridge lo cuenta como verificado (si la base deja de responder en un mix, no lo expulsa). Quien no lo necesita también.
  return jsonb_build_object('protected', true, 'always', rule.always, 'linked', v_reason = 'ok' or not v_req, 'required', v_req,
    'reason', v_reason, 'session_id', v_sess,
    'action', case when v_reason <> 'ok' and v_force then 'kick' else 'allow' end);
end $$;

notify pgrst, 'reload schema';

commit;
