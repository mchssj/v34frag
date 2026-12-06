#!/usr/bin/env bash
# Simula a los demás jugadores de un torneo con draft, SOLO en la base local (Docker), para probarlo en el navegador.
# Cada acción se hace "como" la cuenta de ese jugador (request.jwt.claims), igual que en prueba_173.sql.
# Nunca actúa como el organizador del torneo ni como el nick de SIN=<nick> (tu cuenta): eso lo haces tú en la web.
#
#   simular.sh anotar     <torneo> [n]   n jugadores invitados dicen "Juego" (por defecto 34)
#   simular.sh capitanes  <torneo>       los capitanes invitados aceptan
#   simular.sh rechazar   <torneo>       el primer capitán invitado rechaza (sube el siguiente)
#   simular.sh elegir     <torneo> [n]   el capitán de turno elige al mejor del bombo, n veces (por defecto 1)
#   simular.sh suplentes  <torneo>       cada capitán sin suplente elige uno de los libres
#   simular.sh estado     <torneo>       resumen del draft
set -euo pipefail
DB=supabase_db_v34frag-api
cmd=${1:?falta la acción}; ev=${2:?falta el id del torneo}; n=${3:-}

psql() { docker exec -i "$DB" psql -U postgres -v ON_ERROR_STOP=1 -At; }

pre="
create function pg_temp.como(p_user uuid) returns void language sql as \$\$
  select set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true) \$\$;
"

case "$cmd" in
  anotar) n=${n:-34}; psql <<SQL
begin;
$pre
do \$\$ declare x record; i int := 0; begin
  for x in select e.player_id, p.user_id from event_draft_entries e join players p on p.id = e.player_id
            join events ev on ev.id = e.event_id
           where e.event_id = '$ev' and e.status = 'invited' and p.user_id is distinct from ev.organizer_id and p.nick is distinct from '${SIN:-}'
           order by random() limit $n loop
    perform pg_temp.como(x.user_id); perform draft_signup('$ev', true); i := i + 1;
  end loop;
  raise notice 'Se anotaron %', i;
end \$\$;
commit;
SQL
  ;;
  capitanes|rechazar) psql <<SQL
begin;
$pre
do \$\$ declare x record; i int := 0; begin
  for x in select c.player_id, p.user_id from event_draft_captains c join players p on p.id = c.player_id
            join events ev on ev.id = c.event_id
           where c.event_id = '$ev' and c.status = 'invited' and p.user_id is distinct from ev.organizer_id and p.nick is distinct from '${SIN:-}'
           order by c.player_id limit case when '$cmd' = 'rechazar' then 1 else 100 end loop
    perform pg_temp.como(x.user_id); perform draft_captain_answer('$ev', '$cmd' = 'capitanes'); i := i + 1;
  end loop;
  raise notice '% capitanes respondieron', i;
end \$\$;
commit;
SQL
  ;;
  elegir) n=${n:-1}; psql <<SQL
begin;
$pre
do \$\$ declare s jsonb; cap uuid; usr uuid; v_pot text; y uuid; i int; begin
  for i in 1..$n loop
    s := draft_state('$ev');
    if s->>'status' <> 'picking' then raise notice 'El draft no está eligiendo (%)', s->>'status'; exit; end if;
    cap := (s->'current'->>'player_id')::uuid; v_pot := s->>'pot';
    select p.user_id into usr from players p where p.id = cap;
    if usr = (select organizer_id from events where id = '$ev') or (select nick from players where id = cap) = '${SIN:-}' then raise notice 'Te toca a ti: elige en la web'; exit; end if;
    select pl.player_id into y from event_draft_pool pl where pl.event_id = '$ev' and pl.pot = v_pot
       and not exists (select 1 from event_draft_picks k where k.event_id = pl.event_id and k.player_id = pl.player_id)
     order by pl.place limit 1;
    perform pg_temp.como(usr); perform draft_pick('$ev', y);
    raise notice 'Turno %: % eligió a %', s->>'turn', s->'current'->>'nick', (select nick from players where id = y);
  end loop;
end \$\$;
commit;
SQL
  ;;
  suplentes) psql <<SQL
begin;
$pre
do \$\$ declare x record; y uuid; begin
  for x in select c.player_id, p.user_id from event_draft_captains c join players p on p.id = c.player_id
            join events ev on ev.id = c.event_id
           where c.event_id = '$ev' and c.status = 'accepted' and p.user_id is distinct from ev.organizer_id and p.nick is distinct from '${SIN:-}'
             and not exists (select 1 from event_draft_picks k where k.event_id = c.event_id and k.team_id = c.team_id and k.sub) loop
    select f into y from draft_free_players('$ev') f limit 1;
    exit when y is null;
    perform pg_temp.como(x.user_id); perform draft_pick_sub('$ev', y);
    raise notice 'Suplente: %', (select nick from players where id = y);
  end loop;
end \$\$;
commit;
SQL
  ;;
  estado) psql <<SQL
select jsonb_pretty(jsonb_build_object('status', s->'status', 'teams', s->'teams', 'signed_up', s->'signed_up',
  'turn', s->'turn', 'pot', s->'pot', 'current', s->'current'->'nick', 'turn_ends_at', s->'turn_ends_at'))
  from draft_state('$ev') s;
SQL
  ;;
  *) echo "Acción desconocida: $cmd" >&2; exit 1 ;;
esac
