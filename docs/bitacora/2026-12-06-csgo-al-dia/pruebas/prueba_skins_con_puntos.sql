-- Skins y stickers de CS:GO: solo VIP, pagados con puntos (replanteo 179, Daniel 2026-12-06).
-- Sobre una copia con del 178 al 182 y los catálogos. Todo en una transacción que se deshace: falla con un error si algo no da.
\set ON_ERROR_STOP 1
begin;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000aaaa', 'a@x.test'), ('00000000-0000-0000-0000-00000000bbbb', 'b@x.test');
insert into profiles (id, tag) values ('00000000-0000-0000-0000-00000000aaaa', 'A'), ('00000000-0000-0000-0000-00000000bbbb', 'B') on conflict (id) do nothing;
insert into players (id, nick, steam_id, user_id) values
  ('00000000-0000-0000-0000-0000000000a1', 'jugadorA', '76561197960275730', '00000000-0000-0000-0000-00000000aaaa'),
  ('00000000-0000-0000-0000-0000000000b1', 'jugadorB', '76561197960275732', '00000000-0000-0000-0000-00000000bbbb');
-- A sin VIP y B con VIP, los dos con 7000 puntos y sin monedas VIP.
insert into point_grants (user_id, currency, amount, reason) values
  ('00000000-0000-0000-0000-00000000aaaa', 'points', 7000, 'prueba'),
  ('00000000-0000-0000-0000-00000000bbbb', 'points', 7000, 'prueba');
insert into vip_memberships (user_id, source) values ('00000000-0000-0000-0000-00000000bbbb', 'manual');
insert into game_servers (id, name, token_hash, game) values
  ('00000000-0000-0000-0000-0000000000c1', 'csgo prueba', encode(sha256('tokcsgo'::bytea), 'hex'), 'csgo');

do $$
declare r jsonb; ok boolean;
  a constant text := '{"sub":"00000000-0000-0000-0000-00000000aaaa"}';
  b constant text := '{"sub":"00000000-0000-0000-0000-00000000bbbb"}';
  b_id constant uuid := '00000000-0000-0000-0000-00000000bbbb';
  web_vip text;
begin
  -- 1. Sin VIP no se compra una skin.
  perform set_config('request.jwt.claims', a, true);
  begin
    perform shop_buy('csgo-skin-ak47-801'); ok := true;
  exception when others then ok := false;
    assert sqlerrm = 'Los artículos VIP se compran siendo VIP', 'mensaje sin VIP: ' || sqlerrm;
  end;
  assert not ok, 'A (sin VIP) compró una skin';

  -- 2. Con VIP, la skin (6000) se paga con puntos.
  perform set_config('request.jwt.claims', b, true);
  r := shop_buy('csgo-skin-ak47-801');
  assert r->>'currency' = 'points' and (r->>'price_paid')::int = 6000 and (r->>'balance')::int = 1000, 'skin: ' || r::text;

  -- 3. Sin puntos suficientes: "Te faltan N puntos".
  begin
    perform shop_buy('csgo-skin-butterfly-38'); ok := true;
  exception when others then ok := false;
    assert sqlerrm like 'Te faltan % puntos', 'mensaje sin saldo: ' || sqlerrm;
  end;
  assert not ok, 'B compró sin saldo';

  -- 4. Un sticker (150) también con puntos.
  r := shop_buy('csgo-sticker-1');
  assert r->>'currency' = 'points' and (r->>'balance')::int = 850, 'sticker: ' || r::text;
  assert (select balance from points_totals(b_id)) = 850 and (select vip_balance from points_totals(b_id)) = 0, 'saldos';

  -- 5. Lo VIP de la web (no de juego) sigue en monedas VIP.
  select id into web_vip from shop_items where vip_only and game is null and vip_price > 0 and active and not vip_reward limit 1;
  if web_vip is not null then
    begin
      perform shop_buy(web_vip); ok := true;
    exception when others then ok := false;
      assert sqlerrm like 'Te faltan % monedas VIP', 'mensaje VIP de la web: ' || sqlerrm;
    end;
    assert not ok, 'un cosmético VIP de la web se cobró con puntos';
  end if;

  -- 6. Puesta, el servidor la recibe; sin VIP, no.
  perform set_my_loadout('csgo', 'weapon_ak47', 'csgo-skin-ak47-801');
  perform set_config('request.jwt.claims', '', true);
  assert exists (select 1 from unnest(csstv_loadout('tokcsgo', '76561197960275732')) l where l like '%801%'), 'el servidor no recibe la skin';
  update vip_memberships set revoked_at = now() where user_id = b_id;
  assert not exists (select 1 from unnest(csstv_loadout('tokcsgo', '76561197960275732')) l where l like '%801%'), 'sin VIP la skin se aplica';
  raise notice 'prueba_skins_con_puntos: todo bien';
end $$;
rollback;
