-- Replanteo 165: frenar las VPN y los proxies desde la web (plan docs/bitacora/2026-11-28-bloqueo-vpn).
--   1. vpn_ranges y vpn_sources: los rangos de las listas públicas (X4BNet lists_vpn, iCloud Private Relay y Cloudflare
--      WARP), que baja una vez por día el timer del VPS (vpn-tick.mjs) con vpn_ranges_replace(). Si una fuente trae menos
--      de la mitad de los rangos que tenía, se deja como estaba. Nunca entran los rangos que tocan nuestras IPs.
--   2. vpn_config (una fila): mode 'marcar' (empieza así: marca y no frena) o 'frenar', y block_relays (los relevos, WARP e
--      iCloud Private Relay, se marcan pero no se frenan salvo que esté activo).
--   3. vpn_exceptions: por ficha o por cuenta, como ban_ip_exceptions. Sin sesión (al registrarse) no hay excepción.
--   4. account_ips suma vpn_category y vpn_source: la marca "usó VPN", que pone account_ip_seen() y queda aunque la
--      lista cambie después.
--   5. request_vpn_blocked() y el freno en los triggers del 149 (mm_ip_guard: cola, grupo y aceptar), con el código
--      propio V6501 que la API traduce a VPN_BLOCKED. Solo frena la fila de quien hace el pedido.
--   6. vpn_block_log: los intentos frenados, 90 días. Lo escribe la API con vpn_block_log() porque el error del trigger
--      deshace la transacción. La limpieza va en account_ip_seen(), con la de account_ips.
--   7. Admin: estado, configuración, excepciones, cuentas marcadas, intentos y números para decidir el paso a 'frenar'.
--      admin_ban_ip_candidates suma la marca (vpn) a cada IP.
-- Inversa: docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/165_bloqueo_vpn.sql.
begin;

do $$
begin
  if to_regclass('public.vpn_ranges') is not null then raise exception 'replanteo 165: ya se aplicó'; end if;
  if to_regclass('public.account_ips') is null or to_regclass('public.ban_ip_exceptions') is null then
    raise exception 'replanteo 165: faltan el 149 y el 150 (account_ips, ban_ip_exceptions)';
  end if;
  if current_user not in ('postgres', 'supabase_admin') then raise exception 'replanteo 165: correr como postgres o supabase_admin'; end if;
end $$;
do $$ begin if current_user = 'supabase_admin' then execute 'set local role postgres'; end if; end $$;

-- =====================================================================================================
-- 1. Las listas
-- =====================================================================================================
create table public.vpn_ranges (
  source     text not null,
  cidr       cidr not null,
  category   text not null check (category in ('vpn', 'datacenter', 'relevo')),
  updated_at timestamptz not null default now(),
  primary key (source, cidr)
);
-- GiST para "la IP está dentro del rango" (>>=).
create index vpn_ranges_cidr on public.vpn_ranges using gist (cidr inet_ops);
comment on table public.vpn_ranges is
  'Rangos de VPN, datacenters y relevos de privacidad, de listas públicas (replanteo 165). Los carga el timer del VPS. Solo admin';

create table public.vpn_sources (
  source     text primary key,
  category   text not null check (category in ('vpn', 'datacenter', 'relevo')),
  ranges     integer not null default 0,
  updated_at timestamptz,                  -- la última carga que cambió los rangos
  checked_at timestamptz not null default now(),
  status     text not null                 -- 'ok' o el motivo por el que se dejó como estaba
);
comment on table public.vpn_sources is 'Estado de cada fuente de vpn_ranges (replanteo 165). Solo admin';

-- Reemplaza los rangos de una fuente en una transacción. p_never: nuestras IPs y los rangos del proxy de Cloudflare;
-- un rango que los toque no entra. Con menos de la mitad de los rangos de la vez anterior no cambia nada.
create function public.vpn_ranges_replace(p_source text, p_category text, p_cidrs text[], p_never text[] default '{}')
  returns jsonb
  language plpgsql security definer set search_path = public as $$
declare v_before int; v_after int; v_never cidr[]; v_new cidr[]; v_status text := 'ok';
begin
  if p_source !~ '^[a-z0-9_]{1,40}$' then raise exception 'Fuente inválida: %', p_source using errcode = 'P0001'; end if;
  if p_category not in ('vpn', 'datacenter', 'relevo') then raise exception 'Categoría inválida: %', p_category using errcode = 'P0001'; end if;
  select coalesce(array_agg(network(x::inet)::cidr), '{}') into v_never from unnest(coalesce(p_never, '{}')) x;
  -- network(): 1.2.3.7/24 → 1.2.3.0/24 (un cidr con bits de más da error). Un rango mal escrito aborta todo.
  select coalesce(array_agg(n.c), '{}') into v_new
    from (select distinct network(x::inet)::cidr as c from unnest(coalesce(p_cidrs, '{}')) x) n
   where not exists (select 1 from unnest(v_never) v where n.c && v);
  v_after := cardinality(v_new);
  select count(*) into v_before from vpn_ranges where source = p_source;
  if v_after = 0 or v_after * 2 < v_before then
    v_status := format('sin cambios: trajo %s rangos y había %s', v_after, v_before);
  else
    delete from vpn_ranges r where r.source = p_source and not exists (select 1 from unnest(v_new) c where c = r.cidr);
    insert into vpn_ranges (source, cidr, category) select p_source, c, p_category from unnest(v_new) c
    on conflict (source, cidr) do update set category = excluded.category
      where vpn_ranges.category is distinct from excluded.category;
  end if;
  insert into vpn_sources (source, category, ranges, updated_at, checked_at, status)
  values (p_source, p_category, (select count(*) from vpn_ranges where source = p_source),
          case when v_status = 'ok' then now() end, now(), v_status)
  on conflict (source) do update set category = excluded.category, ranges = excluded.ranges, checked_at = now(),
    status = excluded.status, updated_at = coalesce(excluded.updated_at, vpn_sources.updated_at);
  return jsonb_build_object('source', p_source, 'status', v_status, 'before', v_before, 'after', v_after);
end $$;

-- La categoría y la fuente del rango donde cae la IP, o nada. Si cae en varios, gana el relevo (iCloud sale por rangos de
-- Cloudflare que otras listas marcan como VPN o datacenter), después vpn y después datacenter.
create function public.ip_vpn_match(p_ip inet) returns table (category text, source text)
  language sql stable security definer set search_path = public as $$
  select r.category, r.source from vpn_ranges r
   where p_ip is not null and r.cidr >>= p_ip
   order by case r.category when 'relevo' then 0 when 'vpn' then 1 else 2 end, masklen(r.cidr) desc
   limit 1
$$;

-- =====================================================================================================
-- 2. Configuración y excepciones
-- =====================================================================================================
create table public.vpn_config (
  id           smallint primary key default 1 check (id = 1),
  mode         text not null default 'marcar' check (mode in ('marcar', 'frenar')),
  block_relays boolean not null default false,
  updated_by   uuid references auth.users (id) on delete set null,
  updated_at   timestamptz not null default now()
);
insert into public.vpn_config (id) values (1);
comment on table public.vpn_config is
  'Freno de VPN (replanteo 165): marcar (solo marca) o frenar; block_relays frena también WARP e iCloud Private Relay. Solo admin';

create table public.vpn_exceptions (
  id         uuid primary key default gen_random_uuid(),
  player_id  uuid references public.players (id) on delete cascade,
  user_id    uuid references auth.users (id) on delete cascade,
  note       text check (char_length(note) <= 300),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check ((player_id is null) <> (user_id is null)),
  unique nulls not distinct (player_id, user_id)
);
comment on table public.vpn_exceptions is
  'Fichas o cuentas que pueden usar el matchmaking desde una VPN (replanteo 165). Solo admin';

-- Frenar: modo 'frenar', la IP en un rango (los relevos solo con block_relays) y sin excepción para ese usuario.
create function public.vpn_blocked_for(p_ip inet, p_user uuid) returns boolean
  language plpgsql stable security definer set search_path = public as $$
declare c vpn_config; m record;
begin
  select * into c from vpn_config where id = 1;
  if p_ip is null or c.mode is distinct from 'frenar' then return false; end if;
  select * into m from ip_vpn_match(p_ip);
  if m.category is null or (m.category = 'relevo' and not c.block_relays) then return false; end if;
  return not exists (
    select 1 from vpn_exceptions e
     where p_user is not null
       and (e.user_id = p_user or e.player_id in (select pl.id from players pl where pl.user_id = p_user)));
end $$;

create function public.request_vpn_blocked() returns boolean
  language sql stable security definer set search_path = public as $$
  select vpn_blocked_for(request_ip(), auth.uid())
$$;

-- =====================================================================================================
-- 3. La marca en account_ips y el registro de intentos
-- =====================================================================================================
alter table public.account_ips add column vpn_category text check (vpn_category in ('vpn', 'datacenter', 'relevo')),
                               add column vpn_source text;
create index account_ips_vpn on public.account_ips (last_seen_at) where vpn_category is not null;

create table public.vpn_block_log (
  id         bigint generated always as identity primary key,
  user_id    uuid references auth.users (id) on delete cascade,  -- null: al registrarse
  ip         inet not null,
  action     text not null check (action in ('signup', 'queue', 'party', 'accept')),
  category   text not null,
  source     text not null,
  created_at timestamptz not null default now()
);
create index vpn_block_log_created on public.vpn_block_log (created_at);
comment on table public.vpn_block_log is 'Intentos frenados por VPN (replanteo 165). 90 días. Solo admin';

-- Como en el 149, más la marca de VPN (la primera que se vio queda) y la limpieza del registro de intentos.
create or replace function public.account_ip_seen() returns void
  language plpgsql volatile security definer set search_path = public as $$
declare v_ip inet := request_ip(); v_user uuid := auth.uid(); m record;
begin
  if v_ip is null or v_user is null then return; end if;
  select * into m from ip_vpn_match(v_ip);
  insert into account_ips (user_id, ip, vpn_category, vpn_source) values (v_user, v_ip, m.category, m.source)
  on conflict (user_id, ip) do update
     set last_seen_at = now(), times = account_ips.times + 1,
         vpn_category = coalesce(account_ips.vpn_category, excluded.vpn_category),
         vpn_source = coalesce(account_ips.vpn_source, excluded.vpn_source)
   where account_ips.last_seen_at < now() - interval '1 minute';
  delete from account_ips where last_seen_at < now() - interval '90 days';
  delete from vpn_block_log where created_at < now() - interval '90 days';
end $$;

-- La API la llama al recibir V6501 (cola, grupo, aceptar) o antes de crear una cuenta (signup). Solo escribe si la
-- conexión de verdad está frenada (no se puede llenar el registro a mano) y una vez por minuto por cuenta, IP y acción.
-- Devuelve si está frenada.
create function public.vpn_block_log(p_action text) returns boolean
  language plpgsql volatile security definer set search_path = public as $$
declare v_ip inet := request_ip(); v_user uuid := auth.uid(); m record;
begin
  if p_action not in ('signup', 'queue', 'party', 'accept') then raise exception 'Acción inválida' using errcode = 'P0001'; end if;
  if not vpn_blocked_for(v_ip, v_user) then return false; end if;
  select * into m from ip_vpn_match(v_ip);
  insert into vpn_block_log (user_id, ip, action, category, source)
  select v_user, v_ip, p_action, m.category, m.source
   where not exists (select 1 from vpn_block_log l
                      where l.user_id is not distinct from v_user and l.ip = v_ip and l.action = p_action
                        and l.created_at > now() - interval '1 minute');
  return true;
end $$;

-- =====================================================================================================
-- 4. El freno en el matchmaking: el trigger del 149, con la VPN después de la IP baneada
-- =====================================================================================================
create or replace function public.mm_ip_guard() returns trigger
  language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and request_ip_banned() then
    raise exception 'No puedes buscar partida desde esta conexión. Si crees que es un error, escríbenos por Discord.'
      using errcode = 'P0001', hint = 'IP_BANNED';
  end if;
  -- Solo la fila propia: al rechazar una sala, mm_cancel_lobby vuelve a poner a los demás en la cola con la sesión de
  -- quien rechazó, y eso no se frena.
  if auth.uid() is not null and new.user_id = auth.uid() and request_vpn_blocked() then
    raise exception 'Desactiva la VPN o el proxy para buscar partida. Si crees que es un error, escríbenos por Discord.'
      using errcode = 'V6501', hint = 'VPN_BLOCKED';
  end if;
  return new;
end $$;

-- =====================================================================================================
-- 5. Admin
-- =====================================================================================================
create function public.admin_vpn_status() returns jsonb
  language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Solo un admin puede ver el freno de VPN' using errcode = '42501'; end if;
  return (select jsonb_build_object(
    'mode', c.mode, 'block_relays', c.block_relays, 'updated_at', c.updated_at,
    'updated_by_alias', (select p.tag from profiles p where p.id = c.updated_by),
    'sources', coalesce((select jsonb_agg(to_jsonb(s) order by s.source) from vpn_sources s), '[]'::jsonb))
    from vpn_config c where c.id = 1);
end $$;

create function public.admin_vpn_config_set(p_mode text, p_block_relays boolean) returns jsonb
  language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Solo un admin puede cambiar el freno de VPN' using errcode = '42501'; end if;
  if p_mode not in ('marcar', 'frenar') then raise exception 'Modo inválido: %', p_mode using errcode = 'P0001'; end if;
  update vpn_config set mode = p_mode, block_relays = coalesce(p_block_relays, false), updated_by = auth.uid(), updated_at = now()
   where id = 1;
  return admin_vpn_status();
end $$;

create function public.admin_vpn_exception_add(p_player uuid default null, p_user uuid default null, p_note text default null)
  returns uuid
  language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not is_admin() then raise exception 'Solo un admin puede cambiar las excepciones' using errcode = '42501'; end if;
  if (p_player is null) = (p_user is null) then raise exception 'Elige una ficha o una cuenta' using errcode = 'P0001'; end if;
  insert into vpn_exceptions (player_id, user_id, note, created_by) values (p_player, p_user, nullif(btrim(p_note), ''), auth.uid())
  on conflict do nothing returning id into v_id;
  if v_id is null then
    select id into v_id from vpn_exceptions where player_id is not distinct from p_player and user_id is not distinct from p_user;
  end if;
  return v_id;
end $$;

create function public.admin_vpn_exception_remove(p_id uuid) returns void
  language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Solo un admin puede cambiar las excepciones' using errcode = '42501'; end if;
  delete from vpn_exceptions where id = p_id;
  if not found then raise exception 'Esa excepción no existe' using errcode = 'P0002'; end if;
end $$;

-- Las excepciones, con el alias (de la cuenta, o de la ficha). La API pagina, filtra y ordena el resultado.
create function public.admin_vpn_exceptions()
  returns table (id uuid, player_id uuid, user_id uuid, alias text, note text, created_at timestamptz, created_by_alias text)
  language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Solo un admin puede ver las excepciones' using errcode = '42501'; end if;
  return query
    select e.id, e.player_id, e.user_id, coalesce(pu.tag, pr.tag, pl.nick), e.note, e.created_at, cb.tag
      from vpn_exceptions e
      left join players pl on pl.id = e.player_id
      left join profiles pr on pr.id = pl.user_id
      left join profiles pu on pu.id = e.user_id
      left join profiles cb on cb.id = e.created_by;
end $$;

-- Las cuentas marcadas: una fila por cuenta e IP marcada, con la ficha y si tiene excepción.
create function public.admin_vpn_accounts()
  returns table (user_id uuid, player_id uuid, alias text, ip text, category text, source text,
                 first_seen_at timestamptz, last_seen_at timestamptz, times integer, excepted boolean)
  language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Solo un admin puede ver las IPs' using errcode = '42501'; end if;
  return query
    select a.user_id, pl.id, pr.tag, host(a.ip), a.vpn_category, a.vpn_source, a.first_seen_at, a.last_seen_at, a.times,
           exists (select 1 from vpn_exceptions e where e.user_id = a.user_id or (pl.id is not null and e.player_id = pl.id))
      from account_ips a
      left join profiles pr on pr.id = a.user_id
      left join players pl on pl.user_id = a.user_id
     where a.vpn_category is not null;
end $$;

create function public.admin_vpn_block_log()
  returns table (id bigint, user_id uuid, player_id uuid, alias text, ip text, action text, category text, source text, created_at timestamptz)
  language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Solo un admin puede ver las IPs' using errcode = '42501'; end if;
  return query
    select l.id, l.user_id, pl.id, pr.tag, host(l.ip), l.action, l.category, l.source, l.created_at
      from vpn_block_log l
      left join profiles pr on pr.id = l.user_id
      left join players pl on pl.user_id = l.user_id;
end $$;

-- Para decidir el paso a 'frenar': cuántas cuentas usaron la web en 7 y 14 días, cuántas de ellas quedaron marcadas
-- en cada categoría (y cuántas de esas tienen excepción) y cuántos intentos se frenaron.
create function public.admin_vpn_stats() returns jsonb
  language plpgsql stable security definer set search_path = public as $$
declare r jsonb := '{}';
begin
  if not is_admin() then raise exception 'Solo un admin puede ver las IPs' using errcode = '42501'; end if;
  select jsonb_object_agg(d::text, jsonb_build_object(
           'accounts', (select count(distinct a.user_id) from account_ips a where a.last_seen_at > now() - make_interval(days => d)),
           'marked', coalesce((select jsonb_object_agg(x.cat, x.n) from (
                        select a.vpn_category as cat, count(distinct a.user_id) as n from account_ips a
                         where a.vpn_category is not null and a.last_seen_at > now() - make_interval(days => d)
                         group by a.vpn_category) x), '{}'::jsonb),
           'blocks', (select count(*) from vpn_block_log l where l.created_at > now() - make_interval(days => d))))
    into r from unnest(array[7, 14]) d;
  return r;
end $$;

-- Las IPs de una ficha o cuenta (149), ahora con la marca de VPN de las de la web.
drop function public.admin_ban_ip_candidates(uuid, uuid);
create function public.admin_ban_ip_candidates(p_player uuid default null, p_user uuid default null)
  returns table (ip text, sources text[], first_seen_at timestamptz, last_seen_at timestamptz, others jsonb, banned boolean, vpn text)
  language plpgsql stable security definer set search_path = public as $$
declare v_user uuid := p_user;
begin
  if not is_admin() then raise exception 'Solo un admin puede ver las IPs' using errcode = '42501'; end if;
  if v_user is null and p_player is not null then select pl.user_id into v_user from players pl where pl.id = p_player; end if;
  return query
    with mine as (
      select i.ip, 'servidor'::text as src, i.first_seen_at as f, i.last_seen_at as l, null::text as vpn
        from player_ips i join player_steam_all s on s.steam_id = i.steam_id
       where p_player is not null and s.player_id = p_player
      union all
      select a.ip, 'web', a.first_seen_at, a.last_seen_at, a.vpn_category from account_ips a where v_user is not null and a.user_id = v_user
    ), agg as (
      select m.ip, array_agg(distinct m.src order by m.src) as srcs, min(m.f) as f, max(m.l) as l, max(m.vpn) as vpn from mine m group by m.ip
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
           ip_banned(g.ip),
           -- La de la web, o la de la lista de hoy (las IPs de los servidores no se marcan al verlas).
           coalesce(g.vpn, (select m.category from ip_vpn_match(g.ip) m))
      from agg g
     order by g.l desc;
end $$;

-- =====================================================================================================
-- Permisos (sin los de por defecto de Supabase)
-- =====================================================================================================
alter table public.vpn_ranges enable row level security;
alter table public.vpn_sources enable row level security;
alter table public.vpn_config enable row level security;
alter table public.vpn_exceptions enable row level security;
alter table public.vpn_block_log enable row level security;
create policy vpn_sources_admin_read on public.vpn_sources for select to authenticated using (is_admin());
create policy vpn_config_admin_read on public.vpn_config for select to authenticated using (is_admin());
create policy vpn_exceptions_admin_read on public.vpn_exceptions for select to authenticated using (is_admin());
create policy vpn_block_log_admin_read on public.vpn_block_log for select to authenticated using (is_admin());

revoke all on table public.vpn_ranges, public.vpn_sources, public.vpn_config, public.vpn_exceptions, public.vpn_block_log
  from public, anon, authenticated, service_role;
grant select on table public.vpn_sources, public.vpn_config, public.vpn_exceptions, public.vpn_block_log to authenticated;
grant all on table public.vpn_ranges, public.vpn_sources, public.vpn_config, public.vpn_exceptions, public.vpn_block_log to service_role;

revoke all on function public.vpn_ranges_replace(text, text, text[], text[]) from public, anon, authenticated;
revoke all on function public.ip_vpn_match(inet) from public, anon, authenticated;
revoke all on function public.vpn_blocked_for(inet, uuid) from public, anon, authenticated;
revoke all on function public.request_vpn_blocked() from public, anon, authenticated;
revoke all on function public.vpn_block_log(text) from public, anon, authenticated;
revoke all on function public.admin_vpn_status() from public, anon, authenticated;
revoke all on function public.admin_vpn_config_set(text, boolean) from public, anon, authenticated;
revoke all on function public.admin_vpn_exception_add(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.admin_vpn_exception_remove(uuid) from public, anon, authenticated;
revoke all on function public.admin_vpn_exceptions() from public, anon, authenticated;
revoke all on function public.admin_vpn_accounts() from public, anon, authenticated;
revoke all on function public.admin_vpn_block_log() from public, anon, authenticated;
revoke all on function public.admin_vpn_stats() from public, anon, authenticated;
revoke all on function public.admin_ban_ip_candidates(uuid, uuid) from public, anon, authenticated;

grant execute on function public.vpn_ranges_replace(text, text, text[], text[]) to service_role;
grant execute on function public.ip_vpn_match(inet), public.vpn_blocked_for(inet, uuid) to service_role;
grant execute on function public.request_vpn_blocked() to anon, authenticated, service_role;
grant execute on function public.vpn_block_log(text) to anon, authenticated, service_role;
grant execute on function public.admin_vpn_status(), public.admin_vpn_config_set(text, boolean),
  public.admin_vpn_exception_add(uuid, uuid, text), public.admin_vpn_exception_remove(uuid), public.admin_vpn_exceptions(),
  public.admin_vpn_accounts(), public.admin_vpn_block_log(), public.admin_vpn_stats(), public.admin_ban_ip_candidates(uuid, uuid)
  to authenticated, service_role;

notify pgrst, 'reload schema';
commit;
