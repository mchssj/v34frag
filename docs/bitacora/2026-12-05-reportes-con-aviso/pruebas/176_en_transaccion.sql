-- Prueba del replanteo 176 sin dejar nada: lo aplica, prueba y hace rollback.
-- Uso: (sed '/^commit;$/d' 176_reportes_con_aviso.sql; cat 176_en_transaccion.sql) | docker exec -i supabase_db_v34frag-api psql -U postgres -v ON_ERROR_STOP=1 -q
-- Necesita un mix terminado con al menos tres jugadores con cuenta.
create temp table t as
  select m.id as match_id,
         (array_agg(p.id order by p.id))[1] as a, (array_agg(p.user_id order by p.id))[1] as ua,
         (array_agg(p.id order by p.id))[2] as b, (array_agg(p.user_id order by p.id))[2] as ub,
         (array_agg(p.id order by p.id))[3] as c, (array_agg(p.user_id order by p.id))[3] as uc
    from matches m join match_player_stats s on s.match_id = m.id join players p on p.id = s.player_id and p.user_id is not null
   where m.status = 'finished' and m.kind = 'mix' and m.parent_match_id is null
   group by m.id having count(*) >= 3 order by max(m.played_at) desc limit 1;
grant select on t to authenticated;
update matches set played_at = now() - interval '1 hour' where id = (select match_id from t);
create function pg_temp.como(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true),
         set_config('request.jwt.claim.sub', u::text, true) $$;
create function pg_temp.ok(c boolean, msg text) returns void language plpgsql as $$
begin if not coalesce(c, false) then raise exception 'FALLA: %', msg; end if; raise notice 'ok: %', msg; end $$;
create function pg_temp.falla(sql text, esperado text) returns void language plpgsql as $$
begin execute sql; raise exception 'FALLA: no falló: %', sql;
exception when others then
  if sqlerrm like 'FALLA:%' or position(esperado in sqlerrm) = 0 then raise exception 'FALLA: % → %', sql, sqlerrm; end if;
  raise notice 'ok: falla con "%"', sqlerrm;
end $$;

-- 1. Estado y reporte
select pg_temp.como((select ua from t));
select pg_temp.ok((match_report_state((select match_id from t)) -> 'targets') ? (select b from t)::text, 'A puede reportar a B');
select pg_temp.ok(not (match_report_state((select match_id from t)) -> 'targets') ? (select a from t)::text, 'A no se ve a sí mismo');
select mm_report_match((select match_id from t), (select b from t), 'toxic', ' insultó ');
select pg_temp.ok(match_report_state((select match_id from t)) -> 'done' ? (select b from t)::text, 'B queda como reportado por A');
select pg_temp.falla(format('select mm_report_match(%L, %L, ''toxic'')', (select match_id from t), (select b from t)), 'Ya reportaste');
select pg_temp.falla(format('select mm_report_match(%L, %L, ''toxic'')', (select match_id from t), (select id from players where user_id is null limit 1)), 'no jugó');
-- 2. Aviso único a moderadores y admins
select pg_temp.ok((select count(*) from notifications where ref = 'admin_player_report:' || (select ub from t) and resolution is null)
                  = (select count(*) from profiles where role in ('admin', 'moderator') and id <> (select ua from t)), 'un aviso por moderador y admin');
select pg_temp.como((select uc from t));
select mm_report_match((select match_id from t), (select b from t), 'cheat');
select pg_temp.ok((select count(*) from notifications where ref = 'admin_player_report:' || (select ub from t))
                  = (select count(*) from profiles where role in ('admin', 'moderator') and id <> (select ua from t)), 'el segundo reporte no manda otro aviso');
-- 3. Fuera de plazo y quien no jugó
update matches set played_at = now() - interval '73 hours' where id = (select match_id from t);
select pg_temp.ok(match_report_state((select match_id from t)) is null, 'después de 72 h no se puede');
update matches set played_at = now() - interval '1 hour' where id = (select match_id from t);
select pg_temp.como((select id from profiles where role = 'user' and id not in (select ua from t union select ub from t union select uc from t)
                      and not exists (select 1 from players p join match_player_stats s on s.player_id = p.id where p.user_id = profiles.id and s.match_id = (select match_id from t)) limit 1));
select pg_temp.ok(match_report_state((select match_id from t)) is null, 'quien no jugó no puede');
-- 4. El soporte no ve los reportes; el moderador los ve y resuelve
select pg_temp.como((select id from profiles where role = 'support' limit 1));
select pg_temp.falla('select mm_admin_lists(''reports'')', 'Solo moderadores');
select pg_temp.como((select id from profiles where role = 'moderator' limit 1));
select pg_temp.ok(jsonb_array_length(mm_admin_lists('reports')) >= 2, 'el moderador ve los reportes');
select pg_temp.ok((select bool_and(x ->> 'match_id' = (select match_id from t)::text and x ->> 'match_kind' = 'mix')
                     from jsonb_array_elements(mm_admin_lists('reports')) x where x ->> 'reported_user_id' = (select ub from t)::text), 'la lista trae la partida');
select mm_admin_resolve_report(id, 'dismiss') from mm_reports where reported_id = (select ub from t) and reporter_id = (select ua from t);
select pg_temp.ok((select count(*) from notifications where ref = 'admin_player_report:' || (select ub from t) and resolution is null) > 0, 'con uno abierto el aviso sigue');
select mm_admin_resolve_report(id, 'warn') from mm_reports where reported_id = (select ub from t) and reporter_id = (select uc from t);
select pg_temp.ok((select count(*) from notifications where ref = 'admin_player_report:' || (select ub from t) and resolution is null) = 0, 'sin abiertos el aviso se resuelve');
-- 5. Reporte desde el mapa jugado de una sala: la sala apunta a la serie mm (el padre) y el reporte va con la sala
insert into matches (id, kind, status) values ('00000000-0000-4000-8000-000000000176', 'mm', 'finished');
update matches set parent_match_id = '00000000-0000-4000-8000-000000000176', parent_side1 = 1 where id = (select match_id from t);
update mm_lobbies set match_id = '00000000-0000-4000-8000-000000000176' where id = (select id from mm_lobbies order by created_at desc limit 1);
select pg_temp.como((select ub from t));
select mm_report_match((select match_id from t), (select a from t), 'afk');
select pg_temp.ok((select lobby_id from mm_reports where reporter_id = (select ub from t) and match_id = (select match_id from t)) is not null, 'lleva la sala');
select pg_temp.ok(match_report_state((select match_id from t)) -> 'done' ? (select a from t)::text, 'queda como reportado');
-- 6. Denuncias de comentarios e imágenes: avisan al soporte también
insert into profile_comment_reports (comment_id, reporter, reason) select id, (select ua from t), 'spam' from profile_comments where author <> (select ua from t) limit 1;
select pg_temp.ok((select count(*) from notifications n where n.type = 'admin_comment_report' and n.resolution is null
                     and n.user_id = (select id from profiles where role = 'support' limit 1)) = 1, 'la denuncia de un comentario avisa al soporte');
update profile_comment_reports set status = 'dismissed' where reporter = (select ua from t);
select pg_temp.ok((select count(*) from notifications where type = 'admin_comment_report' and resolution is null
                     and ref in (select 'admin_comment_report:' || comment_id from profile_comment_reports where reporter = (select ua from t))) = 0, 'resuelta, el aviso se cierra');
insert into profile_media_reports (target, kind, url, reporter, reason) values ((select ub from t), 'avatar', 'https://x/prueba.png', (select ua from t), 'nsfw');
select pg_temp.ok((select count(*) from notifications where ref = 'admin_media_report:' || md5('https://x/prueba.png')) > 0, 'la denuncia de una imagen avisa');
insert into tierlist_reports (target, snapshot, reporter, reason) values ('tierlist', 'x', (select ua from t), 'toxic');
select pg_temp.ok((select count(*) from notifications where type = 'admin_tierlist_report') > 0, 'la denuncia de una tierlist avisa');
select pg_temp.ok(notification_category('admin_media_report') = 'admin', 'categoría admin');
rollback;
