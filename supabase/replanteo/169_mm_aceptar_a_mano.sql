-- Replanteo 169: aceptar la partida a mano (plan docs/bitacora/2026-11-29-aceptar-a-mano, planteado por Kyan).
--   1. mm_lobby_players.accept_ms: cuántos ms pasaron desde que se armó la sala hasta que el jugador tocó Aceptar.
--      Null para el VIP que se acepta solo (89) y para los reemplazos (75). Se rellena la historia.
--   2. mm_accept() no cuenta una aceptación que llega antes de 800 ms (nadie reacciona tan rápido: en 3.440
--      aceptaciones a mano la más rápida tardó 1,25 s). No da error, para que el intento quede anotado en
--      mm_lobby_players.accept_too_fast; el jugador sigue sin aceptar y puede volver a tocar.
--   3. mm_admin_accept_times(días): por jugador, para la pestaña Aceptaciones de Administración › Matchmaking (admin).
-- La sala nace en 'accepting' y no vuelve a ese estado: mm_lobbies.created_at es cuándo empezó a aceptarse.
-- Se aplica después de la 168 (en feat/frontend-fase-1 y feat/mm-claim-en-sala, después de la 155).
begin;

do $$
begin
  if exists (select 1 from information_schema.columns where table_name = 'mm_lobby_players' and column_name = 'accept_ms') then
    raise exception 'replanteo 169: mm_lobby_players.accept_ms ya existe (¿ya se aplicó?)';
  end if;
end $$;

create or replace function pg_temp.reemplazar(fn regprocedure, cambios text[][]) returns void language plpgsql as $$
declare d text := pg_get_functiondef(fn); i int; a text; b text;
begin
  for i in 1 .. array_length(cambios, 1) loop
    -- Sin \r: con el archivo en CRLF (autocrlf), los textos de varias líneas no coincidirían con la función.
    a := replace(cambios[i][1], E'\r', ''); b := replace(cambios[i][2], E'\r', '');
    if position(a in d) = 0 then
      raise exception 'replanteo 169: en % no se encontró: %', fn, left(a, 80);
    end if;
    d := replace(d, a, b);
  end loop;
  execute d;
end $$;

-- ---------- 1. Cuánto tardó cada uno ----------

alter table public.mm_lobby_players
  add column accept_ms integer check (accept_ms >= 0),
  add column accept_too_fast smallint not null default 0 check (accept_too_fast >= 0);
comment on column public.mm_lobby_players.accept_ms is
  'Ms desde que se armó la sala (mm_lobbies.created_at) hasta que tocó Aceptar. Null: VIP aceptado solo, reemplazo o sin aceptar (replanteo 169)';
comment on column public.mm_lobby_players.accept_too_fast is
  'Cuántas veces tocó Aceptar antes de 800 ms (no se contaron; replanteo 169)';

-- La historia: las aceptadas después de crearse la sala y dentro del plazo. El VIP automático queda afuera (su
-- accepted_at es igual a created_at, misma transacción) y el reemplazo también (entra con la partida en curso).
update public.mm_lobby_players lp
   set accept_ms = least((extract(epoch from lp.accepted_at - l.created_at) * 1000)::bigint, 2147483647)::int
  from public.mm_lobbies l
 where l.id = lp.lobby_id and lp.accepted_at > l.created_at
   and (l.accept_deadline is null or lp.accepted_at <= l.accept_deadline)
   and lp.replaces_user_id is null;

-- ---------- 2. El tiempo mínimo ----------

select pg_temp.reemplazar('public.mm_accept()', array[
  [$q$  if l.accept_deadline <= now() then raise exception 'Se terminó el tiempo para aceptar'; end if;
  update mm_lobby_players set accepted_at = coalesce(accepted_at, now()) where lobby_id = v_lobby and user_id = auth.uid();$q$,
   $q$  if l.accept_deadline <= now() then raise exception 'Se terminó el tiempo para aceptar'; end if;
  -- (replanteo 169) Antes de 800 ms no lo pudo tocar una persona: no cuenta, queda anotado y puede volver a tocar.
  -- Sin error, para que la anotación no se deshaga con la transacción.
  v_ms := least((extract(epoch from now() - l.created_at) * 1000)::bigint, 2147483647)::int;
  if v_ms < 800 then
    update mm_lobby_players set accept_too_fast = least(accept_too_fast + 1, 32767)
     where lobby_id = v_lobby and user_id = auth.uid() and accepted_at is null;
    return;
  end if;
  update mm_lobby_players set accepted_at = coalesce(accepted_at, now()),
         accept_ms = case when accepted_at is null then v_ms else accept_ms end
   where lobby_id = v_lobby and user_id = auth.uid();$q$],
  [$q$  l mm_lobbies%rowtype;
begin$q$,
   $q$  l mm_lobbies%rowtype;
  v_ms int;
begin$q$]]);

-- ---------- 3. La pestaña Aceptaciones ----------

-- Una fila por jugador con alguna aceptación a mano (o un intento antes de tiempo) en los últimos p_days días.
-- Las señales son avisos para mirar, no sancionan: muy_rapido (alguna antes de 800 ms), rapido (mediana bajo 1,5 s,
-- con al menos 3) y parejo (al menos 5 y dispersión bajo 500 ms). En la copia de producción del 2026-11-20 nadie
-- tenía mediana bajo 3 s ni dispersión bajo 3,6 s.
create function public.mm_admin_accept_times(p_days integer default 30)
  returns table (user_id uuid, player_id uuid, nick text, accepts integer, median_ms integer, min_ms integer,
                 spread_ms integer, fast integer, too_fast integer, last_at timestamptz, signals text[],
                 has_signals boolean, search text)
  language plpgsql stable security definer set search_path = public as $$
begin
  if not coalesce(is_admin(), false) then raise exception 'Solo admins' using errcode = '42501'; end if;
  return query
    with t as (
      select lp.user_id, lp.player_id, lp.accept_ms, lp.accept_too_fast, coalesce(lp.accepted_at, l.created_at) as at
        from mm_lobby_players lp
        join mm_lobbies l on l.id = lp.lobby_id
       where l.created_at > now() - make_interval(days => greatest(1, least(coalesce(p_days, 30), 365)))
         and (lp.accept_ms is not null or lp.accept_too_fast > 0)
    ), g as (
      select t.user_id, (array_agg(t.player_id order by t.at desc))[1] as player_id,
             count(t.accept_ms)::int as accepts,
             round(percentile_cont(0.5) within group (order by t.accept_ms))::int as median_ms,
             min(t.accept_ms) as min_ms,
             round(stddev_samp(t.accept_ms))::int as spread_ms,
             count(*) filter (where t.accept_ms < 1500)::int as fast,
             coalesce(sum(t.accept_too_fast), 0)::int as too_fast,
             max(t.at) as last_at
        from t group by t.user_id
    ), s as (
      select g.*, array_remove(array[
               case when g.too_fast > 0 then 'muy_rapido' end,
               case when g.accepts >= 3 and g.median_ms < 1500 then 'rapido' end,
               case when g.accepts >= 5 and g.spread_ms < 500 then 'parejo' end], null) as signals
        from g
    )
    select s.user_id, s.player_id, p.nick, s.accepts, s.median_ms, s.min_ms, s.spread_ms, s.fast, s.too_fast,
           s.last_at, s.signals, cardinality(s.signals) > 0, lower(coalesce(p.nick, '') || ' ' || coalesce(p.steam_id, ''))
      from s left join players p on p.id = s.player_id;
end $$;

revoke all on function public.mm_admin_accept_times(integer) from public, anon;
grant execute on function public.mm_admin_accept_times(integer) to authenticated;

notify pgrst, 'reload schema';
commit;
