-- Inversa del replanteo 199: el bando de una PCW vuelve a ser solo lo que se copió al publicar u ofertar.
begin;

create or replace function public.match_roster(p_match uuid, p_team uuid) returns setof uuid
  language sql stable security definer set search_path = public as $$
  select r.player_id from matches m join tournament_registration_players r on r.event_id = m.event_id and r.team_id = p_team
   where m.id = p_match and m.event_id is not null
  union
  select tm.player_id from matches m join team_members tm on tm.team_id = p_team and tm.left_at is null
   where m.id = p_match and m.event_id is null
$$;

create or replace function public.is_match_participant(p_match uuid) returns boolean
  language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from matches m join teams t on t.id in (m.team1, m.team2)
     where m.id = p_match and (t.captain_id = auth.uid() or t.owner_id = auth.uid()
       or exists (select 1 from team_members tm join players p on p.id = tm.player_id
                   where tm.team_id = t.id and tm.left_at is null and p.user_id = auth.uid())))
$$;

commit;
