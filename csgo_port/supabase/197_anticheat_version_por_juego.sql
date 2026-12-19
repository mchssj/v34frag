-- 197: versión mínima del anticheat por juego (docs/bitacora/2026-12-19-anticheat-version-por-juego).
--   ac_config.agent_min_by_game: {"csgo": "0.7.3"}. Un juego que no está usa agent_min_version, la de siempre.
--   La cola no deja entrar con una versión que el servidor de ese juego va a expulsar (AC-4).
--   El latido ofrece la actualización solo a una versión menor que la publicada (antes, a cualquiera distinta).
-- No cambia ninguna mínima: eso se hace en Administración › Anticheat.

begin;

do $$ begin
  if to_regclass('public.replanteo197_respaldo') is not null then raise exception 'replanteo 197: ya se aplicó'; end if;
end $$;

create table public.replanteo197_respaldo as
  select p.proname::text as fn, pg_get_functiondef(p.oid) as def from pg_proc p
   where p.pronamespace = 'public'::regnamespace
     and p.proname in ('ac_bridge_player', 'ac_heartbeat', 'ac_admin_agent_config', 'ac_admin_set_agent_config', 'mm_block_reason', 'mm_my_live', 'mm_join');
alter table public.replanteo197_respaldo enable row level security;
revoke all on public.replanteo197_respaldo from public, anon, authenticated;

alter table public.ac_config add column agent_min_by_game jsonb not null default '{}'::jsonb
  constraint ac_config_min_by_game_objeto check (jsonb_typeof(agent_min_by_game) = 'object');

-- La mínima de un juego.
create function public.ac_min_version(p_game text) returns text
  language sql stable security definer set search_path to 'public' as
$$ select coalesce(nullif(agent_min_by_game->>p_game, ''), agent_min_version) from ac_config where id = 1 $$;

-- Si el anticheat de la cuenta está abierto con una versión que los servidores de ese juego expulsan: la mínima. Si no, null.
-- El mismo equipo y los mismos 90 segundos que ac_bridge_player.
create function public.ac_outdated(p_user uuid, p_game text) returns text
  language sql stable security definer set search_path to 'public' as
$$
  select ac_min_version(p_game)
    from (select agent_version, last_seen_at from ac_devices where user_id = p_user and revoked_at is null
           order by last_seen_at desc nulls last limit 1) d
   where d.last_seen_at >= now() - interval '90 seconds' and ac_min_version(p_game) is not null
     and (d.agent_version is null or ac_version_lt(d.agent_version, ac_min_version(p_game)))
$$;
revoke all on function public.ac_min_version(text), public.ac_outdated(uuid, text) from public, anon, authenticated;
grant execute on function public.ac_min_version(text), public.ac_outdated(uuid, text) to service_role;

do $$
declare
  cambios constant text[][] := array[
    ['ac_bridge_player', '1',
     'elsif c.agent_min_version is not null and (d.agent_version is null or ac_version_lt(d.agent_version, c.agent_min_version)) then',
     'elsif ac_min_version(v_game) is not null and (d.agent_version is null or ac_version_lt(d.agent_version, ac_min_version(v_game))) then /* (replanteo 197) la de este juego */'],
    ['ac_heartbeat', '5',
     'c.agent_latest is not null and c.agent_latest->>''version'' is distinct from p_version then',
     'c.agent_latest is not null and (p_version is null or ac_version_lt(p_version, c.agent_latest->>''version'')) then'],
    ['ac_admin_agent_config', '1',
     '''agent_min_version'', agent_min_version,',
     '''agent_min_version'', agent_min_version, ''agent_min_by_game'', agent_min_by_game,'],
    ['ac_admin_set_agent_config', '1',
     'else agent_min_version end,',
     E'else agent_min_version end,\n    agent_min_by_game = case when p ? ''agent_min_by_game'' then coalesce((select jsonb_object_agg(x.key, x.value) from jsonb_each_text(p->''agent_min_by_game'') x where x.value <> ''''), ''{}'') else agent_min_by_game end,'],
    ['mm_block_reason', '1',
     E'  if c.require_anticheat then\n',
     E'  if c.require_anticheat then\n'
     '    -- (replanteo 197) Con una versión vieja, el servidor expulsa a todos (AC-4), lo necesiten o no.\n'
     '    if ac_outdated(p_user, p_game) is not null then\n'
     '      return format(''Actualiza CMLeague Anticheat para jugar %s: hace falta la versión %s'', case p_game when ''csgo'' then ''CS:GO'' else ''CS:S v34'' end, ac_outdated(p_user, p_game));\n'
     '    end if;\n'],
    ['mm_join', '1',
     'else ''Alguien de tu grupo no puede jugar: '' || razon end;',
     'when razon like ''Actualiza CMLeague Anticheat%'' then coalesce((select nick from players where user_id = r.uid), ''Alguien de tu grupo'') || '': '' || razon else ''Alguien de tu grupo no puede jugar: '' || razon end; -- (replanteo 197) quién tiene que actualizar'],
    ['mm_my_live', '1',
     E'''status'', case\n        when exists (select 1 from ac_devices d',
     E'''outdated'', case when c.require_anticheat then (select jsonb_object_agg(j.game, ac_outdated(me, j.game)) from jsonb_object_keys(v_by) j(game) where ac_outdated(me, j.game) is not null) end, -- (replanteo 197)\n'
     '        ''status'', case\n        when exists (select 1 from ac_devices d']
  ];
  i int; d text; n int;
begin
  for i in 1 .. array_length(cambios, 1) loop
    select replace(def, E'\r', '') into strict d from public.replanteo197_respaldo where fn = cambios[i][1];
    n := (length(d) - length(replace(d, cambios[i][3], ''))) / length(cambios[i][3]);
    if n <> cambios[i][2]::int then raise exception 'replanteo 197: en % se esperaba % vez y hay %', cambios[i][1], cambios[i][2], n; end if;
    execute replace(d, cambios[i][3], cambios[i][4]);
  end loop;
end $$;

commit;
