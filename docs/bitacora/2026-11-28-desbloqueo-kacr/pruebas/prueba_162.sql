-- Prueba del replanteo 162, en una transacción que termina en rollback. Como supabase_admin (o postgres).
-- Uso: (echo '\set ON_ERROR_STOP 1'; echo 'begin;'; sed '/^begin;$/d;/^commit;$/d' supabase/replanteo/162_bloqueos_kacr.sql;
--       cat docs/bitacora/2026-11-28-desbloqueo-kacr/pruebas/prueba_162.sql) | psql ...
reset role;
-- Token 'a' = primer servidor por nombre, 'b' = el segundo.
create or replace function public.csstv_auth(p_token text) returns uuid language sql as $$
  select id from game_servers order by name offset case when p_token = 'b' then 1 else 0 end limit 1 $$;
do $$
declare
  v text; a uuid; b uuid; v_admin record; v_sup uuid; v_user_steam text;
begin
  select pl.steam_id, pr.id into v_admin from profiles pr join players pl on pl.user_id = pr.id
   where pr.role in ('admin', 'moderator') and pl.steam_id is not null limit 1;
  assert v_admin.steam_id is not null, '0 hace falta un moderador o admin con SteamID';
  select pl.steam_id into v_user_steam from profiles pr join players pl on pl.user_id = pr.id
   where pr.role = 'user' and pl.steam_id is not null limit 1;

  a := csstv_conn_block_add('a', '10.20.30.40', 'Retry|;"x', '', 1);
  assert csstv_conn_block_add('a', '10.20.30.40', 'Retry2', 'STEAM_0:1:1', 1) = a, '1 la misma IP vigente se extiende';
  assert (select nick from conn_blocks where id = a) = 'Retry2', '1b nick nuevo';
  assert (select count(*) from conn_blocks where ip = '10.20.30.40') = 1, '1c sin duplicar';
  assert (select expires_at from conn_blocks where id = a) between now() + interval '50 s' and now() + interval '70 s', '1d 1 minuto';
  b := csstv_conn_block_add('a', '10.20.30.99', 'x', '', 500);
  assert (select expires_at from conn_blocks where id = b) < now() + interval '61 min', '1e tope 60 min';

  begin
    perform csstv_conn_block_list('a', coalesce(v_user_steam, '76561190000000001'));
    assert false, '2 un jugador común no lista';
  exception when sqlstate '42501' then null;
  end;
  v := csstv_conn_block_list('a', csstv_steam0(v_admin.steam_id));
  assert v like a || '|%|Retry2|%', '2b la lista trae el bloqueo: ' || left(v, 120);

  -- Levantado desde el otro servidor: '' y lo toma el poll del primero, una sola vez.
  assert csstv_conn_block_lift('b', csstv_steam0(v_admin.steam_id), a) = '', '3 desde otro servidor no devuelve la IP';
  assert csstv_conn_block_poll('b') = '', '3b el otro servidor no lo recibe';
  assert csstv_conn_block_poll('a') like '%10.20.30.40%', '3c el poll trae la IP';
  assert csstv_conn_block_poll('a') = '', '3d una sola vez';
  begin
    perform csstv_conn_block_lift('a', csstv_steam0(v_admin.steam_id), a);
    assert false, '3e no se levanta dos veces';
  exception when sqlstate 'P0002' then null;
  end;

  -- Levantado desde el mismo servidor: devuelve la IP y queda aplicado.
  b := csstv_conn_block_add('a', '10.20.30.41', 'Otro', '', 1);
  assert csstv_conn_block_lift('a', csstv_steam0(v_admin.steam_id), b) = '10.20.30.41', '4 mismo servidor devuelve la IP';
  assert csstv_conn_block_poll('a') = '', '4b ya aplicado';
  assert (select lifted_via from conn_blocks where id = b) = 'server', '4c por el servidor';

  -- La web: el soporte ve la IP enmascarada y queda en support_actions; el moderador o admin la ve entera.
  b := csstv_conn_block_add('a', '10.20.30.42', 'Web', '', 1);
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin.id, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', v_admin.id::text, true);
  assert (select ip from admin_conn_blocks() where id = b) = '10.20.30.42', '5 el moderador ve la IP entera';
  assert (select status from admin_conn_blocks() where id = b) = 'active', '5b vigente';
  select id into v_sup from profiles where role = 'user' limit 1;
  update profiles set role = 'support' where id = v_sup;
  perform set_config('request.jwt.claims', json_build_object('sub', v_sup, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', v_sup::text, true);
  assert (select ip from admin_conn_blocks() where id = b) = '10.20.x.x', '5c el soporte la ve enmascarada';
  perform conn_block_lift(b);
  assert (select status from admin_conn_blocks() where id = b) = 'lifted', '5d levantado';
  assert exists (select 1 from support_actions where actor_id = v_sup and action = 'conn_block_lift'), '5e en la actividad del soporte';
  assert csstv_conn_block_poll('a') like '%10.20.30.42%', '5f el servidor lo recibe';
  begin
    perform conn_block_lift(b);
    assert false, '5g no se levanta dos veces';
  exception when sqlstate 'P0001' then null;
  end;
  update profiles set role = 'user' where id = v_sup;
  begin
    perform admin_conn_blocks();
    assert false, '6 un usuario común no ve la lista';
  exception when sqlstate '42501' then null;
  end;
  raise notice 'ok: replanteo 162';
end $$;
rollback;
