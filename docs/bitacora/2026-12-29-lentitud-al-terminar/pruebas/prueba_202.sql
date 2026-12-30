-- Pruebas del 202. Las llama c202.sh, que guarda antes lo que daba la base sin el 202 (tablas temporales).
\echo -- MAL = algo cambió
select case when count(*) = 0 then 'OK ' else 'MAL' end || '  clutches de todas las fichas y juegos iguales'
  from ((table c0 except all select * from player_clutches_by_game) union all (select * from player_clutches_by_game except all table c0)) x;
select case when count(*) = 0 and (select count(*) from t0) > 0 then 'OK ' else 'MAL' end || '  tarjetas iguales salvo el mapa favorito en un empate (' || (select count(*) from t0) || ')'
  from t0 where t0.c - 'fav_map' is distinct from mm_player_card(t0.p, t0.u, t0.lp, t0.g) - 'fav_map';
select case when count(*) = 0 then 'OK ' else 'MAL' end || '  mapa favorito: el mismo porcentaje de victorias'
  from t0 where t0.c #> '{fav_map,win_pct}' is distinct from mm_player_card(t0.p, t0.u, t0.lp, t0.g) #> '{fav_map,win_pct}';
select case when count(*) = 0 then 'OK ' else 'MAL' end || '  ELO de todas las fichas igual' from e0 where e is distinct from mm_player_elo(id);
select case when count(*) = 0 then 'OK ' else 'MAL' end || '  permisos de las funciones y la vista iguales'
  from ((table a0 except table a1) union all (table a1 except table a0)) x;
select pg_temp.ver('v1');
select case when a.ids is not distinct from d.ids then 'OK ' else 'MAL' end || '  ' || a.quien || ' ve las mismas partidas (' || coalesce(cardinality(a.ids), 0) || ')'
  from v0 a join v1 d using (quien) order by 1;
-- Que la prueba distinga: los que no son staff ven menos partidas, y cada organizador ve las suyas.
select case when (select cardinality(ids) from v0 where quien = 'sin sesión') < (select cardinality(ids) from v0 where quien = 'moderador')
             and (select cardinality(ids) from v0 where quien = 'sin sesión') < (select cardinality(ids) from v0 where quien = 'organizador dueño')
             and (select ids from v0 where quien = 'sin sesión') = (select ids from v0 where quien = 'otro organizador')
       then 'OK ' else 'MAL' end || '  la prueba de permisos distingue los roles';
