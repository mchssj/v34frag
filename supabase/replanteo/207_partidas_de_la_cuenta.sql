-- 207: las partidas de una cuenta sin leer las de todos (docs/bitacora/2026-12-31-partidas-de-la-cuenta).
--   ac_user_matches sacaba el número de player_overview, que agrupa las estadísticas de todos, y mm_my_live la llama 3 veces.
--   El mismo número. Va después de la 163; no depende de la 205 ni de la 206. Sin cambios de firma ni de permisos.
--   Inversa en docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/207_partidas_de_la_cuenta.sql

begin;
set local lock_timeout = '5s';

-- Partidas de la ficha de la cuenta: las mismas que player_overview.maps (terminadas y de v34). Sin ficha: 0.
create or replace function public.ac_user_matches(p_user uuid) returns integer
  language sql stable security definer set search_path = public as $$
  select count(*)::integer
    from players p
    join match_player_stats s on s.player_id = p.id
    join matches m on m.id = s.match_id
   where p.user_id = p_user and m.status = 'finished' and m.game = 'v34' $$;

commit;
