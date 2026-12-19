-- 193: las ofertas de la tienda de CS:GO (docs/bitacora/2026-12-19-csgo-ofertas, Daniel 2026-12-19). Va después del 192.
-- 15 artículos al azar con un descuento de 10 a 40 % cada uno, que cambian cada 2 días a las 00:00 de Argentina. De 0 a 5 son
-- stickers; el resto, cuchillos, guantes y skins. Nada de la tanda anterior se repite.
-- La tanda se guarda en shop_deals: la crea shop_deals_tick() (season:tick, cada 10 minutos), con una de adelanto.
-- shop_catalog da el precio con descuento en price, vip_points_price y vip_price (la web de antes ya lo muestra) y suma los de
-- siempre. shop_buy cobra ese precio y, con p_expected, no cobra más de lo que se vio (V9301).
-- Respaldo en replanteo193_respaldo, para la inversa (reversas/193_ofertas.sql).

begin;

do $$ begin
  if to_regclass('public.replanteo193_respaldo') is not null then raise exception 'replanteo 193: ya se aplicó'; end if;
  if to_regclass('public.replanteo192_respaldo') is null then raise exception 'replanteo 193: falta el 192'; end if;
end $$;

create table public.replanteo193_respaldo (
  orden int generated always as identity primary key, firma text not null unique, def text not null);
alter table public.replanteo193_respaldo enable row level security;
revoke all on public.replanteo193_respaldo from public, anon, authenticated;

create or replace function pg_temp.cambiar(d text, cambios text[][]) returns text language plpgsql as $$
declare i int; a text;
begin
  d := replace(d, E'\r', '');
  for i in 1 .. array_length(cambios, 1) loop
    a := replace(cambios[i][1], E'\r', '');
    if position(a in d) = 0 then raise exception 'replanteo 193: no se encontró: %', left(a, 120); end if;
    d := replace(d, a, replace(cambios[i][2], E'\r', ''));
  end loop;
  return d;
end $$;

-- 1. Las tandas. Sin permisos para la web: la vigente se ve por shop_catalog, y la siguiente no la ve nadie.
create table public.shop_deals (
  starts_at timestamptz not null,
  ends_at   timestamptz not null check (ends_at > starts_at),
  item_id   text not null references public.shop_items(id) on update cascade on delete cascade,
  pct       smallint not null check (pct between 1 and 99),
  primary key (starts_at, item_id));
create index shop_deals_item on public.shop_deals (item_id);
alter table public.shop_deals enable row level security;
revoke all on public.shop_deals from public, anon, authenticated;
comment on table public.shop_deals is 'Ofertas de la tienda de CS:GO, por tanda de 2 días (replanteo 193)';

-- 2. El sorteo. Crea la tanda actual y la siguiente si faltan; llamarla de nuevo no cambia nada. p_now, solo para probar.
create function public.shop_deals_tick(p_now timestamptz default now()) returns jsonb
  language plpgsql security definer set search_path to 'public' as $$
declare
  c_items constant int := 15;
  c_stickers constant int := 5;
  c_min constant int := 10;
  c_max constant int := 40;
  c_days constant int := 2;
  tz constant text := 'America/Argentina/Buenos_Aires';
  v_day date; v_from timestamptz; v_to timestamptz; v_stickers int; v_made int := 0;
begin
  perform pg_advisory_xact_lock(hashtext('shop_deals'));
  for k in 0 .. 1 loop
    v_day := date '2026-01-01' + (floor(((p_now at time zone tz)::date - date '2026-01-01')::numeric / c_days)::int + k) * c_days;
    v_from := v_day::timestamp at time zone tz;
    v_to := (v_day + c_days)::timestamp at time zone tz;
    continue when exists (select 1 from shop_deals where starts_at = v_from);
    v_stickers := floor(random() * (c_stickers + 1))::int;
    insert into shop_deals (starts_at, ends_at, item_id, pct)
    with sale as materialized (
      select i.id, i.kind = 'weapon_sticker' as sticker, random() as r
        from shop_items i
       where i.game = 'csgo' and i.active and not i.vip_reward
         and (case when i.vip_only then i.vip_price else i.price end) > 0
         -- Ni lo de la tanda anterior ni, si ya está sorteada, lo de la siguiente.
         and not exists (select 1 from shop_deals d where d.item_id = i.id and (d.ends_at = v_from or d.starts_at = v_to))),
    picked as (
      (select id from sale where sticker order by r limit v_stickers)
      union all
      (select id from sale where not sticker order by r limit c_items - v_stickers))
    select v_from, v_to, id, c_min + floor(random() * (c_max - c_min + 1))::int from picked;
    v_made := v_made + 1;
  end loop;
  return jsonb_build_object('created', v_made);
end $$;
revoke all on function public.shop_deals_tick(timestamptz) from public, anon, authenticated;
grant execute on function public.shop_deals_tick(timestamptz) to service_role;

-- 3. El catálogo. Las columnas nuevas van al final: el orden de las de antes no es el mismo en todas las bases.
insert into public.replanteo193_respaldo (firma, def)
  select 'vista', pg_get_viewdef('public.shop_catalog'::regclass, true);
do $$
declare d text;
begin
  d := pg_temp.cambiar(pg_get_viewdef('public.shop_catalog'::regclass, true), array[
    [E'            ELSE i.price\n        END AS price',
     E'            WHEN d.pct IS NOT NULL THEN greatest(1, round(i.price * (100 - d.pct) / 100.0)::integer)\n            ELSE i.price\n        END AS price'],
    [E'    i.vip_price,\n',
     E'    CASE WHEN d.pct IS NULL THEN i.vip_price ELSE greatest(1, round(i.vip_price * (100 - d.pct) / 100.0)::integer) END AS vip_price,\n'],
    [E'    i.vip_points_price,\n',
     E'    CASE WHEN d.pct IS NULL THEN i.vip_points_price ELSE greatest(1, round(i.vip_points_price * (100 - d.pct) / 100.0)::integer) END AS vip_points_price,\n'],
    [E'\n   FROM shop_items i\n',
     E',\n    i.vip_price AS base_vip_price,\n    i.vip_points_price AS base_vip_points_price,\n    d.pct AS deal_pct,\n    d.ends_at AS deal_ends\n   FROM shop_items i\n'],
    [E'\n  WHERE i.active',
     E'\n     LEFT JOIN shop_deals d ON d.item_id = i.id AND d.starts_at <= now() AND d.ends_at > now()\n  WHERE i.active']]);
  execute 'create or replace view public.shop_catalog as ' || d;
end $$;

-- 4. Comprar. Con un parámetro más la función es otra: se crea, se le dan los permisos y se borra la de antes.
insert into public.replanteo193_respaldo (firma, def)
  select 'shop_buy', pg_get_functiondef('public.shop_buy(text)'::regprocedure);
do $$
declare d text := pg_get_functiondef('public.shop_buy(text)'::regprocedure);
begin
  execute 'drop function public.shop_buy(text)';
  execute pg_temp.cambiar(d, array[
    ['public.shop_buy(p_item text)', 'public.shop_buy(p_item text, p_expected integer DEFAULT NULL::integer)'],
    ['    if i.game is not null then  -- (replanteo 179)',
     '    if i.game is not null then
      select vip_price into v_price from shop_catalog where id = p_item; -- (replanteo 193) con la oferta
      if p_expected is not null and v_price > p_expected then
        raise exception ''El precio cambió: ahora cuesta % puntos'', v_price using errcode = ''V9301'';
      end if;
      -- (replanteo 179)'],
    ['  if i.vip_points_price is not null and is_vip(v_uid) then v_price := least(v_price, i.vip_points_price); end if; -- (replanteo 179)',
     '  if i.vip_points_price is not null and is_vip(v_uid) then -- (replanteo 179)
    v_price := least(v_price, (select vip_points_price from shop_catalog where id = p_item)); -- (replanteo 193) con la oferta
  end if;
  if p_expected is not null and v_price > p_expected then
    raise exception ''El precio cambió: ahora cuesta % puntos'', v_price using errcode = ''V9301'';
  end if;']]);
end $$;
revoke all on function public.shop_buy(text, integer) from public, anon;
grant execute on function public.shop_buy(text, integer) to authenticated, service_role;

-- 5. Los presets: lo que costaba antes de la oferta (csgo_item_cost ya sale del catálogo).
insert into public.replanteo193_respaldo (firma, def)
  select 'csgo_preset_item', pg_get_functiondef('public.csgo_preset_item(uuid,text)'::regprocedure);
do $$ begin
  execute pg_temp.cambiar(pg_get_functiondef('public.csgo_preset_item(uuid,text)'::regprocedure), array[[
    '''cost'', csgo_item_cost(p_user, i.id))',
    '''cost'', csgo_item_cost(p_user, i.id),
           -- (replanteo 193) el precio sin la oferta; null si no está en oferta.
           ''cost_before'', (select case when c.deal_pct is null then null
                                       when c.vip_only then c.base_vip_price
                                       when c.base_vip_points_price < c.base_price and is_vip(p_user) then c.base_vip_points_price
                                       else c.base_price end from shop_catalog c where c.id = i.id))']]);
end $$;

-- 6. La primera tanda y la siguiente.
select public.shop_deals_tick();

commit;
