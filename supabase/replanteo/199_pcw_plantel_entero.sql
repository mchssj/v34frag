-- Replanteo 199: en una PCW como equipo entra cualquiera del equipo
-- (plan docs/bitacora/2026-12-28-pcw-plantel-y-serie, pedido por Daniel el 2026-12-28).
-- El bando de una PCW copia hasta 7 jugadores al publicar u ofertar: con un equipo más grande, los demás quedaban afuera.
--   1. match_roster: en una PCW suma a los miembros actuales del equipo oficial del bando (teams.parent_team_id), salvo a
--      quien juega para el otro bando. La usan el servidor (t1/t2 de la reserva y de !match), el vínculo de cada mapa, los
--      avisos y quién ve la contraseña.
--   2. is_match_participant: los reconoce (chat de la sala).
-- Sin cambio de firma. Va después del 198 (csgo_port/supabase).
-- Inversa: docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/199_pcw_plantel_entero.sql.
begin;

create or replace function public.match_roster(p_match uuid, p_team uuid) returns setof uuid
  language sql stable security definer set search_path = public as $$
  select r.player_id from matches m join tournament_registration_players r on r.event_id = m.event_id and r.team_id = p_team
   where m.id = p_match and m.event_id is not null
  union
  select tm.player_id from matches m join team_members tm on tm.team_id = p_team and tm.left_at is null
   where m.id = p_match and m.event_id is null
  union
  -- (replanteo 199) PCW como equipo: todo el equipo oficial, no solo los que se copiaron al bando
  select tm.player_id from matches m
    join teams s on s.id = p_team
    join team_members tm on tm.team_id = s.parent_team_id and tm.left_at is null
   where m.id = p_match and m.kind = 'pcw'
     and not exists (select 1 from team_members o
                      where o.team_id in (m.team1, m.team2) and o.team_id <> p_team and o.left_at is null
                        and o.player_id = tm.player_id)
$$;

create or replace function public.is_match_participant(p_match uuid) returns boolean
  language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from matches m join teams t on t.id in (m.team1, m.team2)
     where m.id = p_match and (t.captain_id = auth.uid() or t.owner_id = auth.uid()
       or exists (select 1 from team_members tm join players p on p.id = tm.player_id
                   where tm.team_id = t.id and tm.left_at is null and p.user_id = auth.uid())
       or (m.kind = 'pcw' and match_my_side(m.id) > 0)))   -- (replanteo 199)
$$;

commit;
