-- 170: motivos de baneo (bitácora docs/bitacora/2026-12-01-reglas-de-moderacion/).
--
-- Reemplaza el texto libre del motivo por una lista corta + una descripción opcional. La web, el soporte y los
-- moderadores ven un recomendado al elegir cada código.
--   1. bans.reason_code (text, nullable, CHECK con los 11 códigos conocidos).
--   2. bans.description (text, nullable, hasta 200 caracteres): el detalle del caso concreto.
--   3. bans.reason sigue almacenando el texto público (lo que ve el jugador), compuesto por la base como
--      "<label del código>: <descripción>" o la descripción sola.
--   4. ban_reason_label(code), ban_compose_reason(code, description): helpers.
--   5. ban_insert, ban_create y ban_update aceptan los parámetros nuevos; ban_create y ban_update ya no reciben
--      p_reason (la base lo compone). csstv_ban_add (del juego) sigue sin código, con reason libre.
--   6. ban_list expone reason_code y description.
-- Los bans que ya existían quedan con reason_code = null, description = null y reason intacto.
-- Cambia la firma de ban_create y ban_update: va junto con la API y la web nuevas.
-- Inversa: docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/170_motivos_de_baneo.sql.
begin;

do $$
begin
  if exists (select 1 from information_schema.columns
              where table_schema = 'public' and table_name = 'bans' and column_name = 'reason_code') then
    raise exception 'replanteo 170: bans.reason_code ya existe';
  end if;
  if to_regprocedure('public.ban_support_count(uuid,text)') is null then
    raise exception 'replanteo 170: falta el replanteo 147 (ban_support_count de dos parámetros)';
  end if;
end $$;

-- ---------- 1. Columnas nuevas ----------

alter table public.bans add column reason_code text;
alter table public.bans add constraint bans_reason_code_check check (
  reason_code is null or reason_code in (
    'trolling', 'insults_minor', 'insults_major', 'toxicity', 'abandon',
    'no_mic', 'cheats', 'ban_evasion', 'boosting', 'doxxing_threats', 'other'));
comment on column public.bans.reason_code is
  'Motivo del dropdown. null: viejos y los que llegan por !ban del juego (replanteo 170)';

alter table public.bans add column description text
  check (description is null or char_length(description) <= 200);
comment on column public.bans.description is
  'Detalle libre del caso concreto, opcional. reason es la combinación pública con la label del código (replanteo 170)';

-- ---------- 2. Helpers ----------

create function public.ban_reason_label(p_code text) returns text
  language sql immutable set search_path = public as $$
  select case p_code
    when 'trolling'        then 'Trolear / sabotaje'
    when 'insults_minor'   then 'Insultos leves'
    when 'insults_major'   then 'Insultos graves'
    when 'toxicity'        then 'Toxicidad sostenida'
    when 'abandon'         then 'Abandono de partida'
    when 'no_mic'          then 'Sin comunicarse en competitivo'
    when 'cheats'          then 'Cheats confirmados'
    when 'ban_evasion'     then 'Evasión de ban'
    when 'boosting'        then 'Boosting / venta de cuenta'
    when 'doxxing_threats' then 'Doxxing o amenazas reales'
    when 'other'           then 'Otros'
  end
$$;
comment on function public.ban_reason_label(text) is
  'Label en español del código del motivo. Tiene que coincidir con ban-reasons.ts del frontend (replanteo 170)';

create function public.ban_compose_reason(p_code text, p_description text) returns text
  language sql immutable set search_path = public as $$
  with v as (select nullif(btrim(coalesce(p_description, '')), '') as d, ban_reason_label(p_code) as l)
  select case
    when v.l is null and v.d is null then null
    when v.l is null then v.d
    when p_code = 'other' then coalesce(v.d, v.l)
    when v.d is null then v.l
    else v.l || ': ' || v.d
  end
  from v
$$;
comment on function public.ban_compose_reason(text, text) is
  'Compone el reason público a partir del código y la descripción opcional (replanteo 170)';

-- ---------- 3. Reescritura de ban_insert ----------
-- Como en la 147, con los parámetros nuevos. Guarda reason, reason_code y description tal como vienen (quien lo
-- llama ya compuso el reason).

create or replace function public.ban_insert(
  p_player uuid, p_steam text, p_nick text, p_reason text, p_expires timestamptz, p_source text,
  p_by uuid, p_by_steam text, p_by_name text, p_server uuid,
  p_reason_code text default null, p_description text default null
) returns uuid language plpgsql security definer set search_path = public as $$
declare v_player uuid; v_steam text; v_nick text; v_id uuid; v_perm uuid;
begin
  if p_player is not null then
    select id, steam_id, nick into v_player, v_steam, v_nick from players where id = p_player;
    if v_player is null then raise exception 'No existe esa ficha'; end if;
  else
    if not coalesce(is_steam64(p_steam), false) then raise exception 'SteamID inválido'; end if;
    v_steam := p_steam;
    v_player := steam_owner(p_steam);
    select nick into v_nick from players where id = v_player;
  end if;
  v_nick := left(coalesce(nullif(btrim(p_nick), ''), v_nick,
    (select s.nick from match_player_stats s join matches m on m.id = s.match_id
      where v_steam is not null and s.steam_id = v_steam and s.nick is not null
      order by coalesce(m.played_at, s.created_at) desc limit 1)), 64);

  perform pg_advisory_xact_lock(hashtext('ban:' || coalesce(v_player::text, v_steam)));

  select id into v_perm from ban_active_target(v_player, v_steam) where expires_at is null limit 1;
  if v_perm is not null and p_source = 'server' then return v_perm; end if;
  if v_perm is not null and p_source = 'web' and not is_admin() then
    raise exception 'Ya tiene un baneo permanente: solo un admin lo puede cambiar' using errcode = '42501';
  end if;

  insert into bans (player_id, steam_id, nick, reason, reason_code, description, expires_at, source,
                    created_by, created_by_steam, created_by_name, server_id)
  values (v_player, v_steam, v_nick, btrim(p_reason), p_reason_code, nullif(btrim(coalesce(p_description, '')), ''),
          p_expires, p_source, p_by, p_by_steam, left(nullif(btrim(p_by_name), ''), 64), p_server)
  returning id into v_id;

  update bans set lifted_at = now(), lifted_by = p_by, lifted_by_steam = p_by_steam, lifted_by_name = left(nullif(btrim(p_by_name), ''), 64),
                  lift_reason = 'Reemplazado por un baneo nuevo', replaced_by = v_id
   where id in (select a.id from ban_active_target(v_player, v_steam) a where a.id <> v_id);
  return v_id;
end $$;

-- ---------- 4. ban_create y ban_update de la web ----------
-- Nueva firma: (p_player, p_steam, p_reason_code, p_description, p_expires). La base compone reason.

drop function if exists public.ban_create(uuid, text, text, timestamptz);
create function public.ban_create(
  p_player uuid, p_steam text, p_reason_code text, p_description text, p_expires timestamptz
) returns uuid
  language plpgsql security definer set search_path = public as $$
declare
  v_role text := (select role from profiles where id = auth.uid());
  v_expires timestamptz := p_expires;
  v_steam text; v_owner uuid; v_id uuid; v_reason text; v_desc text;
  a bans; b bans; s site_config;
begin
  if not is_support() then raise exception 'Solo soporte, moderadores y admins pueden banear' using errcode = '42501'; end if;
  if (p_player is null) = (p_steam is null) then raise exception 'Elegí una ficha o un SteamID, uno de los dos'; end if;
  if p_expires is null and not is_admin() then
    raise exception 'Solo un admin puede banear de forma permanente' using errcode = '42501';
  end if;
  if p_expires is not null and p_expires <= now() then raise exception 'El vencimiento tiene que ser futuro'; end if;

  if p_reason_code is not null and ban_reason_label(p_reason_code) is null then
    raise exception 'Código de motivo inválido: %', p_reason_code;
  end if;
  v_desc := nullif(btrim(coalesce(p_description, '')), '');
  if p_reason_code is null and v_desc is null then
    raise exception 'Elegí un motivo o escribí una descripción';
  end if;
  if p_reason_code = 'other' and v_desc is null then
    raise exception 'Con "Otros" la descripción es obligatoria';
  end if;
  if v_desc is not null and char_length(v_desc) > 200 then
    raise exception 'La descripción tiene hasta 200 caracteres';
  end if;
  v_reason := ban_compose_reason(p_reason_code, v_desc);
  if v_reason is null or char_length(v_reason) = 0 then raise exception 'No se pudo armar el motivo'; end if;

  -- Soporte (replanteos 117, 121 y 147): hasta los minutos de site_config, no a quien ya está baneado y hasta
  -- support_ban_max_count baneos de soporte por jugador en support_ban_window_days días.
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

  v_id := ban_insert(p_player, p_steam, null, v_reason, v_expires, 'web', auth.uid(), null, null, null,
                     p_reason_code, v_desc);
  update bans set created_by_role = case when v_role in ('support', 'moderator', 'admin') then v_role end where id = v_id
  returning * into b;
  perform support_log('ban', jsonb_build_object('ban_id', v_id, 'player_id', b.player_id, 'steam_id', b.steam_id, 'nick', b.nick,
                                                'expires_at', b.expires_at, 'reason_code', b.reason_code), b.reason);
  return v_id;
end $$;

-- Cambiar motivo/descripción/vencimiento. null en p_reason_code o p_description = no se toca. Para dejar la
-- descripción en blanco: la cadena vacía.
drop function if exists public.ban_update(uuid, text, timestamptz, boolean);
create function public.ban_update(
  p_id uuid, p_reason_code text, p_description text, p_expires timestamptz, p_permanent boolean default false
) returns void
  language plpgsql security definer set search_path = public as $$
declare
  b bans; v_support boolean := not coalesce(is_moderator(), false); v_expires timestamptz := p_expires;
  v_max int; v_touches_reason boolean; v_code text; v_desc text; v_reason text;
begin
  if not is_support() then raise exception 'Solo soporte, moderadores y admins pueden cambiar baneos' using errcode = '42501'; end if;
  select * into b from bans where id = p_id for update;
  if b.id is null then raise exception 'No existe ese baneo'; end if;
  if b.lifted_at is not null or b.expires_at <= now() then raise exception 'Solo se cambia un baneo activo'; end if;
  if b.expires_at is null and not is_admin() then
    raise exception 'Solo un admin puede cambiar un baneo permanente' using errcode = '42501';
  end if;
  if coalesce(p_permanent, false) and not is_admin() then
    raise exception 'Solo un admin puede banear de forma permanente' using errcode = '42501';
  end if;
  if coalesce(p_permanent, false) and p_expires is not null then raise exception 'Elegí un vencimiento o permanente, no los dos'; end if;
  if p_expires is not null and p_expires <= now() then raise exception 'El vencimiento tiene que ser futuro'; end if;

  v_touches_reason := p_reason_code is not null or p_description is not null;
  if v_touches_reason then
    v_code := coalesce(p_reason_code, b.reason_code);
    if v_code is not null and ban_reason_label(v_code) is null then
      raise exception 'Código de motivo inválido: %', v_code;
    end if;
    -- Cadena vacía: borrar la descripción; null: dejarla como está.
    v_desc := case
      when p_description is null then b.description
      when btrim(p_description) = '' then null
      else btrim(p_description) end;
    if v_code is null and v_desc is null then
      raise exception 'Elegí un motivo o escribí una descripción';
    end if;
    if v_code = 'other' and v_desc is null then
      raise exception 'Con "Otros" la descripción es obligatoria';
    end if;
    if v_desc is not null and char_length(v_desc) > 200 then
      raise exception 'La descripción tiene hasta 200 caracteres';
    end if;
    v_reason := ban_compose_reason(v_code, v_desc);
    if v_reason is null or char_length(v_reason) = 0 then raise exception 'No se pudo armar el motivo'; end if;
  end if;

  if not v_touches_reason and p_expires is null and not coalesce(p_permanent, false) then
    raise exception 'No hay nada que cambiar';
  end if;

  if v_support then
    if b.created_by is distinct from auth.uid() then
      raise exception 'Solo puedes cambiar los baneos que pusiste tú' using errcode = '42501';
    end if;
    if p_expires is not null then
      v_max := (select support_ban_max_minutes from site_config where id = 1);
      if p_expires > b.created_at + make_interval(mins => v_max + 1) then
        raise exception 'El soporte banea hasta % minutos desde que lo puso', v_max using errcode = '42501';
      end if;
      v_expires := least(p_expires, b.created_at + make_interval(mins => v_max));
    end if;
  end if;

  update bans set
    reason      = case when v_touches_reason then v_reason else reason end,
    reason_code = case when v_touches_reason then v_code else reason_code end,
    description = case when v_touches_reason then v_desc else description end,
    expires_at  = case when p_permanent then null else coalesce(v_expires, expires_at) end,
    updated_by  = auth.uid()
   where id = p_id
  returning * into b;
  perform support_log('ban_update', jsonb_build_object('ban_id', b.id, 'player_id', b.player_id, 'steam_id', b.steam_id, 'nick', b.nick,
                                                       'expires_at', b.expires_at, 'reason_code', b.reason_code), b.reason);
end $$;

-- ---------- 5. ban_list suma reason_code y description ----------

drop view public.ban_list;
create view public.ban_list as
select b.id, o.player_id, coalesce(p.nick, b.nick) as nick, b.steam_id, b.reason, b.reason_code, b.description,
       b.created_at, b.expires_at, b.expires_at is null as permanent,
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
comment on view public.ban_list is 'Baneos de todos los servidores, públicos (replanteos 31 y 170)';
grant select on public.ban_list to anon, authenticated;

-- ---------- 6. Permisos ----------

revoke all on function public.ban_reason_label(text), public.ban_compose_reason(text, text) from public, anon, authenticated;
grant execute on function public.ban_reason_label(text), public.ban_compose_reason(text, text) to anon, authenticated;

revoke all on function public.ban_create(uuid, text, text, text, timestamptz),
                      public.ban_update(uuid, text, text, timestamptz, boolean) from public, anon;
grant execute on function public.ban_create(uuid, text, text, text, timestamptz),
                         public.ban_update(uuid, text, text, timestamptz, boolean) to authenticated;

notify pgrst, 'reload schema';

commit;
