-- Prueba del replanteo 199 sobre la copia local, en una transacción con rollback:
create temp table caso as
  select gen_random_uuid() as m, gen_random_uuid() as s1, gen_random_uuid() as s2, t.id as parent
    from teams t where t.kind = 'official' and t.game = 'v34' and t.dissolved_at is null
     and (select count(*) from team_members x where x.team_id = t.id and x.left_at is null) >= 8
   order by t.name limit 1;
insert into teams (id, name, tag, kind, game, parent_team_id) select s1, 'QA equipo', 'PCW', 'pcw', 'v34', parent from caso;
insert into teams (id, name, tag, kind, game) select s2, 'QA mix', 'PCW', 'pcw', 'v34' from caso;
-- Bando 1: 7 copiados del equipo. Bando 2: un mix, con un miembro del equipo que juega para el otro lado.
create temp table miembros as select player_id, row_number() over (order by player_id) n from team_members, caso where team_id = parent and left_at is null;
insert into team_members (team_id, player_id, joined_at) select s1, player_id, now() from miembros, caso where n <= 6;
insert into team_members (team_id, player_id, joined_at) select s2, player_id, now() from miembros, caso where n = 7;
insert into matches (id, team1, team2, status, best_of, kind) select m, s1, s2, 'upcoming', 3, 'pcw' from caso;
select 'antes: plantel del bando' as que, (select count(*) from match_roster(m, s1)) as hay, 6 as esperado from caso;
\ir ../../../../supabase/replanteo/199_pcw_plantel_entero.sql
select 'despues: todo el equipo menos el que juega para el otro' as que, (select count(*) from match_roster(m, s1)) as hay,
       (select count(*) from miembros) - 1 as esperado from caso;
select 'el mix no cambia' as que, (select count(*) from match_roster(m, s2)) as hay, 1 as esperado from caso;
select 'nadie en los dos bandos' as que, count(*) as hay, 0 as esperado from caso, match_roster(m, s1) a, match_roster(m, s2) b where a = b;
