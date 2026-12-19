-- 191: la cola de cada juego por separado (docs/bitacora/2026-12-18-cola-por-juego, Daniel 2026-12-18). Va después del 190.
-- mm_my_live y mm_summary suman `queue_by_game` (cuántos buscan, activos, en vivo y niveles de cada juego) y el aviso en
-- vivo, `servers.by_game`. Lo que ya devolvían queda igual: la web desplegada lo sigue usando.
-- Respaldo en replanteo191_respaldo, para la inversa (reversas/191_cola_por_juego.sql).

begin;

do $$ begin
  if to_regclass('public.replanteo191_respaldo') is not null then raise exception 'replanteo 191: ya se aplicó'; end if;
  if to_regclass('public.replanteo190_respaldo') is null then raise exception 'replanteo 191: falta el 190'; end if;
end $$;

create table public.replanteo191_respaldo (
  orden int generated always as identity primary key, firma text not null unique, def text not null);
alter table public.replanteo191_respaldo enable row level security;
revoke all on public.replanteo191_respaldo from public, anon, authenticated;

create or replace function pg_temp.reemplazar(fn regprocedure, cambios text[][]) returns void language plpgsql as $$
declare d text := replace(pg_get_functiondef(fn), E'\r', ''); i int; a text; b text;
begin
  insert into public.replanteo191_respaldo (firma, def) values (fn::text, pg_get_functiondef(fn));
  for i in 1 .. array_length(cambios, 1) loop
    a := replace(cambios[i][1], E'\r', ''); b := replace(cambios[i][2], E'\r', '');
    if position(a in d) = 0 then raise exception 'replanteo 191: en % no se encontró: %', fn, left(a, 120); end if;
    d := replace(d, a, b);
  end loop;
  execute d;
end $$;

-- Todos los juegos vienen siempre, aunque nadie esté buscando: un 0 no es lo mismo que no saberlo.
create function public.mm_queue_by_game() returns jsonb
language sql stable security definer set search_path to 'public' as $$
  with cola as (
    select g.game, q.user_id, elo_level(q.elo) nivel from mm_queue q join game_modes g on g.code = q.mode
  ), salas as (
    select g.game, l.id, l.status from mm_lobbies l join game_modes g on g.code = l.mode where l.status not in ('finished', 'cancelled')
  ), activos as (
    select game, user_id from cola union select s.game, lp.user_id from salas s join mm_lobby_players lp on lp.lobby_id = s.id
  )
  select coalesce(jsonb_object_agg(j.code, jsonb_build_object(
    'size', (select count(*) from cola where game = j.code),
    'active_players', (select count(distinct user_id) from activos where game = j.code),
    'live_matches', (select count(*) from salas where game = j.code and status = 'live'),
    'levels', jsonb_build_array(
      jsonb_build_object('label', 'Nivel 1 a 3', 'count', (select count(*) from cola where game = j.code and nivel between 1 and 3)),
      jsonb_build_object('label', 'Nivel 4 a 7', 'count', (select count(*) from cola where game = j.code and nivel between 4 and 7)),
      jsonb_build_object('label', 'Nivel 8 a 10', 'count', (select count(*) from cola where game = j.code and nivel >= 8))))), '{}')
  from games j $$;
revoke all on function public.mm_queue_by_game() from public, anon, authenticated;
grant execute on function public.mm_queue_by_game() to service_role;

select pg_temp.reemplazar('public.mm_summary()', array[
  [$a$  select jsonb_build_object(
    'size',$a$, $b$  select jsonb_build_object(
    'queue_by_game', mm_queue_by_game(), -- (replanteo 191)
    'size',$b$],
  [$a$        'free', (select count(*) from game_servers s where server_is_free(s.id, 'mm'))),$a$,
   $b$        'free', (select count(*) from game_servers s where server_is_free(s.id, 'mm')),
        'by_game', (select coalesce(jsonb_object_agg(g.game, jsonb_build_object('total', g.total, 'free', g.free)), '{}')
            from (select s.game, count(*) total, count(*) filter (where server_is_free(s.id, 'mm')) free
                    from game_servers s where s.mm_enabled and s.active group by s.game) g)) /* replanteo 191 */,$b$]]);

-- La lista de quiénes buscan trae hasta 50 de cada juego: con un tope común, la cola de uno podía tapar la del otro.
select pg_temp.reemplazar('public.mm_my_live(boolean,text)', array[
  [$a$    'queue_size', (select count(*) from mm_queue),$a$,
   $b$    'queue_size', (select count(*) from mm_queue),
    'queue_by_game', mm_queue_by_game(), -- (replanteo 191)$b$],
  [$a$from (select p.id, p.nick, q3.elo, q3.mode, q3.joined_at from mm_queue q3 join players p on p.id = q3.player_id order by q3.joined_at limit 50) x)$a$,
   $b$from (select p.id, p.nick, q3.elo, q3.mode, q3.joined_at, row_number() over (partition by g3.game order by q3.joined_at) n
                              from mm_queue q3 join players p on p.id = q3.player_id join game_modes g3 on g3.code = q3.mode) x where x.n <= 50)$b$]]);

commit;
