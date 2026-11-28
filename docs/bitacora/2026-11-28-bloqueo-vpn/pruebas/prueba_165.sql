-- Prueba del replanteo 165 (sobre el 149 y el 150 ya aplicados), en una transacción que termina en rollback.
-- Como supabase_admin. Usa rangos de documentación (TEST-NET y 2001:db8::/32), que no son de nadie.
reset role;
do $$
declare v_admin uuid; u_a uuid; p_a uuid; u_b uuid; r jsonb; n int; c text; s jsonb;
begin
  -- auth.uid() prefiere la forma vieja (claim.sub) si otra prueba la dejó puesta en la transacción.
  perform set_config('request.jwt.claim.sub', '', true);
  select id into v_admin from profiles where role = 'admin' limit 1;
  select pl.user_id, pl.id into u_a, p_a from players pl where pl.user_id is not null order by pl.id limit 1;
  select u.id into u_b from auth.users u where u.id <> u_a and u.id <> v_admin limit 1;

  -- 1. Cargar fuentes (las del timer las borra la prueba)
  delete from vpn_ranges; delete from vpn_sources;
  r := vpn_ranges_replace('t_vpn', 'vpn', array['192.0.2.0/24', '198.51.100.7/24', '2001:db8:1::/48'], array['198.51.100.200']);
  assert (r ->> 'after')::int = 2, '1a el rango que toca una IP nuestra no entra: ' || r::text;
  assert exists (select 1 from vpn_ranges where cidr = '192.0.2.0/24'), '1b';
  r := vpn_ranges_replace('t_vpn', 'vpn', array['192.0.2.0/24', '2001:db8:1::/48', '2001:db8:2::/48']);
  assert (r ->> 'after')::int = 3 and r ->> 'status' = 'ok', '1c ' || r::text;
  r := vpn_ranges_replace('t_vpn', 'vpn', array['192.0.2.0/24']);
  assert r ->> 'status' like 'sin cambios%' and (select count(*) from vpn_ranges where source = 't_vpn') = 3, '1d menos de la mitad no cambia: ' || r::text;
  assert (select status from vpn_sources where source = 't_vpn') like 'sin cambios%', '1e';
  r := vpn_ranges_replace('t_dc', 'datacenter', array['192.0.0.0/16', '203.0.113.0/24']);
  r := vpn_ranges_replace('t_relay', 'relevo', array['192.0.2.128/25']);
  begin
    perform vpn_ranges_replace('t_vpn', 'vpn', array['no-es-ip']);
    raise exception '1f: tendría que haber fallado';
  exception when invalid_text_representation then null;
  end;
  raise notice '1 ok: cargar fuentes';

  -- 2. Qué categoría gana
  assert (select category from ip_vpn_match('192.0.2.10')) = 'vpn', '2a vpn antes que datacenter';
  assert (select category from ip_vpn_match('192.0.2.200')) = 'relevo', '2b relevo antes que vpn';
  assert (select category from ip_vpn_match('203.0.113.5')) = 'datacenter', '2c';
  assert (select category from ip_vpn_match('2001:db8:2::5')) = 'vpn', '2d IPv6';
  assert not exists (select 1 from ip_vpn_match('8.8.8.8')), '2e';
  raise notice '2 ok: categorías';

  -- 3. Modo marcar: marca y no frena
  perform set_config('request.headers', '{"x-forwarded-for":"192.0.2.10"}', true);
  perform set_config('request.jwt.claims', json_build_object('sub', u_a, 'role', 'authenticated')::text, true);
  assert not request_vpn_blocked(), '3a marcar no frena';
  perform account_ip_seen();
  select vpn_category into c from account_ips where user_id = u_a and ip = '192.0.2.10';
  assert c = 'vpn', '3b marcada';
  assert not vpn_block_log('queue'), '3c no registra sin freno';
  raise notice '3 ok: marcar';

  -- 4. Modo frenar
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  s := admin_vpn_config_set('frenar', false);
  assert s ->> 'mode' = 'frenar', '4a';
  perform set_config('request.jwt.claims', json_build_object('sub', u_a, 'role', 'authenticated')::text, true);
  assert request_vpn_blocked(), '4b frena vpn';
  perform set_config('request.headers', '{"x-forwarded-for":"192.0.2.200"}', true);
  assert not request_vpn_blocked(), '4c relevo no frena';
  perform set_config('request.headers', '{"x-forwarded-for":"203.0.113.5"}', true);
  assert request_vpn_blocked(), '4d datacenter frena';
  perform set_config('request.headers', '{"x-forwarded-for":"8.8.8.8"}', true);
  assert not request_vpn_blocked(), '4e IP normal pasa';
  perform set_config('request.headers', '{"x-forwarded-for":"10.0.0.5"}', true);
  assert not request_vpn_blocked(), '4f sin IP pasa';
  perform set_config('request.headers', '{"x-forwarded-for":"192.0.2.10"}', true);
  perform set_config('request.jwt.claims', '', true);
  assert request_vpn_blocked(), '4g sin sesión (registro) frena';
  assert vpn_block_log('signup'), '4h registro';
  assert vpn_block_log('signup'), '4i';
  assert (select count(*) from vpn_block_log where action = 'signup' and user_id is null) = 1, '4j una vez por minuto';
  raise notice '4 ok: frenar';

  -- 5. El trigger
  perform set_config('request.jwt.claims', json_build_object('sub', u_a, 'role', 'authenticated')::text, true);
  begin
    insert into mm_party_members (party_id, user_id) values (gen_random_uuid(), u_a);
    raise exception '5a: tendría que haber frenado';
  exception when sqlstate 'V6501' then null;
  end;
  -- La fila de otro (mm_cancel_lobby vuelve a encolar a los demás) no se frena: llega al FK del grupo inventado.
  begin
    insert into mm_party_members (party_id, user_id) values (gen_random_uuid(), u_b);
    raise exception '5b: tendría que haber fallado por el FK';
  exception when foreign_key_violation then null;
  end;
  perform set_config('request.jwt.claims', '', true);
  -- Sin auth.uid() (worker) no frena: llega al FK del grupo inventado.
  begin
    insert into mm_party_members (party_id, user_id) values (gen_random_uuid(), u_a);
  exception when foreign_key_violation or not_null_violation or check_violation then null;
  end;
  raise notice '5 ok: trigger';

  -- 6. Relevos frenados y excepciones
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  perform admin_vpn_config_set('frenar', true);
  perform set_config('request.headers', '{"x-forwarded-for":"192.0.2.200"}', true);
  perform set_config('request.jwt.claims', json_build_object('sub', u_a, 'role', 'authenticated')::text, true);
  assert request_vpn_blocked(), '6a relevo frenado con block_relays';
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  perform admin_vpn_exception_add(p_a, null, 'prueba');
  assert admin_vpn_exception_add(p_a, null, null) = (select id from vpn_exceptions where player_id = p_a), '6b repetida';
  perform admin_vpn_exception_add(null, u_b, null);
  perform set_config('request.jwt.claims', json_build_object('sub', u_a, 'role', 'authenticated')::text, true);
  assert not request_vpn_blocked(), '6c excepción por ficha';
  perform set_config('request.jwt.claims', json_build_object('sub', u_b, 'role', 'authenticated')::text, true);
  assert not request_vpn_blocked(), '6d excepción por cuenta';
  raise notice '6 ok: relevos y excepciones';

  -- 7. Admin
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  assert jsonb_array_length(admin_vpn_status() -> 'sources') = 3, '7a fuentes';
  select count(*) into n from admin_vpn_accounts() where user_id = u_a and excepted;
  assert n = 1, '7b cuenta marcada con excepción';
  assert (select count(*) from admin_vpn_exceptions()) >= 2, '7c';
  assert (select count(*) from admin_vpn_block_log() where action = 'signup') = 1, '7d';
  s := admin_vpn_stats();
  assert (s -> '7' -> 'marked' ->> 'vpn')::int >= 1 and (s -> '14' ->> 'blocks')::int >= 1, '7e ' || s::text;
  perform admin_vpn_exception_remove((select id from vpn_exceptions where user_id = u_b));
  assert (select vpn from admin_ban_ip_candidates(p_a, null) where ip = '192.0.2.10') = 'vpn', '7f marca en las IPs';
  raise notice '7 ok: admin';

  -- 8. Permisos
  assert not has_function_privilege('anon', 'public.vpn_ranges_replace(text,text,text[],text[])', 'execute'), '8a';
  assert not has_function_privilege('authenticated', 'public.vpn_ranges_replace(text,text,text[],text[])', 'execute'), '8b';
  assert has_function_privilege('anon', 'public.request_vpn_blocked()', 'execute'), '8c';
  assert not has_table_privilege('anon', 'public.vpn_ranges', 'select'), '8d';
  assert not has_table_privilege('authenticated', 'public.vpn_ranges', 'select'), '8e';
  assert not has_table_privilege('authenticated', 'public.vpn_config', 'update'), '8f';
  perform set_config('request.jwt.claims', json_build_object('sub', u_b, 'role', 'authenticated')::text, true);
  begin
    perform admin_vpn_config_set('marcar', false);
    raise exception '8g: tendría que haber fallado';
  exception when sqlstate '42501' then null;
  end;
  raise notice '8 ok: permisos';
end $$;
rollback;
