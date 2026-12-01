-- Inversa del replanteo 170. Vuelve ban_create, ban_update y ban_list a lo del 147 + 121 + 31.
-- No se puede volver si hay bans con reason_code no nulo (perdería datos): aborta en ese caso.
begin;

do $$
begin
  if not exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'bans' and column_name = 'reason_code') then
    raise exception 'reversa 170: ya revertido';
  end if;
  if exists (select 1 from bans where reason_code is not null or description is not null) then
    raise exception 'reversa 170: hay bans con reason_code o description: vaciá esas columnas antes';
  end if;
end $$;

drop function if exists public.ban_create(uuid, text, text, text, timestamptz);
drop function if exists public.ban_update(uuid, text, text, timestamptz, boolean);

-- ban_create como en la 147.
create function public.ban_create(p_player uuid, p_steam text, p_reason text, p_expires timestamptz) returns uuid
  language plpgsql security definer set search_path = public as $$
declare
  v_role text := (select role from profiles where id = auth.uid());
  v_expires timestamptz := p_expires;
  v_steam text; v_owner uuid; v_id uuid; a bans; b bans; s site_config;
begin
  if not is_support() then raise exception 'Solo soporte, moderadores y admins pueden banear' using errcode = '42501'; end if;
  if (p_player is null) = (p_steam is null) then raise exception 'Elegí una ficha o un SteamID, uno de los dos'; end if;
  if p_expires is null and not is_admin() then raise exception 'Solo un admin puede banear de forma permanente' using errcode = '42501'; end if;
  if p_expires is not null and p_expires <= now() then raise exception 'El vencimiento tiene que ser futuro'; end if;
  if char_length(btrim(coalesce(p_reason, ''))) not between 1 and 200 then raise exception 'El motivo es obligatorio (hasta 200 caracteres)'; end if;
  if v_role = 'support' then
    select * into s from site_config where id = 1;
    if p_expires > now() + make_interval(mins => s.support_ban_max_minutes + 1) then
      raise exception 'El soporte banea hasta % minutos', s.support_ban_max_minutes using errcode = '42501';
    end if;
    v_expires := least(p_expires, now() + make_interval(mins => s.support_ban_max_minutes));
    v_steam := ban_target_steam(p_player, p_steam);
    v_owner := coalesce(p_player, steam_owner(v_steam));
    perform pg_advisory_xact_lock(hashtext('ban_support:' || coalesce(v_owner::text, v_steam)));
    select * into a from ban_active_target(p_player, v_steam) limit 1;
    if a.id is not null then
      raise exception '%', case when a.expires_at is null then 'Ya tiene un baneo permanente'
                                else 'Ya está baneado hasta el ' || to_char(a.expires_at at time zone 'America/Argentina/Buenos_Aires', 'DD/MM HH24:MI') end
        using errcode = 'P0001';
    end if;
    if ban_support_count(p_player, v_steam) >= s.support_ban_max_count then
      raise exception 'Ya tiene % baneos de soporte en los últimos % días: pásale el caso a un moderador',
        s.support_ban_max_count, s.support_ban_window_days using errcode = 'P0001';
    end if;
  end if;
  v_id := ban_insert(p_player, p_steam, null, p_reason, v_expires, 'web', auth.uid(), null, null, null, null, null);
  update bans set created_by_role = case when v_role in ('support', 'moderator', 'admin') then v_role end where id = v_id
  returning * into b;
  perform support_log('ban', jsonb_build_object('ban_id', v_id, 'player_id', b.player_id, 'steam_id', b.steam_id, 'nick', b.nick,
                                                'expires_at', b.expires_at), b.reason);
  return v_id;
end $$;

-- ban_update como en la 121.
create function public.ban_update(p_id uuid, p_reason text, p_expires timestamptz, p_permanent boolean default false) returns void
  language plpgsql security definer set search_path = public as $$
declare b bans; v_support boolean := not coalesce(is_moderator(), false); v_expires timestamptz := p_expires; v_max int;
begin
  if not is_support() then raise exception 'Solo soporte, moderadores y admins pueden cambiar baneos' using errcode = '42501'; end if;
  select * into b from bans where id = p_id for update;
  if b.id is null then raise exception 'No existe ese baneo'; end if;
  if b.lifted_at is not null or b.expires_at <= now() then raise exception 'Solo se cambia un baneo activo'; end if;
  if b.expires_at is null and not is_admin() then raise exception 'Solo un admin puede cambiar un baneo permanente' using errcode = '42501'; end if;
  if coalesce(p_permanent, false) and not is_admin() then raise exception 'Solo un admin puede banear de forma permanente' using errcode = '42501'; end if;
  if coalesce(p_permanent, false) and p_expires is not null then raise exception 'Elegí un vencimiento o permanente, no los dos'; end if;
  if p_expires is not null and p_expires <= now() then raise exception 'El vencimiento tiene que ser futuro'; end if;
  if p_reason is not null and char_length(btrim(p_reason)) not between 1 and 200 then
    raise exception 'El motivo es obligatorio (hasta 200 caracteres)';
  end if;
  if p_reason is null and p_expires is null and not coalesce(p_permanent, false) then raise exception 'No hay nada que cambiar'; end if;
  if v_support then
    if b.created_by is distinct from auth.uid() then raise exception 'Solo puedes cambiar los baneos que pusiste tú' using errcode = '42501'; end if;
    if p_expires is not null then
      v_max := (select support_ban_max_minutes from site_config where id = 1);
      if p_expires > b.created_at + make_interval(mins => v_max + 1) then
        raise exception 'El soporte banea hasta % minutos desde que lo puso', v_max using errcode = '42501';
      end if;
      v_expires := least(p_expires, b.created_at + make_interval(mins => v_max));
    end if;
  end if;
  update bans set reason = coalesce(btrim(p_reason), reason),
                  expires_at = case when p_permanent then null else coalesce(v_expires, expires_at) end,
                  updated_by = auth.uid()
   where id = p_id
  returning * into b;
  perform support_log('ban_update', jsonb_build_object('ban_id', b.id, 'player_id', b.player_id, 'steam_id', b.steam_id, 'nick', b.nick,
                                                       'expires_at', b.expires_at), b.reason);
end $$;

-- ban_insert queda con los parámetros extra con default null: no hace falta rehacerlo.

drop view public.ban_list;
create view public.ban_list as
select b.id, o.player_id, coalesce(p.nick, b.nick) as nick, b.steam_id, b.reason, b.created_at, b.expires_at,
       b.expires_at is null as permanent,
       case when b.lifted_at is not null then 'lifted'
            when b.expires_at is not null and b.expires_at <= now() then 'expired'
            else 'active' end as status,
       b.source, b.server_id, g.name as server_name,
       b.created_by, pc.tag as created_by_alias, b.created_by_name,
       b.updated_at, b.lifted_at, b.lift_reason, b.lifted_by, pl.tag as lifted_by_alias, b.lifted_by_name, b.replaced_by,
       search_norm(concat_ws(' ', coalesce(p.nick, b.nick), b.reason, case when o.player_id is null then b.steam_id end)) as search,
       search_norm(concat_ws(' ', coalesce(p.nick, b.nick), b.reason, b.steam_id)) as search_all
  from bans b
  cross join lateral (select ban_owner(b.player_id, b.steam_id) as player_id) o
  left join players p on p.id = o.player_id
  left join game_servers g on g.id = b.server_id
  left join profiles pc on pc.id = b.created_by
  left join profiles pl on pl.id = b.lifted_by;
grant select on public.ban_list to anon, authenticated;

alter table public.bans drop constraint bans_reason_code_check;
alter table public.bans drop column reason_code;
alter table public.bans drop column description;

drop function if exists public.ban_compose_reason(text, text);
drop function if exists public.ban_reason_label(text);

revoke all on function public.ban_create(uuid, text, text, timestamptz),
                      public.ban_update(uuid, text, timestamptz, boolean) from public, anon;
grant execute on function public.ban_create(uuid, text, text, timestamptz),
                         public.ban_update(uuid, text, timestamptz, boolean) to authenticated;

notify pgrst, 'reload schema';

commit;
