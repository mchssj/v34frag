-- Prueba del replanteo 171, en una transacción que termina en rollback. Como postgres.
-- Uso: { echo '\set ON_ERROR_STOP 1'; echo 'begin;'; echo "set local lock_timeout = '3s';";
--        grep -vE '^(begin|commit);' supabase/replanteo/171_buscar_sesiones_anticheat.sql;
--        cat docs/bitacora/2026-12-02-buscar-sesiones-anticheat/pruebas/prueba_171.sql; echo 'rollback;'; } | psql ...
do $$
declare
  v_admin uuid; v_nick text; v_steam text; v_total int; r jsonb; v_all int;
begin
  select id into v_admin from profiles where role = 'admin' limit 1;
  assert v_admin is not null, 'falta un admin en profiles';
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_admin, 'role', 'authenticated')::text, true);

  select count(*) into v_all from ac_sessions;

  -- 1. Sin filtros: total = todas, y como mucho p_limit items, las más nuevas primero.
  r := ac_admin_sessions(null, null, 5, 0);
  assert (r->>'total')::int = v_all, '1a total ' || (r->>'total') || ' <> ' || v_all;
  assert jsonb_array_length(r->'items') = least(v_all, 5), '1b largo de la página';
  assert v_all < 2 or (r->'items'->0->>'started_at') >= (r->'items'->1->>'started_at'), '1c orden';

  -- 2. Paginado: la segunda página no repite la primera.
  if v_all > 5 then
    assert not exists (select 1 from jsonb_array_elements(ac_admin_sessions(null, null, 5, 5)->'items') b
                        where b->>'id' in (select a->>'id' from jsonb_array_elements(r->'items') a)), '2 repite';
  end if;

  -- 3. Por parte del nick (sin mayúsculas) y por SteamID exacto.
  if v_all > 0 then
    v_nick := r->'items'->0->>'nick'; v_steam := r->'items'->0->>'steam_id';
    r := ac_admin_sessions(null, upper(substr(v_nick, 1, 3)), 100, 0);
    assert (r->>'total')::int >= 1, '3a nick';
    assert not exists (select 1 from jsonb_array_elements(r->'items') i where i->>'nick' not ilike '%' || substr(v_nick, 1, 3) || '%'
                                                                       and i->>'steam_id' <> upper(substr(v_nick, 1, 3))), '3b filtra';
    r := ac_admin_sessions(null, v_steam, 100, 0);
    assert (r->>'total')::int >= 1 and not exists (select 1 from jsonb_array_elements(r->'items') i where i->>'steam_id' <> v_steam
                                                     and i->>'nick' not ilike '%' || v_steam || '%'), '3c steam';
  end if;

  -- 4. Sin resultados, y el texto en blanco cuenta como sin filtro.
  r := ac_admin_sessions(null, 'zz-nadie-se-llama-asi-zz', 50, 0);
  assert r = '{"items": [], "total": 0}'::jsonb, '4a ' || r::text;
  assert (ac_admin_sessions(null, '   ', 1, 0)->>'total')::int = v_all, '4b blanco';

  -- 5. Estado + búsqueda.
  select count(*) into v_total from ac_sessions where status = 'closed';
  assert (ac_admin_sessions('closed', null, 1, 0)->>'total')::int = v_total, '5 estado';

  -- 6. Queda registrada, con q.
  assert exists (select 1 from ac_admin_actions where action = 'sessions_read' and detail->>'q' = 'zz-nadie-se-llama-asi-zz'), '6 registro';

  raise notice 'prueba_171: 6 de 6';
end $$;
