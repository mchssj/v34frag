-- 195: una sala de un modo sin ELO (mm_mode_settings.affects_elo) no mueve el ELO (docs/bitacora/2026-12-19-modo-sin-elo).
-- Hasta ahora ese ajuste solo escondía los puntos en juego: el resultado se aplicaba igual.

begin;

do $$
declare
  d text := replace(pg_get_functiondef('public.elo_apply_match_base(uuid)'::regprocedure), E'\r', '');
  a constant text := E'  if exists (select 1 from match_player_stats where match_id = p_match and elo_after is not null) then return; end if;\n';
begin
  if position('(replanteo 195)' in d) > 0 then raise exception 'replanteo 195: ya se aplicó'; end if;
  if position(a in d) = 0 then raise exception 'replanteo 195: no se encontró dónde va'; end if;
  execute replace(d, a, E'  -- (replanteo 195) ni las partidas de una sala de un modo sin ELO\n'
    || E'  if exists (select 1 from matches g join mm_lobbies l on l.match_id = g.parent_match_id where g.id = p_match and not l.affects_elo) then return; end if;\n' || a);
end $$;

commit;
