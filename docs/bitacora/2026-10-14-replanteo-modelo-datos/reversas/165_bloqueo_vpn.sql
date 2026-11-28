-- Inversa del replanteo 165 (frenar las VPN y los proxies desde la web). Vuelve a las funciones del 149 y borra lo del 165,
-- con la marca de VPN de account_ips y el registro de intentos.
begin;

do $$
begin
  if to_regclass('public.vpn_ranges') is null then raise exception 'reversa 165: el 165 no está aplicado'; end if;
  if current_user not in ('postgres', 'supabase_admin') then raise exception 'reversa 165: correr como postgres o supabase_admin'; end if;
end $$;
do $$ begin if current_user = 'supabase_admin' then execute 'set local role postgres'; end if; end $$;

create or replace function public.mm_ip_guard() returns trigger
  language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and request_ip_banned() then
    raise exception 'No puedes buscar partida desde esta conexión. Si crees que es un error, escríbenos por Discord.'
      using errcode = 'P0001', hint = 'IP_BANNED';
  end if;
  return new;
end $$;

create or replace function public.account_ip_seen() returns void
  language plpgsql volatile security definer set search_path = public as $$
declare v_ip inet := request_ip(); v_user uuid := auth.uid();
begin
  if v_ip is null or v_user is null then return; end if;
  insert into account_ips (user_id, ip) values (v_user, v_ip)
  on conflict (user_id, ip) do update
     set last_seen_at = now(), times = account_ips.times + 1
   where account_ips.last_seen_at < now() - interval '1 minute';
  delete from account_ips where last_seen_at < now() - interval '90 days';
end $$;

drop function public.admin_ban_ip_candidates(uuid, uuid);
create function public.admin_ban_ip_candidates(p_player uuid default null, p_user uuid default null)
  returns table (ip text, sources text[], first_seen_at timestamptz, last_seen_at timestamptz, others jsonb, banned boolean)
  language plpgsql stable security definer set search_path = public as $$
declare v_user uuid := p_user;
begin
  if not is_admin() then raise exception 'Solo un admin puede ver las IPs' using errcode = '42501'; end if;
  if v_user is null and p_player is not null then select pl.user_id into v_user from players pl where pl.id = p_player; end if;
  return query
    with mine as (
      select i.ip, 'servidor'::text as src, i.first_seen_at as f, i.last_seen_at as l
        from player_ips i join player_steam_all s on s.steam_id = i.steam_id
       where p_player is not null and s.player_id = p_player
      union all
      select a.ip, 'web', a.first_seen_at, a.last_seen_at from account_ips a where v_user is not null and a.user_id = v_user
    ), agg as (
      select m.ip, array_agg(distinct m.src order by m.src) as srcs, min(m.f) as f, max(m.l) as l from mine m group by m.ip
    )
    select host(g.ip), g.srcs, g.f, g.l,
           coalesce((select jsonb_agg(distinct jsonb_build_object('player_id', o.pid, 'alias', o.alias))
                       from (select s2.player_id as pid, coalesce(pr.tag, pl.nick) as alias
                               from player_ips j
                               join player_steam_all s2 on s2.steam_id = j.steam_id
                               join players pl on pl.id = s2.player_id
                               left join profiles pr on pr.id = pl.user_id
                              where j.ip = g.ip and s2.player_id is distinct from p_player
                             union
                             select pl.id, pr.tag
                               from account_ips a2
                               join profiles pr on pr.id = a2.user_id
                               left join players pl on pl.user_id = a2.user_id
                              where a2.ip = g.ip and a2.user_id is distinct from v_user) o), '[]'::jsonb),
           ip_banned(g.ip)
      from agg g
     order by g.l desc;
end $$;
revoke all on function public.admin_ban_ip_candidates(uuid, uuid) from public, anon, authenticated;
grant execute on function public.admin_ban_ip_candidates(uuid, uuid) to authenticated, service_role;

drop function public.admin_vpn_stats();
drop function public.admin_vpn_block_log();
drop function public.admin_vpn_accounts();
drop function public.admin_vpn_exceptions();
drop function public.admin_vpn_exception_remove(uuid);
drop function public.admin_vpn_exception_add(uuid, uuid, text);
drop function public.admin_vpn_config_set(text, boolean);
drop function public.admin_vpn_status();
drop function public.vpn_block_log(text);
drop function public.request_vpn_blocked();
drop function public.vpn_blocked_for(inet, uuid);
drop function public.ip_vpn_match(inet);
drop function public.vpn_ranges_replace(text, text, text[], text[]);
drop table public.vpn_block_log;
drop table public.vpn_exceptions;
drop table public.vpn_config;
drop table public.vpn_sources;
drop table public.vpn_ranges;
drop index public.account_ips_vpn;
alter table public.account_ips drop column vpn_category, drop column vpn_source;

notify pgrst, 'reload schema';
commit;
