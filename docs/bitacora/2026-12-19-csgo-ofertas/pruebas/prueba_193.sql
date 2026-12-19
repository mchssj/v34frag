-- Pruebas del replanteo 193 (ofertas) con el 193 aplicado. No deja nada: termina en rollback. Ver c193.sh.
begin;
set local lock_timeout = '5s';
create function pg_temp.ok(t text, c boolean) returns void language plpgsql as $$
begin raise notice '%  %', case when c then 'OK ' else 'MAL' end, t; end $$;
create function pg_temp.falla(t text, q text, patron text, codigo text default null) returns void language plpgsql as $$
begin
  execute q;
  raise notice 'MAL %  (no falló)', t;
exception when others then
  raise notice '%  %  [% %]', case when sqlerrm ~ patron and (codigo is null or sqlstate = codigo) then 'OK ' else 'MAL' end, t, sqlstate, sqlerrm;
end $$;
create function pg_temp.soy(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true) $$;

do $$
declare
  u uuid := (select id from profiles where tag = 'csgo_prueba'); sinvip uuid; p record; r jsonb; n int; dia timestamptz; s text; k text; g text; v34 text; b0 int; pr int;
begin
  update games set enabled = true where code = 'csgo';
  perform pg_temp.ok('al aplicar quedan la tanda actual y la siguiente',
    (select count(distinct starts_at) from shop_deals) = 2 and (select bool_or(starts_at <= now() and ends_at > now()) from shop_deals));
  perform pg_temp.ok('llamarla de nuevo no crea nada', (shop_deals_tick()->>'created')::int = 0);

  -- 1. 500 tandas.
  delete from shop_deals;
  for n in 0 .. 499 loop perform shop_deals_tick(timestamptz '2027-01-01 12:00-03' + n * interval '2 days'); end loop;
  perform pg_temp.ok('501 tandas de 15, sin repetir', (select count(*) = 501 and bool_and(c = 15 and d = 15) from
    (select count(*) c, count(distinct item_id) d from shop_deals group by starts_at) x));
  perform pg_temp.ok('de 0 a 5 stickers, y salen las seis cantidades', (select min(c) = 0 and max(c) = 5 and count(distinct c) = 6 from
    (select count(*) filter (where i.kind = 'weapon_sticker') c from shop_deals d join shop_items i on i.id = d.item_id group by starts_at) x));
  perform pg_temp.ok('descuentos de 10 a 40, con los dos extremos', (select min(pct) = 10 and max(pct) = 40 and count(distinct pct) = 31 from shop_deals));
  perform pg_temp.ok('salen cuchillos, guantes, skins y stickers, y nada de v34', (select count(distinct i.kind) = 4 and bool_and(i.game = 'csgo')
    from shop_deals d join shop_items i on i.id = d.item_id));
  perform pg_temp.ok('nada de la tanda anterior', not exists (select 1 from shop_deals a join shop_deals b on a.item_id = b.item_id and a.ends_at = b.starts_at));
  perform pg_temp.ok('tandas seguidas, de 2 días y a las 00:00 de Argentina', (select bool_and(ends_at - starts_at = interval '2 days'
    and (starts_at at time zone 'America/Argentina/Buenos_Aires')::time = '00:00' and (sig is null or sig = ends_at))
    from (select starts_at, ends_at, lead(starts_at) over (order by starts_at) sig from (select distinct starts_at, ends_at from shop_deals) y) x));

  -- 2. El borde de las 00:00.
  delete from shop_deals;
  perform shop_deals_tick(timestamptz '2027-01-01 12:00-03');
  select min(ends_at) into dia from shop_deals;
  perform pg_temp.ok('un segundo antes del cambio sigue la misma', (shop_deals_tick(dia - interval '1 second')->>'created')::int = 0);
  perform pg_temp.ok('a las 00:00 en punto ya es la otra (y se sortea la que sigue)', (shop_deals_tick(dia)->>'created')::int = 1);

  -- 3. Precios y compra, con una tanda a mano.
  delete from shop_deals;
  select id into s from shop_items where game = 'csgo' and kind = 'skin' and vip_price = 1250 and id not in (select item_id from user_items where user_id = u) order by id limit 1;
  select id into k from shop_items where game = 'csgo' and kind = 'knife' and id not in (select item_id from user_items where user_id = u) order by id limit 1;
  select id into g from shop_items where game = 'csgo' and kind = 'glove' and id not in (select item_id from user_items where user_id = u) order by id limit 1;
  insert into shop_deals values (now() - interval '1 hour', now() + interval '1 hour', s, 27), (now() - interval '1 hour', now() + interval '1 hour', k, 40),
    (now() + interval '1 hour', now() + interval '49 hours', g, 30);
  select * into p from shop_catalog where id = s;
  perform pg_temp.ok('skin: 1250 con 27 % son 913, y se ve el de antes', p.vip_price = 913 and p.base_vip_price = 1250 and p.deal_pct = 27 and p.deal_ends > now());
  select c.*, i.price as antes, i.vip_points_price as antes_vip into p from shop_catalog c join shop_items i using (id) where c.id = k;
  perform pg_temp.ok('cuchillo: descuento en el precio de todos y en el VIP', p.price = round(p.antes * 0.6) and p.vip_points_price = round(p.antes_vip * 0.6)
    and p.base_price = p.antes and p.base_vip_points_price = p.antes_vip);
  perform pg_temp.ok('en oferta, un precio vacío sigue vacío (194)', not exists (select 1 from shop_catalog c join shop_items i using (id) where c.deal_pct is not null
    and ((i.vip_price is null) <> (c.vip_price is null) or (i.vip_points_price is null) <> (c.vip_points_price is null))));
  perform pg_temp.ok('la tanda siguiente no se ve', (select deal_pct is null and vip_price = 3000 from shop_catalog where id = g));
  perform pg_temp.ok('solo 2 en oferta', (select count(*) from shop_catalog where deal_pct is not null) = 2);
  perform pg_temp.ok('lo de v34 no cambia', not exists (select 1 from shop_catalog c join shop_items i using (id) where i.game is null
    and (c.deal_pct is not null or c.vip_price is distinct from i.vip_price)));
  r := csgo_preset_item(u, s);
  perform pg_temp.ok('preset: precio con oferta y el de antes', (r->>'cost')::int = 913 and (r->>'cost_before')::int = 1250);
  perform pg_temp.ok('preset sin oferta: sin el de antes', (csgo_preset_item(u, g)->>'cost_before') is null);

  insert into point_grants (user_id, currency, amount, reason) values (u, 'points', 50000, 'prueba 193');
  perform pg_temp.soy(u);
  select balance into b0 from points_totals(u);
  perform pg_temp.falla('si vio un precio menor, no cobra', format('select shop_buy(%L, 900)', s), 'El precio cambió: ahora cuesta 913', 'V9301');
  perform pg_temp.ok('y no se llevó nada', not exists (select 1 from user_items where user_id = u and item_id = s));
  r := shop_buy(s, 913);
  perform pg_temp.ok('VIP: compra la skin a 913 y el saldo baja eso', (r->>'price_paid')::int = 913 and (select balance from points_totals(u)) = b0 - 913);
  perform pg_temp.falla('no se compra dos veces', format('select shop_buy(%L, 913)', s), 'Ya lo tienes');
  r := shop_buy(k);
  perform pg_temp.ok('cuchillo sin precio visto (web de antes): el VIP con el 40 %', (r->>'price_paid')::int = p.vip_points_price);

  -- La oferta terminó mientras miraba.
  delete from user_items where user_id = u and item_id in (s, k);
  update shop_deals set ends_at = now() where starts_at < now();
  perform pg_temp.falla('terminada, avisa con el precio de ahora', format('select shop_buy(%L, 913)', s), 'ahora cuesta 1250', 'V9301');
  r := shop_buy(s, 1300);
  perform pg_temp.ok('si ahora cuesta menos de lo que vio, cobra lo de ahora', (r->>'price_paid')::int = 1250);

  -- Sin VIP.
  select pl.user_id into sinvip from players pl join profiles pf on pf.id = pl.user_id where not is_vip(pl.user_id) and pf.role = 'user' limit 1;
  update shop_deals set ends_at = now() + interval '1 hour' where starts_at < now();
  insert into point_grants (user_id, currency, amount, reason) values (sinvip, 'points', 50000, 'prueba 193');
  delete from user_items where user_id = sinvip and item_id = k;
  perform pg_temp.soy(sinvip);
  perform pg_temp.falla('sin VIP no compra la skin en oferta', format('select shop_buy(%L)', s), 'siendo VIP');
  r := shop_buy(k, p.price);
  perform pg_temp.ok('sin VIP compra el cuchillo con el 40 % del precio de todos', (r->>'price_paid')::int = p.price);
  update games set enabled = false where code = 'csgo';
  perform pg_temp.falla('con CS:GO deshabilitado no se compra', format('select shop_buy(%L)', k), 'deshabilitado');
end $$;

-- 4. Permisos.
set local role authenticated;
select pg_temp.falla('una cuenta no lee las tandas', 'select * from shop_deals', 'permission denied');
select pg_temp.falla('ni sortea', 'select shop_deals_tick()', 'permission denied');
reset role; set local role anon;
select pg_temp.ok('sin sesión se lee el catálogo con las ofertas', (select count(*) from shop_catalog where deal_pct is not null) >= 1);
select pg_temp.falla('sin sesión no se compra', 'select shop_buy(''x'')', 'permission denied');
reset role;
rollback;
