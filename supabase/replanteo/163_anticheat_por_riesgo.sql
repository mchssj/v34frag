-- Replanteo 163: a quién se le exige el anticheat (plan docs/bitacora/2026-11-28-anticheat-por-riesgo).
-- Va después de la 161 (producción) y no depende de la 162 (bloqueos de KACR, de otra rama): no tocan las mismas funciones.
--   1. "Anticheat obligatorio" (mm_config.require_anticheat) sigue siendo el interruptor general. Prendido, ac_config.require_scope
--      dice a quién: all (todos, por defecto: como hasta ahora) o risk (solo las cuentas en riesgo).
--   2. En risk lo necesitan: las fichas con menos de risk_min_matches partidas (0 lo apaga), y con risk_ip_enabled las cuentas que
--      en los últimos risk_ip_days días usaron una IP exacta de una ficha o cuenta con un baneo activo, o que tienen una excepción
--      a un baneo por IP.
--   3. Dos listas a mano (ac_required_overrides): require (Siempre se le pide) y exempt (Nunca se le pide, también con all).
--      Una cuenta está en una o en la otra. Lo que expulsa siempre (AC-3, AC-4 y AC-5) no cambia para nadie.
--   4. mm_block_reason y mm_my_live (la cola) y ac_bridge_player (los servidores) usan la regla de la cuenta. A quien no lo
--      necesita, el Bridge lo deja jugar (y responde linked: true, para que no lo expulse si la base deja de responder en un mix).
--   5. Panel: estado, vista previa, las dos listas, la lista de cuentas que lo necesitan y la ficha. Solo admins.
begin;

do $$
begin
  if to_regprocedure('public.ac_server_rule(uuid)') is null then raise exception 'replanteo 163: falta la 160 (ac_server_rule)'; end if;
  if to_regclass('public.ban_ip_exceptions') is null or to_regclass('public.account_ips') is null then
    raise exception 'replanteo 163: faltan la 149 y la 150 (account_ips, ban_ip_exceptions)';
  end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'ac_config' and column_name = 'require_scope') then
    raise exception 'replanteo 163: ac_config.require_scope ya existe (¿ya se aplicó?)';
  end if;
  if current_user not in ('postgres', 'supabase_admin') then raise exception 'replanteo 163: correr como postgres o supabase_admin'; end if;
end $$;


-- =====================================================================================================
-- 1. Configuración y listas
-- =====================================================================================================
alter table public.ac_config
  add column require_scope    text    not null default 'all' check (require_scope in ('all', 'risk')),
  add column risk_min_matches integer not null default 10 check (risk_min_matches between 0 and 500),
  add column risk_ip_enabled  boolean not null default true,
  add column risk_ip_days     integer not null default 30 check (risk_ip_days between 1 and 90);
comment on column public.ac_config.require_scope is
  'Con "Anticheat obligatorio" prendido: all lo exige a todos (menos Nunca se le pide), risk solo a las cuentas en riesgo';
comment on column public.ac_config.risk_min_matches is 'risk: lo necesitan las fichas con menos de N partidas (player_overview.maps). 0: apagado';
comment on column public.ac_config.risk_ip_days is 'risk: IPs que la cuenta usó en los últimos N días, contra todas las guardadas de los baneados';

create table public.ac_required_overrides (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  kind       text not null check (kind in ('require', 'exempt')),
  note       text check (char_length(note) <= 300),
  expires_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
comment on table public.ac_required_overrides is
  'Siempre se le pide (require) y Nunca se le pide (exempt): una fila por cuenta. Vencida (expires_at pasado) no cuenta';
alter table public.ac_required_overrides enable row level security;
revoke all on public.ac_required_overrides from public, anon, authenticated;

-- =====================================================================================================
-- 2. La regla (internas)
-- =====================================================================================================
create function public.ac_try_inet(p text) returns inet language plpgsql immutable as $$
begin
  return p::inet;
exception when others then
  return null;
end $$;

-- Partidas de la ficha de la cuenta (las mismas que min_mixes del matchmaking). Sin ficha: 0.
create function public.ac_user_matches(p_user uuid) returns integer
  language sql stable security definer set search_path = public as $$
  select coalesce((select po.maps from players p join player_overview po on po.id = p.id where p.user_id = p_user limit 1), 0)::integer $$;

-- IPs que la cuenta usó en los últimos p_days días: la web, los servidores (sus SteamID) y la última del agente.
create function public.ac_user_recent_ips(p_user uuid, p_days integer) returns setof inet
  language sql stable security definer set search_path = public as $$
  select ip from account_ips where user_id = p_user and last_seen_at > now() - make_interval(days => p_days)
  union
  select pi.ip from players p join player_steam_all s on s.player_id = p.id join player_ips pi on pi.steam_id = s.steam_id
   where p.user_id = p_user and pi.last_seen_at > now() - make_interval(days => p_days)
  union
  select ac_try_inet(d.last_ip) from ac_devices d
   where d.user_id = p_user and d.last_seen_at > now() - make_interval(days => p_days) and ac_try_inet(d.last_ip) is not null $$;

-- ¿Usó en los últimos p_days días una IP que también usó otra ficha o cuenta con un baneo activo? Del lado del baneado cuentan
-- todas las IPs guardadas (account_ips guarda 90 días; player_ips, sin plazo). La IP es exacta, no un rango.
create function public.ac_user_shares_banned_ip(p_user uuid, p_days integer) returns boolean
  language sql stable security definer set search_path = public as $$
  with mine_p as (select id from players where user_id = p_user),
  mine_s as (select steam_id from player_steam_all where player_id in (select id from mine_p)),
  b as (select b.player_id, b.steam_id from bans b where b.lifted_at is null and (b.expires_at is null or b.expires_at > now())),
  bp as (select player_id from b where player_id is not null
         union select s.player_id from b join player_steam_all s on s.steam_id = b.steam_id),
  bp2 as (select player_id from bp where player_id not in (select id from mine_p)),
  bs as (select s.steam_id from bp2 join player_steam_all s using (player_id)
         union select b.steam_id from b where b.steam_id is not null and b.steam_id not in (select steam_id from mine_s)),
  bu as (select p.user_id from bp2 join players p on p.id = bp2.player_id where p.user_id is not null and p.user_id <> p_user),
  mine as (select r as ip from ac_user_recent_ips(p_user, p_days) r)
  select exists (select 1 from mine m join player_ips pi on pi.ip = m.ip join bs on bs.steam_id = pi.steam_id)
      or exists (select 1 from mine m join account_ips ai on ai.ip = m.ip join bu on bu.user_id = ai.user_id) $$;

-- ¿Tiene una excepción a un baneo por IP que sigue activo? La excepción deja entrar a alguien desde una IP baneada.
create function public.ac_user_ip_exception(p_user uuid) returns boolean
  language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from ban_ip_exceptions e
      join ban_ips bi on bi.id = e.ban_ip_id
      join bans bn on bn.id = bi.ban_id
     where bi.lifted_at is null and (bi.expires_at is null or bi.expires_at > now())
       and bn.lifted_at is null and (bn.expires_at is null or bn.expires_at > now())
       and (e.user_id = p_user or e.player_id in (select id from players where user_id = p_user))) $$;

-- La regla de una cuenta con unos valores dados (para la vista previa) o los guardados (ac_required_core).
-- No mira "Anticheat obligatorio": eso lo hacen la cola y ac_server_rule.
--   reasons: manual (Siempre se le pide), all, few_matches, banned_ip, ip_exception. list: require, exempt o null.
create function public.ac_required_eval(p_user uuid, p_scope text, p_min integer, p_ip boolean, p_days integer) returns jsonb
  language plpgsql stable security definer set search_path = public as $$
declare
  o  ac_required_overrides%rowtype;
  m  integer;
  rs text[] := '{}';
  v_req boolean;
begin
  select * into o from ac_required_overrides where user_id = p_user and (expires_at is null or expires_at > now());
  m := ac_user_matches(p_user);
  if o.kind = 'require' then rs := rs || 'manual'::text; end if;
  if p_scope = 'all' then
    rs := rs || 'all'::text;
  elsif p_scope = 'risk' then
    if coalesce(p_min, 0) > 0 and m < p_min then rs := rs || 'few_matches'::text; end if;
    if p_ip then
      if ac_user_ip_exception(p_user) then rs := rs || 'ip_exception'::text;
      elsif ac_user_shares_banned_ip(p_user, greatest(1, coalesce(p_days, 30))) then rs := rs || 'banned_ip'::text;
      end if;
    end if;
  end if;
  v_req := case when o.kind = 'require' then true
                when o.kind = 'exempt' then false
                else cardinality(rs) > 0 end;
  return jsonb_build_object('required', v_req, 'reasons', to_jsonb(rs), 'list', o.kind, 'matches', m,
    'matches_left', case when 'few_matches' = any(rs) then p_min - m end);
end $$;

create function public.ac_required_core(p_user uuid) returns jsonb
  language sql stable security definer set search_path = public as $$
  select ac_required_eval(p_user, c.require_scope, c.risk_min_matches, c.risk_ip_enabled, c.risk_ip_days) from ac_config c where c.id = 1 $$;

-- Cuentas y su última actividad (web, servidores o agente). p_days null: todas, también las que nunca entraron.
create function public.ac_active_accounts(p_days integer) returns table (user_id uuid, last_active timestamptz)
  language sql stable security definer set search_path = public as $$
  select u.id, la.t
    from auth.users u
    left join lateral (
      select max(x.t) as t from (
        select max(a.last_seen_at) as t from account_ips a where a.user_id = u.id
        union all
        select max(pi.last_seen_at) from players p join player_steam_all s on s.player_id = p.id join player_ips pi on pi.steam_id = s.steam_id
         where p.user_id = u.id
        union all
        select max(d.last_seen_at) from ac_devices d where d.user_id = u.id) x) la on true
   where p_days is null or la.t > now() - make_interval(days => p_days) $$;

-- Los números del panel con unos valores: who none, all o risk. Sobre las cuentas activas en p_active_days días.
create function public.ac_required_summary(p_who text, p_min integer, p_ip boolean, p_days integer, p_active_days integer default 30) returns jsonb
  language sql stable security definer set search_path = public as $$
  with act as (select user_id from ac_active_accounts(p_active_days)),
  ev as (select a.user_id, case when p_who = 'none' then null else ac_required_eval(a.user_id, p_who, p_min, p_ip, p_days) end as e from act a),
  req as (select * from ev where (e->>'required')::boolean)
  select jsonb_build_object(
    'active', (select count(*) from act),
    'active_days', p_active_days,
    'required', (select count(*) from req),
    'linked', (select count(*) from req where exists (select 1 from ac_devices d where d.user_id = req.user_id and d.revoked_at is null)),
    'few_matches', (select count(*) from req where e->'reasons' ? 'few_matches'),
    'banned_ip', (select count(*) from req where e->'reasons' ? 'banned_ip' or e->'reasons' ? 'ip_exception'),
    'manual', (select count(*) from req where e->'reasons' ? 'manual'),
    'require_list', (select count(*) from ac_required_overrides where kind = 'require' and (expires_at is null or expires_at > now())),
    'exempt_list', (select count(*) from ac_required_overrides where kind = 'exempt' and (expires_at is null or expires_at > now()))) $$;

-- =====================================================================================================
-- 3. La cola: mm_block_reason y mm_my_live (iguales a producción, salvo el anticheat)
-- =====================================================================================================
create or replace function public.mm_block_reason(p_user uuid) returns text
  language plpgsql stable security definer set search_path = public as $$
declare
  c mm_config%rowtype;
  p players%rowtype;
  u auth.users%rowtype;
  dev ac_devices%rowtype;
  n int;
  r jsonb;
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
  -- (replanteo 163) Solo si la cuenta lo necesita. Con pocas partidas como único motivo, cuántas le faltan; si no, sin el motivo.
  if c.require_anticheat then
    r := ac_required_core(p_user);
    if (r->>'required')::boolean then
      select * into dev from ac_devices where user_id = p_user and revoked_at is null order by last_seen_at desc nulls last limit 1;
      if dev.id is null then
        if r->'reasons' = '["few_matches"]'::jsonb then
          return format('Te faltan %s partidas para jugar sin el anticheat: hasta entonces, vincúlalo para jugar', (r->>'matches_left')::int);
        end if;
        return 'Para jugar tienes que vincular el anticheat';
      end if;
      if dev.last_seen_at is null or dev.last_seen_at < now() - interval '90 seconds' then return 'Tu anticheat no está activo'; end if;
    end if;
  end if;
  return null;
end $$;

create or replace function public.mm_my_live(p_full boolean default false) returns jsonb
  language plpgsql stable security definer set search_path = public as $$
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
  v_ac jsonb;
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
  -- (replanteo 163) required es el de la cuenta: "Anticheat obligatorio" y, si está prendido, a quién se le exige.
  if c.require_anticheat then v_ac := ac_required_core(me); end if;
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
    'anticheat', jsonb_build_object('required', coalesce((v_ac->>'required')::boolean, false),
        'matches_left', case when v_ac->'reasons' = '["few_matches"]'::jsonb then (v_ac->>'matches_left')::int end,
        'status', case
        when exists (select 1 from ac_devices d where d.user_id = me and d.revoked_at is null and d.last_seen_at > now() - interval '90 seconds') then 'ok'
        when exists (select 1 from ac_devices d where d.user_id = me and d.revoked_at is null) then 'stale' else 'no_agent' end),
    'ban', case when v_ban.until is not null then jsonb_build_object('until', v_ban.until, 'reason', v_ban.reason) end,
    'servers', jsonb_build_object(
        'total', (select count(*) from game_servers where mm_enabled and active),
        'free', (select count(*) from game_servers s where server_is_free(s.id, 'mm'))),
    'season', case when v_season_end is not null then jsonb_build_object('ends_at', v_season_end,
        'queue_closes_at', v_season_end - make_interval(mins => c.season_queue_close_minutes)) end,
    'block_reason', mm_block_reason(me));
end $$;

-- =====================================================================================================
-- 4. Bridge: igual a producción (160), salvo que a quien no lo necesita no se lo expulsa por los motivos blandos
-- =====================================================================================================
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
  -- (replanteo 163) ¿La cuenta lo necesita? Un SteamID sin cuenta, sí (no hay contra qué calcular).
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
    -- El agente llegó por IPv6 y el juego por IPv4 (o al revés): no se pueden comparar. Queda para revisar.
    if not v_family then
      perform ac_flag(v_sess, 'ip_family', 1::smallint, '', jsonb_build_object('agent_ip', d.last_ip, 'server_ip', p_ip));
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
  -- linked: el Bridge cuenta al jugador como verificado (si la base deja de responder en un mix, no lo expulsa). Quien no lo
  -- necesita también.
  return jsonb_build_object('protected', true, 'always', rule.always, 'linked', v_reason = 'ok' or not v_req, 'required', v_req,
    'reason', v_reason, 'session_id', v_sess,
    'action', case when v_reason <> 'ok' and v_force then 'kick' else 'allow' end);
end $$;

-- =====================================================================================================
-- 5. Panel (solo admins)
-- =====================================================================================================
-- El ajuste guardado y sus números. who: none ("Anticheat obligatorio" apagado), all o risk.
create function public.ac_admin_required_get() returns jsonb
  language plpgsql stable security definer set search_path = public as $$
declare c ac_config%rowtype; v_who text;
begin
  if not ac_can_review() then raise exception 'Solo un admin puede ver a quién se le exige el anticheat' using errcode = '42501'; end if;
  select * into c from ac_config where id = 1;
  v_who := case when coalesce((select require_anticheat from mm_config limit 1), false) then c.require_scope else 'none' end;
  return jsonb_build_object('who', v_who, 'scope', c.require_scope, 'min_matches', c.risk_min_matches, 'ip_enabled', c.risk_ip_enabled,
    'ip_days', c.risk_ip_days, 'summary', ac_required_summary(v_who, c.risk_min_matches, c.risk_ip_enabled, c.risk_ip_days, 30));
end $$;

-- Vista previa: los mismos números con otros valores, sin guardarlos.
create function public.ac_admin_required_preview(p_who text, p_min integer, p_ip boolean, p_days integer) returns jsonb
  language plpgsql stable security definer set search_path = public as $$
begin
  if not ac_can_review() then raise exception 'Solo un admin puede ver a quién se le exige el anticheat' using errcode = '42501'; end if;
  if p_who is null or p_who not in ('none', 'all', 'risk') then raise exception 'A quién: none, all o risk'; end if;
  if p_min is null or p_min not between 0 and 500 then raise exception 'Partidas: de 0 a 500'; end if;
  if p_days is null or p_days not between 1 and 90 then raise exception 'Días: de 1 a 90'; end if;
  return ac_required_summary(p_who, p_min, coalesce(p_ip, false), p_days, 30);
end $$;

-- Guarda a quién se le exige. none apaga "Anticheat obligatorio" (la cola y los servidores que toman salas); all y risk lo
-- prenden. El resto de los valores se guarda igual. Queda registrado.
create function public.ac_admin_set_required(p_who text, p_min integer, p_ip boolean, p_days integer) returns jsonb
  language plpgsql security definer set search_path = public as $$
begin
  if not ac_can_review() then raise exception 'Solo un admin puede cambiar a quién se le exige el anticheat' using errcode = '42501'; end if;
  if p_who is null or p_who not in ('none', 'all', 'risk') then raise exception 'A quién: none, all o risk'; end if;
  if p_min is null or p_min not between 0 and 500 then raise exception 'Partidas: de 0 a 500'; end if;
  if p_days is null or p_days not between 1 and 90 then raise exception 'Días: de 1 a 90'; end if;
  update mm_config set require_anticheat = (p_who <> 'none');
  update ac_config
     set require_scope = case when p_who = 'none' then require_scope else p_who end,
         risk_min_matches = p_min, risk_ip_enabled = coalesce(p_ip, false), risk_ip_days = p_days, updated_at = now()
   where id = 1;
  insert into ac_admin_actions (actor, action, detail)
    values (auth.uid(), 'required_scope', jsonb_build_object('who', p_who, 'min_matches', p_min, 'ip_enabled', coalesce(p_ip, false), 'ip_days', p_days));
  return ac_admin_required_get();
end $$;

-- Las cuentas: sin p_list, las que lo necesitan con lo guardado (activas en p_active_days días; null: todas); con p_list
-- (require o exempt), las de esa lista. Pagina, filtra (nick o correo, motivo, agente vinculado) y ordena (nick, matches, last_active).
create function public.ac_admin_required_accounts(p_q text default null, p_reason text default null, p_list text default null,
                                                  p_linked boolean default null, p_active_days integer default 30, p_sort text default 'nick',
                                                  p_order text default 'asc', p_limit integer default 20, p_offset integer default 0) returns jsonb
  language plpgsql stable security definer set search_path = public as $$
declare
  v_desc boolean := lower(coalesce(p_order, 'asc')) = 'desc';
  v_on boolean := coalesce((select require_anticheat from mm_config limit 1), false);
  v jsonb;
begin
  if not ac_can_review() then raise exception 'Solo un admin puede ver a quién se le exige el anticheat' using errcode = '42501'; end if;
  if p_list is not null and p_list not in ('require', 'exempt') then raise exception 'Lista: require o exempt'; end if;
  with base as (
    select a.user_id, a.last_active from ac_active_accounts(case when p_list is null then p_active_days end) a
     where p_list is null
        or exists (select 1 from ac_required_overrides o where o.user_id = a.user_id and o.kind = p_list and (o.expires_at is null or o.expires_at > now()))
  ), ev as (
    select b.*, ac_required_core(b.user_id) as e from base b
  ), r as (
    select ev.user_id, p.id as player_id, coalesce(p.nick, u.email) as nick, p.id is null as no_profile, ev.e, ev.last_active,
           o.kind as list, o.note, o.expires_at, o.created_at as list_at, coalesce(cb.nick, cbu.email) as created_by_nick,
           dv.id is not null as linked, dv.last_seen_at as agent_seen
      from ev
      join auth.users u on u.id = ev.user_id
      left join players p on p.user_id = ev.user_id
      left join ac_required_overrides o on o.user_id = ev.user_id and (o.expires_at is null or o.expires_at > now())
      left join players cb on cb.user_id = o.created_by
      left join auth.users cbu on cbu.id = o.created_by
      left join lateral (select d.id, d.last_seen_at from ac_devices d where d.user_id = ev.user_id and d.revoked_at is null
                          order by d.last_seen_at desc nulls last limit 1) dv on true
     where (p_list is not null or (v_on and (ev.e->>'required')::boolean))
       and (p_q is null or coalesce(p.nick, '') ilike '%' || p_q || '%' or u.email ilike '%' || p_q || '%')
       and (p_reason is null or ev.e->'reasons' ? p_reason)
       and (p_linked is null or (dv.id is not null) = p_linked)
  )
  select jsonb_build_object(
    'total', (select count(*) from r),
    'items', coalesce((select jsonb_agg(jsonb_build_object(
        'user_id', x.user_id, 'player_id', x.player_id, 'nick', x.nick, 'no_profile', x.no_profile,
        'required', (x.e->>'required')::boolean, 'reasons', x.e->'reasons', 'matches', (x.e->>'matches')::int,
        'matches_left', (x.e->>'matches_left')::int, 'list', x.list, 'note', x.note, 'expires_at', x.expires_at, 'list_at', x.list_at,
        'created_by', x.created_by_nick, 'linked', x.linked, 'agent_seen_at', x.agent_seen, 'last_active', x.last_active)) from (
      select * from r
       order by case when not v_desc then case p_sort when 'matches' then lpad(((r.e->>'matches')::int)::text, 6, '0')
                                                    when 'last_active' then r.last_active::text else lower(r.nick) end end asc nulls last,
                case when v_desc then case p_sort when 'matches' then lpad(((r.e->>'matches')::int)::text, 6, '0')
                                                when 'last_active' then r.last_active::text else lower(r.nick) end end desc nulls last,
                r.user_id
       limit greatest(1, least(coalesce(p_limit, 20), 100)) offset greatest(0, coalesce(p_offset, 0))) x), '[]'::jsonb))
    into v;
  return v;
end $$;

-- Poner una cuenta en Siempre se le pide (require) o Nunca se le pide (exempt). Si estaba en la otra, se mueve. Queda registrado.
create function public.ac_admin_required_set(p_user uuid, p_kind text, p_note text default null, p_expires timestamptz default null) returns jsonb
  language plpgsql security definer set search_path = public as $$
begin
  if not ac_can_review() then raise exception 'Solo un admin puede cambiar las listas del anticheat' using errcode = '42501'; end if;
  if p_kind is null or p_kind not in ('require', 'exempt') then raise exception 'Lista: require o exempt'; end if;
  if not exists (select 1 from auth.users where id = p_user) then raise exception 'No existe esa cuenta' using errcode = 'P0002'; end if;
  if p_expires is not null and p_expires <= now() then raise exception 'El vencimiento tiene que ser en el futuro'; end if;
  insert into ac_required_overrides (user_id, kind, note, expires_at, created_by)
    values (p_user, p_kind, nullif(btrim(coalesce(p_note, '')), ''), p_expires, auth.uid())
    on conflict (user_id) do update
      set kind = excluded.kind, note = excluded.note, expires_at = excluded.expires_at, created_by = excluded.created_by, created_at = now();
  insert into ac_admin_actions (actor, action, detail)
    values (auth.uid(), 'required_list', jsonb_build_object('user', p_user, 'kind', p_kind, 'expires_at', p_expires));
  return ac_required_core(p_user) || jsonb_build_object('user_id', p_user);
end $$;

-- Sacarla de la lista en la que esté. false si no estaba.
create function public.ac_admin_required_remove(p_user uuid) returns boolean
  language plpgsql security definer set search_path = public as $$
declare v_kind text;
begin
  if not ac_can_review() then raise exception 'Solo un admin puede cambiar las listas del anticheat' using errcode = '42501'; end if;
  delete from ac_required_overrides where user_id = p_user returning kind into v_kind;
  if v_kind is null then return false; end if;
  insert into ac_admin_actions (actor, action, detail) values (auth.uid(), 'required_list_remove', jsonb_build_object('user', p_user, 'kind', v_kind));
  return true;
end $$;

-- La ficha (Administración › Jugadores): si su cuenta lo necesita y por qué. Sin cuenta: has_account false.
create function public.ac_admin_required_player(p_player uuid) returns jsonb
  language plpgsql stable security definer set search_path = public as $$
declare v_user uuid; o ac_required_overrides%rowtype; e jsonb;
begin
  if not ac_can_review() then raise exception 'Solo un admin puede ver a quién se le exige el anticheat' using errcode = '42501'; end if;
  if not exists (select 1 from players where id = p_player) then raise exception 'No existe esa ficha' using errcode = 'P0002'; end if;
  select user_id into v_user from players where id = p_player;
  if v_user is null then return jsonb_build_object('has_account', false); end if;
  select * into o from ac_required_overrides where user_id = v_user and (expires_at is null or expires_at > now());
  e := ac_required_core(v_user);
  return e || jsonb_build_object(
    'has_account', true, 'user_id', v_user,
    'on', coalesce((select require_anticheat from mm_config limit 1), false),
    'required', coalesce((select require_anticheat from mm_config limit 1), false) and (e->>'required')::boolean,
    'note', o.note, 'expires_at', o.expires_at,
    'linked', exists (select 1 from ac_devices d where d.user_id = v_user and d.revoked_at is null));
end $$;

-- Buscar una cuenta para agregarla a una lista: por nick, correo o SteamID. Hasta 10.
create function public.ac_admin_required_search(p_q text) returns jsonb
  language plpgsql stable security definer set search_path = public as $$
declare v_q text := btrim(coalesce(p_q, ''));
begin
  if not ac_can_review() then raise exception 'Solo un admin puede buscar cuentas' using errcode = '42501'; end if;
  if char_length(v_q) < 2 then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(x) from (
    select jsonb_build_object('user_id', u.id, 'nick', coalesce(p.nick, u.email), 'no_profile', p.id is null,
             'matches', ac_user_matches(u.id), 'list', o.kind,
             'linked', exists (select 1 from ac_devices d where d.user_id = u.id and d.revoked_at is null)) as x
      from auth.users u
      left join players p on p.user_id = u.id
      left join ac_required_overrides o on o.user_id = u.id and (o.expires_at is null or o.expires_at > now())
     where p.nick ilike '%' || v_q || '%' or u.email ilike '%' || v_q || '%'
        or exists (select 1 from player_steam_all s where s.player_id = p.id and s.steam_id = v_q)
     order by (lower(coalesce(p.nick, '')) = lower(v_q)) desc, lower(coalesce(p.nick, u.email))
     limit 10) y), '[]'::jsonb);
end $$;

-- =====================================================================================================
-- 6. Permisos (create or replace mantiene los de mm_block_reason, mm_my_live y ac_bridge_player)
-- =====================================================================================================
revoke all on function public.ac_try_inet(text), public.ac_user_matches(uuid), public.ac_user_recent_ips(uuid, integer),
  public.ac_user_shares_banned_ip(uuid, integer), public.ac_user_ip_exception(uuid),
  public.ac_required_eval(uuid, text, integer, boolean, integer), public.ac_required_core(uuid),
  public.ac_active_accounts(integer), public.ac_required_summary(text, integer, boolean, integer, integer)
  from public, anon, authenticated;
revoke all on function public.ac_admin_required_get(), public.ac_admin_required_preview(text, integer, boolean, integer),
  public.ac_admin_set_required(text, integer, boolean, integer),
  public.ac_admin_required_accounts(text, text, text, boolean, integer, text, text, integer, integer),
  public.ac_admin_required_set(uuid, text, text, timestamptz), public.ac_admin_required_remove(uuid),
  public.ac_admin_required_player(uuid), public.ac_admin_required_search(text) from public, anon;
grant execute on function public.ac_admin_required_get(), public.ac_admin_required_preview(text, integer, boolean, integer),
  public.ac_admin_set_required(text, integer, boolean, integer),
  public.ac_admin_required_accounts(text, text, text, boolean, integer, text, text, integer, integer),
  public.ac_admin_required_set(uuid, text, text, timestamptz), public.ac_admin_required_remove(uuid),
  public.ac_admin_required_player(uuid), public.ac_admin_required_search(text) to authenticated;

notify pgrst, 'reload schema';

commit;
