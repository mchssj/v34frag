-- Replanteo 167: CMLeague Anticheat para Windows de 32 bits (Kyan, 2026-11-29; docs/bitacora/2026-11-29-anticheat-32-bits).
-- ac_heartbeat es la de la 160 más update_url_x86 y update_sha256_x86, que salen de ac_config.agent_latest (url_x86 y
-- sha256_x86, opcionales: el check de la 157 ya acepta claves de más). El agente de 32 bits se actualiza solo con esos; el
-- de 64 sigue con update_url y update_sha256. Va después de la 160.
-- Inversa: docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/167_anticheat_32_bits.sql.
begin;

do $$
begin
  if to_regprocedure('public.ac_same_ip_family(text,text)') is null then raise exception 'replanteo 167: falta la 160'; end if;
end $$;

create or replace function public.ac_heartbeat(p_secret text, p_access text, p_ip text, p_version text, p_game jsonb default null,
                                               p_ts bigint default null, p_agent_sha text default null, p_hw jsonb default null) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare
  d   ac_devices%rowtype;
  s   ac_sessions%rowtype;
  c   ac_config%rowtype;
  v_cm  boolean := case when jsonb_typeof(p_game->'clientmod') = 'boolean' then (p_game->>'clientmod')::boolean end;
  v_hl2 boolean := case when jsonb_typeof(p_game->'hl2') = 'boolean' then (p_game->>'hl2')::boolean end;
  v_eac boolean := case when jsonb_typeof(p_game->'eac') = 'boolean' then (p_game->>'eac')::boolean end;
  v_eac_why text := case when p_game->>'eac_why' in ('parent', 'ini', 'service', 'denied') then p_game->>'eac_why' end;
  v_ports integer[] := case when jsonb_typeof(p_game->'ports') = 'array'
                            then (select array_agg(x.v::integer) from jsonb_array_elements_text(p_game->'ports') as x(v) where x.v ~ '^\d{1,5}$') end;
  v_ok boolean;
begin
  perform ac_require_api(p_secret);
  select * into d from ac_devices where access_hash = ac_hash(p_access) and access_expires_at > now() and revoked_at is null;
  if d.id is null then return null; end if;

  -- Firma: obligatoria con la clave registrada, o pasados 10 minutos de la vinculación.
  if p_ts is null then
    if d.public_key is not null or d.created_at < now() - interval '10 minutes' then
      return jsonb_build_object('error', 'signature_required');
    end if;
  elsif p_ts <= coalesce(d.hb_last_ts, 0) or abs(extract(epoch from now()) - p_ts) > 120 then
    return jsonb_build_object('error', 'stale_signature');
  end if;

  select * into c from ac_config where id = 1;
  v_ok := case when cardinality(c.agent_hashes) = 0 then null when p_agent_sha is null then false else p_agent_sha = any(c.agent_hashes) end;

  update ac_devices
     set last_seen_at = now(), last_ip = p_ip, agent_version = coalesce(p_version, agent_version),
         game_clientmod = v_cm, game_hl2 = v_hl2, game_reported_at = case when p_game is null then null else now() end,
         game_eac = v_eac, game_eac_why = case when v_eac then v_eac_why end,
         game_ports = v_ports, agent_sha = coalesce(p_agent_sha, agent_sha), agent_ok = v_ok, hb_last_ts = coalesce(p_ts, hb_last_ts)
   where id = d.id
   returning * into d;

  if ac_heartbeat_machine(d.id, p_hw) then return null; end if;  -- Máquina baneada: el equipo quedó revocado (la 158)

  update ac_sessions set last_contact_at = now() where device_id = d.id and status = 'open' returning * into s;
  if s.id is not null and v_ok is false then
    perform ac_flag(s.id, 'agent_modified', 3::smallint, coalesce(p_agent_sha, 'sin hash'), jsonb_build_object('agent_sha', p_agent_sha, 'version', p_version));
  end if;
  update ac_capture_requests set status = 'expired', resolved_at = now()
   where status = 'pending' and (created_at < now() - interval '5 minutes' or session_id is distinct from s.id)
     and session_id in (select id from ac_sessions where device_id = d.id);
  return jsonb_build_object(
    'session', case when s.id is null then null
      else jsonb_build_object('id', s.id, 'server_id', s.server_id, 'match_uid', s.match_uid, 'started_at', s.started_at,
                              'server_name', (select gs.name from game_servers gs where gs.id = s.server_id)) end,
    'profile', (select jsonb_build_object('nick', p.nick, 'avatar_url', coalesce(p.photo_url, pd.avatar_url), 'member_since', u.created_at)
                  from auth.users u
                  left join players p on p.user_id = u.id
                  left join profile_details pd on pd.user_id = u.id
                 where u.id = d.user_id
                 limit 1),
    'capture_min_s', c.capture_min_s, 'capture_max_s', c.capture_max_s,
    'config', c.agent_config,
    'update_version', case when c.agent_latest is not null and c.agent_latest->>'version' is distinct from p_version then c.agent_latest->>'version' end,
    'update_url', case when c.agent_latest is not null and c.agent_latest->>'version' is distinct from p_version then c.agent_latest->>'url' end,
    'update_sha256', case when c.agent_latest is not null and c.agent_latest->>'version' is distinct from p_version then c.agent_latest->>'sha256' end,
    -- (167) La versión de 32 bits: se actualiza solo con su propio .exe (agent_latest.url_x86 y sha256_x86).
    'update_url_x86', case when c.agent_latest is not null and c.agent_latest->>'version' is distinct from p_version then c.agent_latest->>'url_x86' end,
    'update_sha256_x86', case when c.agent_latest is not null and c.agent_latest->>'version' is distinct from p_version then c.agent_latest->>'sha256_x86' end,
    'requests', coalesce((select jsonb_agg(q.id) from ac_capture_requests q where q.session_id = s.id and q.status = 'pending'), '[]'::jsonb));
end $$;

notify pgrst, 'reload schema';

commit;
