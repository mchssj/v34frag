-- Prueba del replanteo 170, en una transacción que termina en rollback. Como postgres.
-- Uso: { echo '\set ON_ERROR_STOP 1'; echo 'begin;'; grep -vE '^(begin|commit);' supabase/replanteo/170_motivos_de_baneo.sql;
--        cat docs/bitacora/2026-12-01-reglas-de-moderacion/pruebas/prueba_170.sql; } | psql ...
do $$
declare
  v_admin uuid; v_support uuid; v_ficha uuid; v_steam text; v_id uuid; v_old uuid; r record;
begin
  -- 1. ban_reason_label para los 11 códigos + null.
  assert ban_reason_label('trolling') = 'Trolear / sabotaje', '1a trolling';
  assert ban_reason_label('other') = 'Otros', '1b other';
  assert ban_reason_label(null) is null, '1c null';
  assert ban_reason_label('inventado') is null, '1d código raro queda null';

  -- 2. ban_compose_reason.
  assert ban_compose_reason('trolling', null) = 'Trolear / sabotaje', '2a code solo';
  assert ban_compose_reason('trolling', '  avisado 3 veces  ') = 'Trolear / sabotaje: avisado 3 veces',
         '2b code + desc (recorta espacios): ' || ban_compose_reason('trolling', '  avisado 3 veces  ');
  assert ban_compose_reason('trolling', '') = 'Trolear / sabotaje', '2c code + desc vacía';
  assert ban_compose_reason(null, 'texto libre') = 'texto libre', '2d solo desc';
  assert ban_compose_reason('other', 'sanción especial') = 'sanción especial', '2e other usa la desc';
  assert ban_compose_reason('other', null) = 'Otros', '2f other sin desc cae al label';
  assert ban_compose_reason(null, null) is null, '2g nada';

  -- 3. Insertar un ban con cada código válido desde ban_create. Usa un admin para evitar los límites del soporte
  -- y una ficha sin baneo activo.
  select id into v_admin from profiles where role = 'admin' limit 1;
  assert v_admin is not null, '3 falta un admin en profiles';
  -- Fuera de cualquier sala del matchmaking: en producción puede haber mixes en vivo (el baneo dispara mm_ban_kick).
  select pl.id, pl.steam_id into v_ficha, v_steam
    from players pl
    left join bans b on b.player_id = pl.id and b.lifted_at is null and (b.expires_at is null or b.expires_at > now())
   where b.id is null and pl.steam_id is not null
     and (pl.user_id is null or mm_active_lobby(pl.user_id) is null)
     and not exists (select 1 from mm_queue q where q.player_id = pl.id)
   limit 1;
  assert v_ficha is not null, '3b falta una ficha sin ban activo';
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);

  v_id := ban_create(v_ficha, null, 'trolling', 'avisado dos veces', now() + interval '1 day');
  select * into r from bans where id = v_id;
  assert r.reason_code = 'trolling', '3c reason_code guardado: ' || coalesce(r.reason_code, 'null');
  assert r.description = 'avisado dos veces', '3d description: ' || coalesce(r.description, 'null');
  assert r.reason = 'Trolear / sabotaje: avisado dos veces', '3e reason compuesto: ' || r.reason;

  -- El nuevo reemplaza al anterior.
  v_old := v_id;
  v_id := ban_create(v_ficha, null, 'insults_major', null, now() + interval '2 days');
  assert (select lifted_at from bans where id = v_old) is not null, '3f el anterior quedó levantado';
  select * into r from bans where id = v_id;
  assert r.reason_code = 'insults_major' and r.description is null, '3g code sin desc';
  assert r.reason = 'Insultos graves', '3h reason = label: ' || r.reason;

  -- Levantar antes de la siguiente ronda.
  perform ban_lift(v_id, 'limpieza de la prueba');

  -- 4. 'other' sin descripción falla.
  begin
    perform ban_create(v_ficha, null, 'other', null, now() + interval '1 day');
    assert false, '4 other sin desc debería fallar';
  exception when others then
    assert sqlerrm like '%Otros%', '4 mensaje de other: ' || sqlerrm;
  end;

  -- 5. Sin motivo ni descripción falla.
  begin
    perform ban_create(v_ficha, null, null, null, now() + interval '1 day');
    assert false, '5 sin motivo debería fallar';
  exception when others then
    assert sqlerrm like '%motivo o%descripción%', '5 mensaje sin motivo: ' || sqlerrm;
  end;

  -- 6. Código inválido falla.
  begin
    perform ban_create(v_ficha, null, 'inventado', 'x', now() + interval '1 day');
    assert false, '6 código inventado debería fallar';
  exception when others then
    assert sqlerrm like '%Código de motivo inválido%', '6 mensaje código: ' || sqlerrm;
  end;

  -- 7. Descripción > 200 caracteres falla.
  begin
    perform ban_create(v_ficha, null, 'trolling', repeat('x', 201), now() + interval '1 day');
    assert false, '7 descripción larga debería fallar';
  exception when others then
    assert sqlerrm like '%200 caracteres%', '7 mensaje largo: ' || sqlerrm;
  end;

  -- 8. Solo descripción (sin code) se guarda, como texto libre. reason_code queda null.
  v_id := ban_create(v_ficha, null, null, 'descripción suelta', now() + interval '1 day');
  select * into r from bans where id = v_id;
  assert r.reason_code is null, '8a reason_code null';
  assert r.description = 'descripción suelta' and r.reason = 'descripción suelta', '8b todo igual';
  perform ban_lift(v_id, 'limpieza');

  -- 9. ban_update: cambiar solo el código deja la descripción, recompone reason.
  v_id := ban_create(v_ficha, null, 'trolling', 'detalle inicial', now() + interval '1 day');
  perform ban_update(v_id, 'insults_major', null, null);
  select * into r from bans where id = v_id;
  assert r.reason_code = 'insults_major' and r.description = 'detalle inicial', '9a code cambió, desc igual';
  assert r.reason = 'Insultos graves: detalle inicial', '9b reason compuesto: ' || r.reason;

  -- Cadena vacía borra la descripción.
  perform ban_update(v_id, null, '', null);
  select * into r from bans where id = v_id;
  assert r.description is null, '9c desc borrada';
  assert r.reason = 'Insultos graves', '9d reason = label: ' || r.reason;
  perform ban_lift(v_id, 'limpieza');

  -- 10. Baneos viejos (reason_code null) siguen intactos. Simulamos inserción directa (como venía antes).
  insert into bans (player_id, steam_id, reason, source, created_by, expires_at)
    values (v_ficha, v_steam, 'motivo viejo libre', 'import', v_admin, now() + interval '1 day')
    returning id into v_id;
  select * into r from bans where id = v_id;
  assert r.reason_code is null and r.description is null, '10a viejo queda sin code';
  assert r.reason = 'motivo viejo libre', '10b reason intacto';

  -- 11. ban_list expone las dos columnas nuevas.
  select reason_code, description into r.reason_code, r.description from ban_list where id = v_id;
  assert r.reason_code is null and r.description is null, '11a ban_list expone null para viejos';

  raise notice '✅ replanteo 170: 11 bloques OK';
  raise exception 'rollback de la prueba';
end $$;
