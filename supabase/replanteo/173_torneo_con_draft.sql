-- 173: torneo con draft de capitanes (bitácora docs/bitacora/2026-12-03-torneo-con-draft/, Daniel y Kyan 2026-12-04).
--
--   1. events.team_source ('signup' o 'draft'), teams.kind 'draft' y teams.draft_event_id.
--   2. Tablas event_drafts, event_draft_entries, event_draft_pool, event_draft_overrides, event_draft_override_log,
--      event_draft_captains y event_draft_picks, con RLS: lo público se ve con el torneo; lo del organizador, con
--      can_manage_event. team_name_reports (reportes del nombre de cualquier equipo).
--   3. Inscripción: al aprobarse el torneo (y no estar en testing) se invita a todos los del ranking de la temporada
--      (con cuenta y sin baneo); draft_invite_new() invita a los que entran y saca a los que salen; draft_signup.
--   4. Cierre: N = anotados ÷ 5 (con tope y, en eliminación, potencia de 2); la foto del puntaje (50 % percentil del
--      ELO de la temporada y 50 % del rating ajustado de los últimos 30 mixes) en event_draft_pool; categorías
--      (capitanes, bombo 1, bombo 2, libres) con cambios a mano que quedan fijos; capitanes que aceptan o rechazan.
--   5. Draft en serpiente (el capitán más débil primero), en vivo o por turnos, con elección al azar al vencer el
--      turno, pausa, fase de suplentes sin orden (el primero se lo queda) y el cierre, que inscribe los equipos.
--   6. Nombre único entre los oficiales y los de draft activos (team_name_taken) en team_create, team_rename y
--      team_staff_rename; el capitán de un equipo de draft lo cambia sin la espera de rename_days; Moderar equipos ve
--      los de draft (admin_team_list suma kind, draft_event_id y name_reports_open).
--   7. Avisos draft_* (torneos) y admin_team_name_report (admin).
-- Va después de la 172. Inversa: docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/173_torneo_con_draft.sql.
begin;

do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'events' and column_name = 'team_source') then
    raise exception 'replanteo 173: ya se aplicó (events.team_source existe)';
  end if;
  if to_regprocedure('public.team_staff_begin(uuid,text,boolean)') is null or to_regclass('public.season_live_standings') is null
     or to_regprocedure('public.notifications_resolve(text,text)') is null then
    raise exception 'replanteo 173: faltan la 43 (Moderar equipos), la 24 (temporadas) o la 28 (notificaciones)';
  end if;
end $$;

create or replace function pg_temp.reemplazar(fn regprocedure, cambios text[][]) returns void language plpgsql as $$
declare d text := pg_get_functiondef(fn); i int; a text; b text;
begin
  if position('replanteo 173' in d) > 0 then
    raise exception 'replanteo 173: % ya está aplicado', fn;
  end if;
  for i in 1 .. array_length(cambios, 1) loop
    -- Sin \r: con el archivo en CRLF (autocrlf), los textos de varias líneas no coincidirían con la función.
    a := replace(cambios[i][1], E'\r', ''); b := replace(cambios[i][2], E'\r', '');
    if position(a in d) = 0 then
      raise exception 'replanteo 173: en % no se encontró: %', fn, left(a, 80);
    end if;
    if position(a in substr(d, position(a in d) + 1)) > 0 then
      raise exception 'replanteo 173: el fragmento aparece más de una vez en %: %', fn, left(a, 80);
    end if;
    d := replace(d, a, b);
  end loop;
  execute d;
end $$;

-- =====================================================================================================
-- 1. Columnas
-- =====================================================================================================
alter table public.events
  add column team_source text not null default 'signup' constraint events_team_source_check check (team_source in ('signup', 'draft'));
comment on column public.events.team_source is 'Cómo se arman los equipos: signup (se inscriben equipos) o draft (draft de capitanes). Replanteo 173';

alter table public.teams drop constraint teams_kind_check;
alter table public.teams add constraint teams_kind_check check (kind in ('official', 'pcw', 'historic', 'draft'));
alter table public.teams add column draft_event_id uuid references public.events(id) on delete set null;
create index teams_draft_event on public.teams (draft_event_id) where draft_event_id is not null;
comment on column public.teams.draft_event_id is 'El torneo del que salió un equipo de draft (kind = draft). Replanteo 173';

-- =====================================================================================================
-- 2. Tablas
-- =====================================================================================================
create table public.event_drafts (
  event_id          uuid primary key references public.events(id) on delete cascade,
  status            text not null default 'preparing'
                    check (status in ('preparing', 'signup', 'short', 'built', 'captains', 'ready', 'picking', 'paused', 'subs', 'closed')),
  mode              text not null default 'live' check (mode in ('live', 'turns')),
  max_teams         int not null default 8 check (max_teams between 2 and 32),
  teams             int check (teams between 2 and 32),
  signup_closes_at  timestamptz not null,
  turn_seconds      int not null default 80 check (turn_seconds between 20 and 172800),
  captain_hours     int not null default 2 check (captain_hours between 1 and 72),
  pot_size          int not null default 3 check (pot_size between 2 and 5),
  subs_seconds      int not null default 300 check (subs_seconds between 60 and 259200),
  scheduled_at      timestamptz,
  turn              int,
  turn_ends_at      timestamptz,
  paused_at         timestamptz,
  paused_left       interval,
  subs_ends_at      timestamptz,
  snapshot_at       timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
comment on table public.event_drafts is 'Un draft de capitanes por torneo (events.team_source = draft): configuración, estado y reloj. Replanteo 173';

create table public.event_draft_entries (
  event_id    uuid not null references public.event_drafts(event_id) on delete cascade,
  player_id   uuid not null references public.players(id) on delete cascade,
  status      text not null default 'invited' check (status in ('invited', 'accepted', 'declined', 'dropped')),
  invited_at  timestamptz not null default now(),
  answered_at timestamptz,
  primary key (event_id, player_id)
);
comment on table public.event_draft_entries is 'Invitación y respuesta de cada jugador del ranking (dropped: salió del ranking). Replanteo 173';

create table public.event_draft_pool (
  event_id   uuid not null references public.event_drafts(event_id) on delete cascade,
  player_id  uuid not null references public.players(id) on delete cascade,
  elo        int not null,
  rating     numeric,
  rating_adj numeric not null,
  mixes      int not null,
  score      numeric not null,
  place      int not null,
  pot        text check (pot in ('captain', 'pot1', 'pot2', 'free')),
  manual     boolean not null default false,
  primary key (event_id, player_id)
);
comment on table public.event_draft_pool is 'La foto del puntaje al cierre de la inscripción y la categoría de cada anotado (manual: fijada a mano). Replanteo 173';

create table public.event_draft_overrides (
  event_id   uuid not null references public.event_drafts(event_id) on delete cascade,
  player_id  uuid not null references public.players(id) on delete cascade,
  category   text not null check (category in ('captain', 'pot1', 'pot2', 'free')),
  changed_by uuid references auth.users(id) on delete set null,
  changed_at timestamptz not null default now(),
  primary key (event_id, player_id)
);
comment on table public.event_draft_overrides is 'Categorías fijadas a mano por el organizador. Replanteo 173';

create table public.event_draft_override_log (
  id            bigint generated always as identity primary key,
  event_id      uuid not null references public.event_drafts(event_id) on delete cascade,
  player_id     uuid not null references public.players(id) on delete cascade,
  from_category text,
  to_category   text,
  changed_by    uuid references auth.users(id) on delete set null,
  changed_at    timestamptz not null default now()
);
create index event_draft_override_log_event on public.event_draft_override_log (event_id, changed_at);
comment on table public.event_draft_override_log is 'Registro de los cambios de categoría a mano (to_category null: volvió a la del puntaje). Replanteo 173';

create table public.event_draft_captains (
  event_id    uuid not null references public.event_drafts(event_id) on delete cascade,
  player_id   uuid not null references public.players(id) on delete cascade,
  status      text not null default 'invited' check (status in ('invited', 'accepted', 'declined', 'expired')),
  invited_at  timestamptz not null default now(),
  expires_at  timestamptz not null,
  answered_at timestamptz,
  pick_order  int,
  team_id     uuid references public.teams(id) on delete set null,
  primary key (event_id, player_id)
);
comment on table public.event_draft_captains is 'Aviso de capitán y respuesta; pick_order 1 elige primero (el de menor puntaje). Replanteo 173';

create table public.event_draft_picks (
  id                 bigint generated always as identity primary key,
  event_id           uuid not null references public.event_drafts(event_id) on delete cascade,
  turn               int,
  round              int,
  captain_id         uuid not null references public.players(id) on delete cascade,
  team_id            uuid references public.teams(id) on delete set null,
  player_id          uuid not null references public.players(id) on delete cascade,
  pot                text not null check (pot in ('pot1', 'pot2', 'free')),
  auto               boolean not null default false,
  sub                boolean not null default false,
  added_by_organizer boolean not null default false,
  created_by         uuid references auth.users(id) on delete set null,
  created_at         timestamptz not null default now(),
  unique (event_id, player_id),
  unique (event_id, turn)
);
comment on table public.event_draft_picks is 'Cada elección del draft (sub: suplente; auto: al azar por el reloj). Uno por jugador y torneo. Replanteo 173';

create table public.team_name_reports (
  id          uuid primary key default gen_random_uuid(),
  team_id     uuid not null references public.teams(id) on delete cascade,
  name        text not null,
  reporter    uuid not null references auth.users(id) on delete cascade,
  reason      text not null check (reason in ('offensive', 'impersonation', 'other')),
  note        text check (char_length(note) <= 300),
  created_at  timestamptz not null default now(),
  status      text not null default 'open' check (status in ('open', 'dismissed', 'renamed')),
  resolved_by uuid references auth.users(id) on delete set null,
  resolved_at timestamptz,
  unique (team_id, name, reporter)
);
create index team_name_reports_status on public.team_name_reports (status, created_at desc);
comment on table public.team_name_reports is 'Reportes del nombre de un equipo (si el nombre cambia, el reporte queda sobre el viejo). Replanteo 173';

-- RLS. Lo que se lee directo; todo lo que escribe va por funciones.
alter table public.event_drafts enable row level security;
alter table public.event_draft_entries enable row level security;
alter table public.event_draft_pool enable row level security;
alter table public.event_draft_overrides enable row level security;
alter table public.event_draft_override_log enable row level security;
alter table public.event_draft_captains enable row level security;
alter table public.event_draft_picks enable row level security;
alter table public.team_name_reports enable row level security;
revoke all on public.event_drafts, public.event_draft_entries, public.event_draft_pool, public.event_draft_overrides,
              public.event_draft_override_log, public.event_draft_captains, public.event_draft_picks,
              public.team_name_reports from anon, authenticated;
grant select on public.event_drafts, public.event_draft_entries, public.event_draft_pool, public.event_draft_captains,
                public.event_draft_picks to anon, authenticated;
grant select on public.event_draft_overrides, public.event_draft_override_log to authenticated;

create policy event_drafts_ver on public.event_drafts for select to anon, authenticated using (event_visible(event_id));
-- Los anotados son públicos; las invitaciones y los que no juegan, solo para el propio jugador y quien gestiona.
create policy event_draft_entries_ver on public.event_draft_entries for select to anon, authenticated
  using (event_visible(event_id) and (status = 'accepted' or can_manage_event(event_id)
         or player_id in (select id from players where user_id = auth.uid())));
-- El puntaje y el bombo, públicos desde que los capitanes aceptaron (listo); antes, solo quien gestiona.
create policy event_draft_pool_ver on public.event_draft_pool for select to anon, authenticated
  using (event_visible(event_id) and (can_manage_event(event_id) or exists (
    select 1 from event_drafts d where d.event_id = event_draft_pool.event_id and d.status in ('ready', 'picking', 'paused', 'subs', 'closed'))));
-- Quién no aceptó ser capitán no se publica.
create policy event_draft_captains_ver on public.event_draft_captains for select to anon, authenticated
  using (event_visible(event_id) and (status = 'accepted' or can_manage_event(event_id)
         or player_id in (select id from players where user_id = auth.uid())));
create policy event_draft_picks_ver on public.event_draft_picks for select to anon, authenticated using (event_visible(event_id));
create policy event_draft_overrides_ver on public.event_draft_overrides for select to authenticated using (can_manage_event(event_id));
create policy event_draft_override_log_ver on public.event_draft_override_log for select to authenticated using (can_manage_event(event_id));

-- =====================================================================================================
-- 3. Ayudas
-- =====================================================================================================
create function public.draft_banned(p_player uuid) returns boolean
  language sql stable security definer set search_path = public as $$
  select exists (select 1 from bans b
                  where b.lifted_at is null and (b.expires_at is null or b.expires_at > now())
                    and (b.player_id = p_player or b.steam_id in (select x.steam_id from player_steam_all x where x.player_id = p_player))) $$;

-- Los que pueden jugar un draft: en el ranking de la temporada activa, con cuenta y sin baneo.
create function public.draft_eligible() returns table (player_id uuid, user_id uuid)
  language sql stable security definer set search_path = public as $$
  select s.player_id, p.user_id from season_live_standings s join players p on p.id = s.player_id
   where s.eligible and p.user_id is not null and not draft_banned(s.player_id) $$;

-- Cuántos recibirían hoy la invitación: para recomendar el máximo de equipos al crear (aptos ÷ 8). Solo un admin.
create function public.draft_eligible_count() returns int
  language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Solo un admin' using errcode = '42501'; end if;
  return (select count(*) from draft_eligible());
end $$;

create function public.draft_my_player() returns uuid
  language sql stable security definer set search_path = public as $$
  select id from players where user_id = auth.uid() and auth.uid() is not null limit 1 $$;

create function public.draft_event_json(p_event uuid) returns jsonb
  language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', id, 'name', name) from events where id = p_event $$;

-- Nombre en uso: un equipo oficial no disuelto o uno de draft con su torneo sin terminar.
create function public.team_name_taken(p_name text, p_except uuid) returns boolean
  language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from teams t
     where t.id is distinct from p_except and lower(btrim(t.name)) = lower(btrim(p_name))
       and ((t.kind = 'official' and t.dissolved_at is null)
            or (t.kind = 'draft' and exists (select 1 from events e where e.id = t.draft_event_id and e.status not in ('finished', 'cancelled'))))) $$;

-- Equipos que salen con p_count anotados: ÷ 5, con el máximo y, en eliminación, la potencia de 2 de abajo. 0 si no alcanza.
create function public.draft_team_count(p_event uuid, p_count int) returns int
  language plpgsql stable security definer set search_path = public as $$
declare n int; e events%rowtype; d event_drafts%rowtype;
begin
  select * into e from events where id = p_event;
  select * into d from event_drafts where event_id = p_event;
  n := least(coalesce(p_count, 0) / 5, d.max_teams);
  if n < 2 then return 0; end if;
  if e.template in ('single', 'double') then
    n := 1 << floor(log(2, n))::int;
  end if;
  return n;
end $$;

-- Jugadores por equipo en cada bombo: hasta pot_size, sin bajar de 2 (con N equipos siempre quedan 4 por equipo).
create function public.draft_pot_each(p_teams int, p_count int, p_pot_size int) returns int
  language sql immutable as $$
  select case when coalesce(p_teams, 0) < 1 then 0 else greatest(2, least(p_pot_size, (p_count - p_teams) / (2 * p_teams))) end $$;

-- Turno t (1 a 4N): ronda, pick_order del que elige (serpiente, el 1 primero) y bombo.
create function public.draft_turn_info(p_teams int, p_turn int, out round int, out pick_order int, out pot text)
  language sql immutable as $$
  select r, case when r % 2 = 1 then p + 1 else p_teams - p end, case when r <= 2 then 'pot1' else 'pot2' end
    from (select (p_turn - 1) / p_teams + 1 as r, (p_turn - 1) % p_teams as p) x $$;

-- =====================================================================================================
-- 4. Puntaje
-- =====================================================================================================
-- El de los anotados, sin guardar nada: 50 % percentil del ELO de la temporada + 50 % percentil del rating ajustado de
-- los últimos 30 mixes ((rating × n + 10) / (n + 10), que acerca a 1 al que jugó pocos).
create function public.draft_scores(p_event uuid)
  returns table (player_id uuid, nick text, elo int, rating numeric, rating_adj numeric, mixes int, score numeric, place int)
  language sql stable security definer set search_path = public as $$
  with a as (
    select e.player_id, p.nick, s.elo
      from event_draft_entries e
      join players p on p.id = e.player_id
      left join season_live_standings s on s.player_id = e.player_id
     where e.event_id = p_event and e.status = 'accepted'
  ), r as (
    select a.player_id, avg(m.rating) as rating, count(*)::int as mixes
      from a
      cross join lateral (
        select mps.rating
          from match_player_stats mps
          join player_steam_all x on x.steam_id = mps.steam_id and x.player_id = a.player_id
          join matches mt on mt.id = mps.match_id
         where mt.kind = 'mix' and mps.rating is not null
         order by mt.played_at desc nulls last
         limit 30) m
     group by a.player_id
  ), b as (
    select a.player_id, a.nick, coalesce(a.elo, 0) as elo, r.rating, coalesce(r.mixes, 0) as mixes,
           (coalesce(r.rating, 1) * coalesce(r.mixes, 0) + 10) / (coalesce(r.mixes, 0) + 10) as rating_adj
      from a left join r on r.player_id = a.player_id
  ), c as (
    select b.*, 50 * percent_rank() over (order by b.elo) + 50 * percent_rank() over (order by b.rating_adj) as sc from b
  )
  select c.player_id, c.nick, c.elo, round(c.rating, 2), round(c.rating_adj, 3), c.mixes, round(c.sc::numeric, 1),
         (row_number() over (order by c.sc desc, c.elo desc, c.nick))::int
    from c order by 8 $$;

-- =====================================================================================================
-- 5. Configurar, abrir e invitar
-- =====================================================================================================
-- Invita a los que están en el ranking y no tienen invitación (o la perdieron al salir), y saca a los que salieron.
create function public.draft_sync_invites(p_event uuid) returns void
  language plpgsql security definer set search_path = public as $$
declare el uuid[]; nuevos uuid[]; fuera uuid[];
begin
  if not exists (select 1 from event_drafts where event_id = p_event and status = 'signup') then return; end if;
  -- El ranking se calcula una vez (season_live_standings recorre la temporada).
  select coalesce(array_agg(player_id), '{}') into el from draft_eligible();
  with ins as (
    insert into event_draft_entries(event_id, player_id) select p_event, u from unnest(el) u
    on conflict (event_id, player_id) do update set status = 'invited', invited_at = now(), answered_at = null
     where event_draft_entries.status = 'dropped'
    returning player_id)
  select array_agg(player_id) into nuevos from ins;
  with dr as (
    update event_draft_entries x set status = 'dropped', answered_at = now()
     where x.event_id = p_event and x.status in ('invited', 'accepted') and not (x.player_id = any(el))
    returning player_id)
  select array_agg(player_id) into fuera from dr;
  if nuevos is not null then
    perform notify(array[(select user_id from players where id = u)], 'draft_invite',
                   jsonb_build_object('event', draft_event_json(p_event), 'closes_at', (select signup_closes_at from event_drafts where event_id = p_event)),
                   'draft_invite:' || p_event || ':' || u, true)
       from unnest(nuevos) u;
  end if;
  if fuera is not null then
    perform notifications_resolve('draft_invite:' || p_event || ':' || u, 'expired') from unnest(fuera) u;
    perform notify(array[(select user_id from players where id = u)], 'draft_dropped',
                   jsonb_build_object('event', draft_event_json(p_event)), 'draft_dropped:' || p_event || ':' || u, true)
       from unnest(fuera) u;
  end if;
end $$;

-- Abre la inscripción cuando el torneo está aprobado, fuera de testing y el draft configurado.
create function public.draft_open(p_event uuid) returns void
  language plpgsql security definer set search_path = public as $$
begin
  update event_drafts d set status = 'signup', updated_at = now()
    from events e
   where d.event_id = p_event and e.id = d.event_id and d.status = 'preparing' and e.team_source = 'draft'
     and e.approval = 'approved' and not e.testing and e.status = 'registration' and d.signup_closes_at > now();
  if found then perform draft_sync_invites(p_event); end if;
end $$;

-- Configurar (organizador, moderador o admin). Null deja el valor. Qué se puede cambiar depende del estado.
create function public.draft_configure(p_event uuid, p_mode text default null, p_max_teams int default null,
  p_signup_closes_at timestamptz default null, p_turn_seconds int default null, p_captain_hours int default null,
  p_pot_size int default null, p_subs_seconds int default null, p_scheduled_at timestamptz default null)
  returns void language plpgsql security definer set search_path = public as $$
declare e events%rowtype; d event_drafts%rowtype; st text; nuevo boolean := false;
begin
  select * into e from events where id = p_event for update;
  if not found then raise exception 'No existe ese torneo' using errcode = 'P0002'; end if;
  if not can_manage_event(p_event) then raise exception 'Solo quien gestiona el torneo' using errcode = '42501'; end if;
  if e.team_source <> 'draft' then raise exception 'Este torneo no arma los equipos con draft'; end if;
  if e.status <> 'registration' then raise exception 'El torneo ya empezó o terminó'; end if;
  select * into d from event_drafts where event_id = p_event for update;
  if not found then
    if p_signup_closes_at is null then raise exception 'Falta el cierre de la inscripción'; end if;
    insert into event_drafts(event_id, signup_closes_at, mode, turn_seconds, subs_seconds)
    values (p_event, p_signup_closes_at, coalesce(p_mode, 'live'),
            coalesce(p_turn_seconds, case when coalesce(p_mode, 'live') = 'turns' then 14400 else 80 end),
            coalesce(p_subs_seconds, case when coalesce(p_mode, 'live') = 'turns' then 43200 else 300 end))
    returning * into d;
    nuevo := true;
  end if;
  st := d.status;
  if not nuevo and p_signup_closes_at is not null and p_signup_closes_at is distinct from d.signup_closes_at
     and st not in ('preparing', 'signup') then
    raise exception 'La inscripción ya cerró: para alargarla usa Alargar' using errcode = 'V3901';
  end if;
  if (p_max_teams is not null and p_max_teams is distinct from d.max_teams or p_pot_size is not null and p_pot_size is distinct from d.pot_size)
     and st not in ('preparing', 'signup', 'short') then
    raise exception 'El máximo de equipos y el tamaño de los bombos se cambian hasta el cierre de la inscripción' using errcode = 'V3901';
  end if;
  if p_captain_hours is not null and p_captain_hours is distinct from d.captain_hours and st in ('captains', 'ready', 'picking', 'paused', 'subs', 'closed') then
    raise exception 'Los capitanes ya fueron invitados' using errcode = 'V3901';
  end if;
  if (p_mode is not null and p_mode is distinct from d.mode or p_turn_seconds is not null and p_turn_seconds is distinct from d.turn_seconds
      or p_subs_seconds is not null and p_subs_seconds is distinct from d.subs_seconds or p_scheduled_at is distinct from null and p_scheduled_at is distinct from d.scheduled_at)
     and st in ('picking', 'paused', 'subs', 'closed') then
    raise exception 'El draft ya empezó' using errcode = 'V3901';
  end if;
  if p_signup_closes_at is not null and p_signup_closes_at <= now() then
    raise exception 'El cierre de la inscripción tiene que ser en el futuro';
  end if;
  update event_drafts set
    mode = coalesce(p_mode, mode),
    max_teams = coalesce(p_max_teams, max_teams),
    signup_closes_at = coalesce(p_signup_closes_at, signup_closes_at),
    turn_seconds = coalesce(p_turn_seconds, case when p_mode is not null and p_mode <> mode then case when p_mode = 'turns' then 14400 else 80 end end, turn_seconds),
    captain_hours = coalesce(p_captain_hours, captain_hours),
    pot_size = coalesce(p_pot_size, pot_size),
    subs_seconds = coalesce(p_subs_seconds, case when p_mode is not null and p_mode <> mode then case when p_mode = 'turns' then 43200 else 300 end end, subs_seconds),
    scheduled_at = coalesce(p_scheduled_at, scheduled_at),
    updated_at = now()
   where event_id = p_event;
  perform draft_open(p_event);
end $$;

-- El jugador acepta (Juego) o rechaza (No juego) hasta el cierre.
create function public.draft_signup(p_event uuid, p_accept boolean) returns text
  language plpgsql security definer set search_path = public as $$
declare d event_drafts%rowtype; v_player uuid := draft_my_player(); v_st text := case when p_accept then 'accepted' else 'declined' end;
begin
  if auth.uid() is null then raise exception 'Tienes que iniciar sesión' using errcode = '42501'; end if;
  if v_player is null then raise exception 'Tu cuenta no tiene ficha de jugador'; end if;
  select * into d from event_drafts where event_id = p_event for update;
  if not found or not event_visible(p_event) then raise exception 'No existe ese torneo' using errcode = 'P0002'; end if;
  if d.status <> 'signup' or now() >= d.signup_closes_at then
    raise exception 'La inscripción ya cerró: si no puedes jugar, avísale al organizador' using errcode = 'V3404';
  end if;
  if p_accept and not exists (select 1 from draft_eligible() where player_id = v_player) then
    raise exception 'Para jugar tienes que estar en el ranking de la temporada' using errcode = 'V3901';
  end if;
  insert into event_draft_entries(event_id, player_id, status, answered_at) values (p_event, v_player, v_st, now())
  on conflict (event_id, player_id) do update set status = v_st, answered_at = now();
  -- La respuesta se puede cambiar hasta el cierre: la invitación vuelve a quedar sin resolver.
  update notifications set resolution = case when p_accept then 'accepted' else 'rejected' end
   where ref = 'draft_invite:' || p_event || ':' || v_player;
  return v_st;
end $$;

-- Para el timer: invitar a los que entraron al ranking y sacar a los que salieron, en todos los drafts abiertos.
create function public.draft_invite_new() returns int
  language plpgsql security definer set search_path = public as $$
declare r record; n int := 0;
begin
  for r in select event_id from event_drafts where status = 'signup' loop
    perform draft_sync_invites(r.event_id); n := n + 1;
  end loop;
  return n;
end $$;

-- =====================================================================================================
-- 6. Cierre, categorías y vista previa
-- =====================================================================================================
-- Arma las categorías desde la foto: primero los fijados (a mano, y los capitanes que ya aceptaron), después el resto
-- por puesto. El que rechazó ser capitán no vuelve a capitanes.
create function public.draft_assign(p_event uuid) returns void
  language plpgsql security definer set search_path = public as $$
declare d event_drafts%rowtype; c int; k int; sizes int[]; cats text[] := array['captain', 'pot1', 'pot2']; i int;
begin
  select * into d from event_drafts where event_id = p_event;
  select count(*) into c from event_draft_pool where event_id = p_event;
  k := draft_pot_each(d.teams, c, d.pot_size);
  sizes := array[d.teams, d.teams * k, d.teams * k];
  update event_draft_pool set pot = null, manual = false where event_id = p_event;
  update event_draft_pool p set pot = o.category, manual = true
    from event_draft_overrides o where o.event_id = p_event and p.event_id = p_event and o.player_id = p.player_id;
  update event_draft_pool p set pot = 'captain'
    from event_draft_captains x where x.event_id = p_event and p.event_id = p_event and x.player_id = p.player_id
     and x.status = 'accepted' and p.pot is null;
  for i in 1 .. 3 loop
    update event_draft_pool p set pot = cats[i]
     where p.event_id = p_event and p.player_id in (
       select q.player_id from event_draft_pool q
        where q.event_id = p_event and q.pot is null
          and (i > 1 or not exists (select 1 from event_draft_captains x where x.event_id = p_event and x.player_id = q.player_id
                                     and x.status in ('declined', 'expired')))
        order by q.place
        limit greatest(sizes[i] - (select count(*) from event_draft_pool z where z.event_id = p_event and z.pot = cats[i]), 0));
  end loop;
  update event_draft_pool set pot = 'free' where event_id = p_event and pot is null;
end $$;

-- Cierra la inscripción: N, la foto y las categorías (o sin cupo, con menos de 10 anotados).
create function public.draft_do_close(p_event uuid) returns text
  language plpgsql security definer set search_path = public as $$
declare d event_drafts%rowtype; n int; c int;
begin
  select * into d from event_drafts where event_id = p_event for update;
  if d.status <> 'signup' then return d.status; end if;
  select count(*) into c from event_draft_entries where event_id = p_event and status = 'accepted';
  n := draft_team_count(p_event, c);
  if n < 2 then
    update event_drafts set status = 'short', updated_at = now() where event_id = p_event;
    perform notify(array[(select organizer_id from events where id = p_event)], 'draft_short',
                   jsonb_build_object('event', draft_event_json(p_event), 'signed_up', c), 'draft_short:' || p_event || ':' || extract(epoch from now())::bigint, true);
    return 'short';
  end if;
  delete from event_draft_pool where event_id = p_event;
  insert into event_draft_pool(event_id, player_id, elo, rating, rating_adj, mixes, score, place)
  select p_event, s.player_id, s.elo, s.rating, s.rating_adj, s.mixes, s.score, s.place from draft_scores(p_event) s;
  update event_drafts set status = 'built', teams = n, snapshot_at = now(), updated_at = now() where event_id = p_event;
  -- Las invitaciones sin responder quedan vencidas.
  perform notifications_resolve('draft_invite:' || p_event || ':' || x.player_id, 'expired')
     from event_draft_entries x where x.event_id = p_event and x.status = 'invited';
  perform draft_assign(p_event);
  return 'built';
end $$;

create function public.draft_close_signup(p_event uuid) returns text
  language plpgsql security definer set search_path = public as $$
begin
  if not can_manage_event(p_event) then raise exception 'Solo quien gestiona el torneo' using errcode = '42501'; end if;
  if not exists (select 1 from event_drafts where event_id = p_event and status = 'signup') then
    raise exception 'La inscripción no está abierta' using errcode = 'V3901';
  end if;
  return draft_do_close(p_event);
end $$;

-- Alargar el cierre, con la inscripción abierta o después de un cierre sin cupo.
create function public.draft_extend_signup(p_event uuid, p_until timestamptz) returns void
  language plpgsql security definer set search_path = public as $$
declare d event_drafts%rowtype;
begin
  if not can_manage_event(p_event) then raise exception 'Solo quien gestiona el torneo' using errcode = '42501'; end if;
  select * into d from event_drafts where event_id = p_event for update;
  if not found or d.status not in ('signup', 'short') then raise exception 'La inscripción ya cerró' using errcode = 'V3901'; end if;
  if p_until is null or p_until <= now() then raise exception 'El cierre nuevo tiene que ser en el futuro'; end if;
  update event_drafts set signup_closes_at = p_until, status = 'signup', updated_at = now() where event_id = p_event;
  perform draft_sync_invites(p_event);
end $$;

-- Vista previa para quien gestiona: con la inscripción abierta, con los anotados de ahora y sin cambios a mano; desde
-- el cierre, la foto con sus categorías.
create function public.draft_preview(p_event uuid) returns jsonb
  language plpgsql stable security definer set search_path = public as $$
declare d event_drafts%rowtype; c int; n int; k int; v jsonb;
begin
  if not can_manage_event(p_event) then raise exception 'Solo quien gestiona el torneo' using errcode = '42501'; end if;
  select * into d from event_drafts where event_id = p_event;
  if not found then raise exception 'Este torneo no tiene draft' using errcode = 'P0002'; end if;
  if d.status in ('preparing', 'signup', 'short') then
    select count(*) into c from event_draft_entries where event_id = p_event and status = 'accepted';
    n := draft_team_count(p_event, c);
    k := draft_pot_each(n, c, d.pot_size);
    select coalesce(jsonb_agg(jsonb_build_object('player_id', s.player_id, 'nick', s.nick, 'place', s.place, 'score', s.score,
             'elo', s.elo, 'rating', s.rating, 'rating_adj', s.rating_adj, 'mixes', s.mixes, 'manual', false,
             'category', case when n = 0 then 'free' when s.place <= n then 'captain' when s.place <= n + n * k then 'pot1'
                              when s.place <= n + 2 * n * k then 'pot2' else 'free' end) order by s.place), '[]')
      into v from draft_scores(p_event) s;
    return jsonb_build_object('live', true, 'signed_up', c, 'teams', n, 'pot_each', k, 'players', v);
  end if;
  select count(*) into c from event_draft_pool where event_id = p_event;
  select coalesce(jsonb_agg(jsonb_build_object('player_id', p.player_id, 'nick', pl.nick, 'place', p.place, 'score', p.score,
           'elo', p.elo, 'rating', p.rating, 'rating_adj', p.rating_adj, 'mixes', p.mixes, 'manual', p.manual, 'category', p.pot,
           'captain_status', x.status) order by p.place), '[]')
    into v from event_draft_pool p join players pl on pl.id = p.player_id
    left join event_draft_captains x on x.event_id = p.event_id and x.player_id = p.player_id
   where p.event_id = p_event;
  return jsonb_build_object('live', false, 'signed_up', c, 'teams', d.teams, 'pot_each', draft_pot_each(d.teams, c, d.pot_size), 'players', v,
    'log', (select coalesce(jsonb_agg(jsonb_build_object('player_id', l.player_id, 'nick', pl.nick, 'from', l.from_category, 'to', l.to_category,
             'by', pr.tag, 'at', l.changed_at) order by l.changed_at desc), '[]')
              from event_draft_override_log l join players pl on pl.id = l.player_id left join profiles pr on pr.id = l.changed_by
             where l.event_id = p_event));
end $$;

-- Mover a un anotado de categoría (queda fijo) o devolverlo a la del puntaje (p_category null).
create function public.draft_set_category(p_event uuid, p_player uuid, p_category text) returns void
  language plpgsql security definer set search_path = public as $$
declare d event_drafts%rowtype; p event_draft_pool%rowtype; v_size int; v_fixed int; c int; cap event_draft_captains%rowtype;
begin
  if not can_manage_event(p_event) then raise exception 'Solo quien gestiona el torneo' using errcode = '42501'; end if;
  select * into d from event_drafts where event_id = p_event for update;
  if not found or d.status not in ('built', 'captains') then
    raise exception 'Las categorías se cambian después del cierre de la inscripción y antes de que los capitanes acepten' using errcode = 'V3901';
  end if;
  if p_category is not null and p_category not in ('captain', 'pot1', 'pot2', 'free') then raise exception 'Categoría desconocida'; end if;
  select * into p from event_draft_pool where event_id = p_event and player_id = p_player;
  if not found then raise exception 'Ese jugador no está anotado' using errcode = 'P0002'; end if;
  select * into cap from event_draft_captains where event_id = p_event and player_id = p_player;
  if cap.status = 'accepted' then raise exception 'Ya aceptó ser capitán: no se mueve' using errcode = 'V3901'; end if;
  if p_category = 'captain' and cap.status in ('declined', 'expired') then
    raise exception 'Rechazó ser capitán (o no respondió a tiempo)' using errcode = 'V3901';
  end if;
  if p_category is not null and p_category <> 'free' then
    select count(*) into c from event_draft_pool where event_id = p_event;
    v_size := case when p_category = 'captain' then d.teams else d.teams * draft_pot_each(d.teams, c, d.pot_size) end;
    select count(*) into v_fixed from event_draft_pool z
     where z.event_id = p_event and z.player_id <> p_player and z.pot = p_category
       and (z.manual or (p_category = 'captain' and exists (select 1 from event_draft_captains x where x.event_id = p_event
                                                                 and x.player_id = z.player_id and x.status = 'accepted')));
    if v_fixed >= v_size then
      raise exception 'Esa categoría ya tiene sus % lugares fijados a mano: devuelve a alguno al del puntaje primero', v_size using errcode = 'V3901';
    end if;
  end if;
  if p_category is null then
    if not exists (select 1 from event_draft_overrides where event_id = p_event and player_id = p_player) then return; end if;
    delete from event_draft_overrides where event_id = p_event and player_id = p_player;
  else
    insert into event_draft_overrides(event_id, player_id, category, changed_by) values (p_event, p_player, p_category, auth.uid())
    on conflict (event_id, player_id) do update set category = excluded.category, changed_by = excluded.changed_by, changed_at = now();
  end if;
  insert into event_draft_override_log(event_id, player_id, from_category, to_category, changed_by)
  values (p_event, p_player, p.pot, p_category, auth.uid());
  perform draft_assign(p_event);
  if d.status = 'captains' then perform draft_sync_captains(p_event); end if;
end $$;

-- =====================================================================================================
-- 7. Capitanes
-- =====================================================================================================
-- Deja los avisos de capitán iguales a la categoría: invita a los capitanes nuevos y retira el aviso a los que dejaron
-- de serlo. Con los N aceptados, pasa a listo.
create function public.draft_sync_captains(p_event uuid) returns void
  language plpgsql security definer set search_path = public as $$
declare d event_drafts%rowtype; r record;
begin
  select * into d from event_drafts where event_id = p_event;
  for r in select x.player_id from event_draft_captains x
            where x.event_id = p_event and x.status = 'invited'
              and not exists (select 1 from event_draft_pool p where p.event_id = p_event and p.player_id = x.player_id and p.pot = 'captain') loop
    delete from event_draft_captains where event_id = p_event and player_id = r.player_id;
    perform notifications_resolve('draft_captain:' || p_event || ':' || r.player_id, 'cancelled');
  end loop;
  for r in select p.player_id from event_draft_pool p
            where p.event_id = p_event and p.pot = 'captain'
              and not exists (select 1 from event_draft_captains x where x.event_id = p_event and x.player_id = p.player_id) loop
    insert into event_draft_captains(event_id, player_id, expires_at)
    values (p_event, r.player_id, now() + make_interval(hours => d.captain_hours));
    perform notify(array[(select user_id from players where id = r.player_id)], 'draft_captain',
                   jsonb_build_object('event', draft_event_json(p_event), 'expires_at', now() + make_interval(hours => d.captain_hours),
                                      'signed_up', (select count(*) from event_draft_pool where event_id = p_event)),
                   'draft_captain:' || p_event || ':' || r.player_id, true);
  end loop;
  if (select count(*) from event_draft_captains where event_id = p_event and status = 'accepted') >= d.teams then
    perform draft_make_ready(p_event);
  end if;
end $$;

create function public.draft_invite_captains(p_event uuid) returns void
  language plpgsql security definer set search_path = public as $$
begin
  if not can_manage_event(p_event) then raise exception 'Solo quien gestiona el torneo' using errcode = '42501'; end if;
  update event_drafts set status = 'captains', updated_at = now() where event_id = p_event and status = 'built';
  if not found then raise exception 'Los capitanes se invitan después del cierre de la inscripción' using errcode = 'V3901'; end if;
  perform draft_sync_captains(p_event);
end $$;

-- El capitán invitado acepta o rechaza. Si rechaza (o vence el plazo), sube el siguiente del puntaje.
create function public.draft_captain_drop(p_event uuid, p_player uuid, p_status text) returns void
  language plpgsql security definer set search_path = public as $$
begin
  update event_draft_captains set status = p_status, answered_at = now() where event_id = p_event and player_id = p_player;
  delete from event_draft_overrides where event_id = p_event and player_id = p_player and category = 'captain';
  perform notifications_resolve('draft_captain:' || p_event || ':' || p_player, case when p_status = 'declined' then 'rejected' else 'expired' end);
  perform draft_assign(p_event);
  perform draft_sync_captains(p_event);
end $$;

create function public.draft_captain_answer(p_event uuid, p_accept boolean) returns void
  language plpgsql security definer set search_path = public as $$
declare d event_drafts%rowtype; v_player uuid := draft_my_player(); x event_draft_captains%rowtype;
begin
  if auth.uid() is null then raise exception 'Tienes que iniciar sesión' using errcode = '42501'; end if;
  select * into d from event_drafts where event_id = p_event for update;
  select * into x from event_draft_captains where event_id = p_event and player_id = v_player;
  if not found or d.status <> 'captains' then raise exception 'No tienes un aviso de capitán abierto en este torneo' using errcode = 'P0002'; end if;
  if x.status <> 'invited' or x.expires_at <= now() then raise exception 'Ese aviso ya no está abierto' using errcode = 'V3901'; end if;
  if p_accept then
    update event_draft_captains set status = 'accepted', answered_at = now() where event_id = p_event and player_id = v_player;
    perform notifications_resolve('draft_captain:' || p_event || ':' || v_player, 'accepted');
    perform draft_sync_captains(p_event);
  else
    perform draft_captain_drop(p_event, v_player, 'declined');
  end if;
end $$;

-- Listo: orden de elección (el de menor puntaje primero) y los equipos ("Equipo <nick>").
create function public.draft_make_ready(p_event uuid) returns void
  language plpgsql security definer set search_path = public as $$
declare r record; v_name text; v_tag text; v_team uuid; i int;
begin
  update event_drafts set status = 'ready', updated_at = now() where event_id = p_event and status = 'captains';
  if not found then return; end if;
  for r in select x.player_id, pl.nick, pl.user_id, row_number() over (order by p.score, p.place desc) as ord
             from event_draft_captains x
             join event_draft_pool p on p.event_id = x.event_id and p.player_id = x.player_id
             join players pl on pl.id = x.player_id
            where x.event_id = p_event and x.status = 'accepted' loop
    v_name := 'Equipo ' || left(r.nick, 30);
    if name_blocked(v_name) is not null then v_name := 'Equipo ' || r.ord; end if;
    i := 1;
    while team_name_taken(v_name || case when i > 1 then ' ' || i else '' end, null) loop i := i + 1; end loop;
    v_name := v_name || case when i > 1 then ' ' || i else '' end;
    v_tag := nullif(upper(left(regexp_replace(r.nick, '[^A-Za-z0-9]', '', 'g'), 6)), '');
    if v_tag is null or name_blocked(v_tag) is not null then v_tag := 'EQ' || r.ord; end if;
    insert into teams(name, tag, owner_id, captain_id, kind, draft_event_id, founded_at)
    values (v_name, v_tag, r.user_id, r.user_id, 'draft', p_event, now()) returning id into v_team;
    update event_draft_captains set pick_order = r.ord, team_id = v_team where event_id = p_event and player_id = r.player_id;
  end loop;
end $$;

-- =====================================================================================================
-- 8. El draft
-- =====================================================================================================
create function public.draft_start(p_event uuid) returns void
  language plpgsql security definer set search_path = public as $$
begin
  if not can_manage_event(p_event) then raise exception 'Solo quien gestiona el torneo' using errcode = '42501'; end if;
  update event_drafts set status = 'picking', turn = 0, updated_at = now() where event_id = p_event and status = 'ready';
  if not found then raise exception 'El draft no está listo para empezar' using errcode = 'V3901'; end if;
  perform draft_next_turn(p_event);
end $$;

create function public.draft_pause(p_event uuid) returns void
  language plpgsql security definer set search_path = public as $$
begin
  if not can_manage_event(p_event) then raise exception 'Solo quien gestiona el torneo' using errcode = '42501'; end if;
  update event_drafts set status = 'paused', paused_at = now(), paused_left = greatest(turn_ends_at - now(), interval '0'), updated_at = now()
   where event_id = p_event and status = 'picking';
  if not found then raise exception 'El draft no está corriendo' using errcode = 'V3901'; end if;
end $$;

create function public.draft_resume(p_event uuid) returns void
  language plpgsql security definer set search_path = public as $$
begin
  if not can_manage_event(p_event) then raise exception 'Solo quien gestiona el torneo' using errcode = '42501'; end if;
  -- Al reanudar, al menos 15 segundos para que el capitán vuelva a mirar.
  update event_drafts set status = 'picking', turn_ends_at = now() + greatest(paused_left, interval '15 seconds'),
         paused_at = null, paused_left = null, updated_at = now()
   where event_id = p_event and status = 'paused';
  if not found then raise exception 'El draft no está en pausa' using errcode = 'V3901'; end if;
end $$;

-- Pasa al turno siguiente; después del último, a la fase de suplentes.
create function public.draft_next_turn(p_event uuid) returns void
  language plpgsql security definer set search_path = public as $$
declare d event_drafts%rowtype; ti record; cap event_draft_captains%rowtype;
begin
  update event_drafts set turn = turn + 1, updated_at = now() where event_id = p_event returning * into d;
  if d.turn > 4 * d.teams then
    perform draft_open_subs(p_event);
    return;
  end if;
  select * into ti from draft_turn_info(d.teams, d.turn);
  update event_drafts set turn_ends_at = now() + make_interval(secs => turn_seconds) where event_id = p_event;
  if d.mode = 'turns' then
    select * into cap from event_draft_captains where event_id = p_event and pick_order = ti.pick_order and status = 'accepted';
    perform notify(array[(select user_id from players where id = cap.player_id)], 'draft_your_turn',
                   jsonb_build_object('event', draft_event_json(p_event), 'turn', d.turn, 'pot', ti.pot,
                                      'ends_at', now() + make_interval(secs => d.turn_seconds)),
                   'draft_your_turn:' || p_event || ':' || d.turn, true);
  end if;
end $$;

-- Guarda una elección del turno actual y avanza. Interna: draft_pick y draft_tick validan antes.
create function public.draft_apply_pick(p_event uuid, p_player uuid, p_auto boolean) returns void
  language plpgsql security definer set search_path = public as $$
declare d event_drafts%rowtype; ti record; cap event_draft_captains%rowtype;
begin
  select * into d from event_drafts where event_id = p_event;
  select * into ti from draft_turn_info(d.teams, d.turn);
  select * into cap from event_draft_captains where event_id = p_event and pick_order = ti.pick_order and status = 'accepted';
  insert into event_draft_picks(event_id, turn, round, captain_id, team_id, player_id, pot, auto, created_by)
  values (p_event, d.turn, ti.round, cap.player_id, cap.team_id, p_player, ti.pot, p_auto, auth.uid());
  perform notify(array[(select user_id from players where id = p_player)], 'draft_picked',
                 jsonb_build_object('event', draft_event_json(p_event), 'team', jsonb_build_object('id', cap.team_id, 'name', (select name from teams where id = cap.team_id)),
                                    'captain', (select nick from players where id = cap.player_id), 'auto', p_auto),
                 'draft_picked:' || p_event || ':' || p_player, true);
  perform draft_next_turn(p_event);
end $$;

-- El capitán de turno elige del bombo de la ronda.
create function public.draft_pick(p_event uuid, p_player uuid) returns void
  language plpgsql security definer set search_path = public as $$
declare d event_drafts%rowtype; ti record; cap event_draft_captains%rowtype; v_me uuid := draft_my_player();
begin
  if auth.uid() is null then raise exception 'Tienes que iniciar sesión' using errcode = '42501'; end if;
  select * into d from event_drafts where event_id = p_event for update;
  if not found or d.status <> 'picking' then raise exception 'El draft no está corriendo' using errcode = 'V3901'; end if;
  select * into ti from draft_turn_info(d.teams, d.turn);
  select * into cap from event_draft_captains where event_id = p_event and pick_order = ti.pick_order and status = 'accepted';
  if cap.player_id is distinct from v_me then raise exception 'No es tu turno' using errcode = 'V3901'; end if;
  if d.turn_ends_at <= now() then raise exception 'Se te pasó el tiempo: se eligió al azar' using errcode = 'V3901'; end if;
  if not exists (select 1 from event_draft_pool where event_id = p_event and player_id = p_player and pot = ti.pot) then
    raise exception 'Ese jugador no está en el bombo de esta ronda' using errcode = 'V3901';
  end if;
  if exists (select 1 from event_draft_picks where event_id = p_event and player_id = p_player) then
    raise exception 'Ese jugador ya fue elegido' using errcode = 'V3901';
  end if;
  perform draft_apply_pick(p_event, p_player, false);
end $$;

-- Libres para la fase de suplentes: los anotados que no son capitanes ni fueron elegidos.
create function public.draft_free_players(p_event uuid) returns setof uuid
  language sql stable security definer set search_path = public as $$
  select p.player_id from event_draft_pool p
   where p.event_id = p_event and p.pot <> 'captain'
     and not exists (select 1 from event_draft_picks k where k.event_id = p_event and k.player_id = p.player_id) $$;

create function public.draft_subs_done(p_event uuid) returns boolean
  language sql stable security definer set search_path = public as $$
  select not exists (select 1 from draft_free_players(p_event))
      or not exists (select 1 from event_draft_captains x
                      where x.event_id = p_event and x.status = 'accepted'
                        and (select count(*) from event_draft_picks k where k.event_id = p_event and k.captain_id = x.player_id and k.sub)
                            < (select subs_max from events where id = p_event)) $$;

create function public.draft_open_subs(p_event uuid) returns void
  language plpgsql security definer set search_path = public as $$
declare d event_drafts%rowtype;
begin
  update event_drafts set status = 'subs', turn_ends_at = null, subs_ends_at = now() + make_interval(secs => subs_seconds), updated_at = now()
   where event_id = p_event returning * into d;
  if draft_subs_done(p_event) then
    perform draft_finish(p_event);
    return;
  end if;
  perform notify(array_agg(pl.user_id), 'draft_subs_open',
                 jsonb_build_object('event', draft_event_json(p_event), 'ends_at', d.subs_ends_at,
                                    'subs_max', (select subs_max from events where id = p_event)),
                 'draft_subs_open:' || p_event, true)
     from event_draft_captains x join players pl on pl.id = x.player_id
    where x.event_id = p_event and x.status = 'accepted';
end $$;

-- Fase de suplentes: sin orden; el primero que elige a un jugador se lo queda.
create function public.draft_pick_sub(p_event uuid, p_player uuid) returns void
  language plpgsql security definer set search_path = public as $$
declare d event_drafts%rowtype; cap event_draft_captains%rowtype; v_me uuid := draft_my_player(); v_by text;
begin
  if auth.uid() is null then raise exception 'Tienes que iniciar sesión' using errcode = '42501'; end if;
  select * into d from event_drafts where event_id = p_event for update;
  if not found or d.status <> 'subs' or d.subs_ends_at <= now() then raise exception 'La fase de suplentes no está abierta' using errcode = 'V3901'; end if;
  select * into cap from event_draft_captains where event_id = p_event and player_id = v_me and status = 'accepted';
  if not found then raise exception 'Solo los capitanes eligen suplentes' using errcode = '42501'; end if;
  if (select count(*) from event_draft_picks where event_id = p_event and captain_id = v_me and sub) >= (select subs_max from events where id = p_event) then
    raise exception 'Tu equipo ya tiene todos sus suplentes' using errcode = 'V3901';
  end if;
  select pl.nick into v_by from event_draft_picks k join players pl on pl.id = k.captain_id where k.event_id = p_event and k.player_id = p_player;
  if v_by is not null then raise exception 'Ya lo eligió %', v_by using errcode = 'V3901'; end if;
  if not exists (select 1 from event_draft_pool where event_id = p_event and player_id = p_player and pot <> 'captain') then
    raise exception 'Ese jugador no está entre los libres' using errcode = 'V3901';
  end if;
  insert into event_draft_picks(event_id, captain_id, team_id, player_id, pot, sub, created_by)
  values (p_event, v_me, cap.team_id, p_player, (select pot from event_draft_pool where event_id = p_event and player_id = p_player), true, auth.uid());
  perform notify(array[(select user_id from players where id = p_player)], 'draft_sub_picked',
                 jsonb_build_object('event', draft_event_json(p_event), 'team', jsonb_build_object('id', cap.team_id, 'name', (select name from teams where id = cap.team_id)),
                                    'captain', (select nick from players where id = v_me)),
                 'draft_sub_picked:' || p_event || ':' || p_player, true);
  if draft_subs_done(p_event) then perform draft_finish(p_event); end if;
end $$;

-- Cierra el draft: inscribe los equipos (capitán y 4 elegidos activos, los suplentes como suplentes). Siembra por
-- puntaje del capitán, el mejor primero.
create function public.draft_finish(p_event uuid) returns void
  language plpgsql security definer set search_path = public as $$
declare r record;
begin
  update event_drafts set status = 'closed', subs_ends_at = least(subs_ends_at, now()), turn_ends_at = null, updated_at = now()
   where event_id = p_event and status in ('subs', 'picking');
  if not found then return; end if;
  for r in select x.player_id, x.team_id from event_draft_captains x
            where x.event_id = p_event and x.status = 'accepted' order by x.pick_order desc loop
    insert into tournament_registrations(event_id, team_id) values (p_event, r.team_id) on conflict (event_id, team_id) do nothing;
    insert into tournament_registration_players(event_id, team_id, player_id, role)
    select p_event, r.team_id, r.player_id, 'active'
    union all
    select p_event, r.team_id, k.player_id, case when k.sub then 'sub' else 'active' end
      from event_draft_picks k where k.event_id = p_event and k.captain_id = r.player_id
    on conflict (event_id, player_id) do nothing;
  end loop;
  update events set seeds = (select array_agg(x.team_id order by x.pick_order desc) from event_draft_captains x
                              where x.event_id = p_event and x.status = 'accepted')
   where id = p_event;
end $$;

create function public.draft_close(p_event uuid) returns void
  language plpgsql security definer set search_path = public as $$
begin
  if not can_manage_event(p_event) then raise exception 'Solo quien gestiona el torneo' using errcode = '42501'; end if;
  if not exists (select 1 from event_drafts where event_id = p_event and status = 'subs') then
    raise exception 'El draft se cierra en la fase de suplentes' using errcode = 'V3901';
  end if;
  perform draft_finish(p_event);
end $$;

-- El día del torneo: el organizador suma un libre de suplente a un equipo (queda fijo).
create function public.draft_add_sub(p_event uuid, p_team uuid, p_player uuid) returns void
  language plpgsql security definer set search_path = public as $$
declare cap event_draft_captains%rowtype; e events%rowtype;
begin
  if not can_manage_event(p_event) then raise exception 'Solo quien gestiona el torneo' using errcode = '42501'; end if;
  select * into e from events where id = p_event for update;
  if e.status in ('finished', 'cancelled') or not exists (select 1 from event_drafts where event_id = p_event and status = 'closed') then
    raise exception 'Los suplentes se suman con el draft cerrado y el torneo sin terminar' using errcode = 'V3901';
  end if;
  select * into cap from event_draft_captains where event_id = p_event and team_id = p_team and status = 'accepted';
  if not found then raise exception 'Ese equipo no es de este draft' using errcode = 'P0002'; end if;
  if (select count(*) from event_draft_picks where event_id = p_event and captain_id = cap.player_id and sub) >= e.subs_max then
    raise exception 'El equipo ya tiene % suplentes, el máximo del torneo', e.subs_max using errcode = 'V3901';
  end if;
  if not exists (select 1 from draft_free_players(p_event) f where f = p_player) then
    raise exception 'Ese jugador no está entre los libres' using errcode = 'V3901';
  end if;
  insert into event_draft_picks(event_id, captain_id, team_id, player_id, pot, sub, added_by_organizer, created_by)
  values (p_event, cap.player_id, p_team, p_player, (select pot from event_draft_pool where event_id = p_event and player_id = p_player), true, true, auth.uid());
  insert into tournament_registration_players(event_id, team_id, player_id, role) values (p_event, p_team, p_player, 'sub');
  perform notify(array[(select user_id from players where id = p_player)], 'draft_sub_added',
                 jsonb_build_object('event', draft_event_json(p_event), 'team', jsonb_build_object('id', p_team, 'name', (select name from teams where id = p_team))),
                 'draft_sub_added:' || p_event || ':' || p_player, true);
end $$;

-- Plazos: cierre de la inscripción, capitanes que no respondieron, turno vencido (al azar) y fin de la fase de
-- suplentes. La llaman el GET del draft (con el torneo) y el timer cada minuto (sin torneo: todos).
create function public.draft_tick(p_event uuid default null) returns int
  language plpgsql security definer set search_path = public as $$
declare d event_drafts%rowtype; x record; ti record; v_pick uuid; n int := 0;
begin
  for d in select ed.* from event_drafts ed join events e on e.id = ed.event_id
            where (p_event is null or ed.event_id = p_event) and e.status = 'registration'
              and ((ed.status = 'signup' and ed.signup_closes_at <= now())
                or (ed.status = 'captains' and exists (select 1 from event_draft_captains c where c.event_id = ed.event_id and c.status = 'invited' and c.expires_at <= now()))
                or (ed.status = 'picking' and ed.turn_ends_at <= now())
                or (ed.status = 'subs' and ed.subs_ends_at <= now()))
            for update of ed skip locked loop
    n := n + 1;
    if d.status = 'signup' then
      perform draft_do_close(d.event_id);
    elsif d.status = 'captains' then
      for x in select player_id from event_draft_captains where event_id = d.event_id and status = 'invited' and expires_at <= now() loop
        perform draft_captain_drop(d.event_id, x.player_id, 'expired');
      end loop;
    elsif d.status = 'picking' then
      select * into ti from draft_turn_info(d.teams, d.turn);
      select p.player_id into v_pick from event_draft_pool p
       where p.event_id = d.event_id and p.pot = ti.pot
         and not exists (select 1 from event_draft_picks k where k.event_id = d.event_id and k.player_id = p.player_id)
       order by random() limit 1;
      perform draft_apply_pick(d.event_id, v_pick, true);
    elsif d.status = 'subs' then
      perform draft_finish(d.event_id);
    end if;
  end loop;
  return n;
end $$;

-- Estado completo para la página del torneo (lo que es público, más lo propio de quien mira).
create function public.draft_state(p_event uuid) returns jsonb
  language plpgsql stable security definer set search_path = public as $$
declare d event_drafts%rowtype; e events%rowtype; v_me uuid := draft_my_player(); gestor boolean; pub boolean; c int;
        v_round int; v_ord int; v_pot text;
        v_entry text; v_el record; v_min int;
begin
  select * into e from events where id = p_event;
  if not found or not event_visible(p_event) then raise exception 'No existe ese torneo' using errcode = 'P0002'; end if;
  select * into d from event_drafts where event_id = p_event;
  if not found then raise exception 'Este torneo no tiene draft' using errcode = 'P0002'; end if;
  gestor := can_manage_event(p_event);
  pub := d.status in ('ready', 'picking', 'paused', 'subs', 'closed');
  select count(*) into c from event_draft_entries where event_id = p_event and status = 'accepted';
  if d.turn between 1 and 4 * d.teams then select x.round, x.pick_order, x.pot into v_round, v_ord, v_pot from draft_turn_info(d.teams, d.turn) x; end if;
  select status into v_entry from event_draft_entries where event_id = p_event and player_id = v_me;
  select s.eligible, s.matches into v_el from season_live_standings s where s.player_id = v_me;
  select min_matches into v_min from seasons where status = 'active' limit 1;
  return jsonb_build_object(
    'status', d.status, 'mode', d.mode, 'max_teams', d.max_teams, 'teams', d.teams,
    'signup_closes_at', d.signup_closes_at, 'turn_seconds', d.turn_seconds, 'captain_hours', d.captain_hours,
    'pot_size', d.pot_size, 'subs_seconds', d.subs_seconds, 'subs_max', e.subs_max, 'scheduled_at', d.scheduled_at,
    'turn', d.turn, 'total_turns', 4 * d.teams, 'round', v_round, 'pot', v_pot, 'turn_ends_at', d.turn_ends_at,
    'paused_at', d.paused_at, 'paused_left_s', extract(epoch from d.paused_left)::int, 'subs_ends_at', d.subs_ends_at,
    'snapshot_at', d.snapshot_at, 'now', now(), 'updated_at', d.updated_at,
    'signed_up', c, 'teams_if_closed_now', case when d.status in ('preparing', 'signup', 'short') then draft_team_count(p_event, c) end,
    'manager', gestor,
    -- En "preparando" (testing o sin aprobar), quien gestiona ve a quiénes se invitaría al abrir la inscripción.
    'invitees', case when d.status = 'preparing' and gestor then (
      select coalesce(jsonb_agg(jsonb_build_object('player_id', s.player_id, 'nick', s.nick, 'photo_url', s.photo_url,
               'rank', s.rank, 'elo', s.elo, 'matches', s.matches) order by s.rank nulls last, s.nick), '[]')
        from season_live_standings s join draft_eligible() el on el.player_id = s.player_id) end,
    'me', case when v_me is not null then jsonb_build_object(
      'player_id', v_me, 'entry', v_entry, 'eligible', coalesce(v_el.eligible, false) and not draft_banned(v_me),
      'matches', coalesce(v_el.matches, 0), 'min_matches', v_min,
      'captain', (select jsonb_build_object('status', x.status, 'expires_at', x.expires_at, 'pick_order', x.pick_order, 'team_id', x.team_id)
                    from event_draft_captains x where x.event_id = p_event and x.player_id = v_me),
      'picked_by_team', (select k.team_id from event_draft_picks k where k.event_id = p_event and k.player_id = v_me)) end,
    'current', case when v_ord is not null and d.status in ('picking', 'paused') then (
      select jsonb_build_object('player_id', x.player_id, 'nick', pl.nick, 'team_id', x.team_id)
        from event_draft_captains x join players pl on pl.id = x.player_id
       where x.event_id = p_event and x.pick_order = v_ord and x.status = 'accepted') end,
    'captains', case when pub or gestor then (
      select coalesce(jsonb_agg(jsonb_build_object('player_id', x.player_id, 'nick', pl.nick, 'photo_url', pl.photo_url,
               'pick_order', x.pick_order, 'status', x.status, 'manual', p.manual,
               'team', case when x.team_id is not null then jsonb_build_object('id', t.id, 'name', t.name, 'tag', t.tag) end)
             order by x.pick_order nulls last, p.place), '[]')
        from event_draft_captains x join players pl on pl.id = x.player_id
        left join event_draft_pool p on p.event_id = x.event_id and p.player_id = x.player_id
        left join teams t on t.id = x.team_id
       where x.event_id = p_event and (gestor or x.status = 'accepted')) end,
    'pool', case when pub or gestor then (
      select coalesce(jsonb_agg(jsonb_build_object('player_id', p.player_id, 'nick', pl.nick, 'photo_url', pl.photo_url,
               'place', p.place, 'score', p.score, 'elo', p.elo, 'rating', p.rating, 'mixes', p.mixes, 'pot', p.pot,
               'team_id', k.team_id, 'sub', k.sub) order by p.place), '[]')
        from event_draft_pool p join players pl on pl.id = p.player_id
        left join event_draft_picks k on k.event_id = p.event_id and k.player_id = p.player_id
       where p.event_id = p_event) end,
    'picks', (select coalesce(jsonb_agg(jsonb_build_object('turn', k.turn, 'round', k.round, 'team_id', k.team_id, 'captain_id', k.captain_id,
               'player_id', k.player_id, 'nick', pl.nick, 'pot', k.pot, 'auto', k.auto, 'sub', k.sub,
               'added_by_organizer', k.added_by_organizer, 'at', k.created_at) order by k.id), '[]')
                from event_draft_picks k join players pl on pl.id = k.player_id where k.event_id = p_event));
end $$;

-- Los anotados para la lista pública (y, para quien gestiona, todos los invitados), por la RLS de event_draft_entries.
create view public.event_draft_entry_list with (security_invoker = true) as
select x.event_id, x.player_id, p.nick, p.photo_url, x.status, x.invited_at, x.answered_at, search_norm(p.nick) as search
  from event_draft_entries x join players p on p.id = x.player_id;
grant select on public.event_draft_entry_list to anon, authenticated;

-- =====================================================================================================
-- 9. Torneos: abrir la inscripción al aprobarse y no inscribir equipos a mano en un draft
-- =====================================================================================================
create function public.tg_events_draft() returns trigger
  language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.team_source is distinct from old.team_source
     and (exists (select 1 from event_drafts where event_id = new.id and status <> 'preparing')
          or exists (select 1 from tournament_registrations where event_id = new.id)) then
    raise exception 'Cómo se arman los equipos no se cambia con la inscripción abierta o con equipos inscritos' using errcode = 'V3901';
  end if;
  if new.team_source = 'draft' and new.historic then
    raise exception 'Un torneo histórico no se arma con draft';
  end if;
  -- Por ahora (Daniel, 2026-12-04) solo un admin crea un torneo con draft. Sin sesión (tareas de la base) no se mira.
  if new.team_source = 'draft' and (tg_op = 'INSERT' or old.team_source is distinct from 'draft')
     and auth.uid() is not null and not is_admin() then
    raise exception 'Por ahora solo un admin crea torneos con draft de capitanes' using errcode = '42501';
  end if;
  -- Con draft, solo eliminación directa o doble (Daniel, 2026-12-04).
  if new.team_source = 'draft' and new.template not in ('single', 'double') then
    raise exception 'Un torneo con draft se juega en eliminación directa o doble' using errcode = 'V3901';
  end if;
  -- (replanteo 173) el fixture de un torneo con draft se genera con el draft cerrado.
  if tg_op = 'UPDATE' and new.team_source = 'draft' and old.status = 'registration' and new.status = 'in_progress'
     and not exists (select 1 from event_drafts where event_id = new.id and status = 'closed') then
    raise exception 'El fixture se genera cuando termina el draft' using errcode = 'V3901';
  end if;
  return new;
end $$;
create trigger events_draft before insert or update of team_source, historic, status, template on public.events
  for each row execute function public.tg_events_draft();

create function public.tg_events_draft_open() returns trigger
  language plpgsql security definer set search_path = public as $$
begin
  if new.team_source = 'draft' then perform draft_open(new.id); end if;
  return null;
end $$;
create trigger events_draft_open after update of approval, testing on public.events
  for each row execute function public.tg_events_draft_open();

select pg_temp.reemplazar('public.event_register(uuid,uuid,uuid[],uuid[],integer)', array[
  ['    raise exception ''Solo se inscriben equipos oficiales'';
  end if;',
   '    raise exception ''Solo se inscriben equipos oficiales'';
  end if;
  -- (replanteo 173) en un torneo con draft los equipos salen del draft
  if e.team_source = ''draft'' then
    raise exception ''En un torneo con draft de capitanes los equipos salen del draft'' using errcode = ''V3901'';
  end if;']
]);

-- =====================================================================================================
-- 10. Nombres: únicos entre oficiales y de draft activos; el capitán de draft lo cambia sin esperar
-- =====================================================================================================
-- Un equipo del draft no se da de baja solo: su capitán sacaría a los jugadores que eligió. Lo saca el organizador.
select pg_temp.reemplazar('public.event_unregister(uuid,uuid)', array[
  ['  if e.status <> ''registration'' then raise exception ''El fixture ya está generado: el equipo no se puede dar de baja''; end if;',
   '  if e.status <> ''registration'' then raise exception ''El fixture ya está generado: el equipo no se puede dar de baja''; end if;
  -- (replanteo 173) un equipo del draft no se da de baja solo: lo saca el organizador
  if e.team_source = ''draft'' and not can_manage_event(p_event) then
    raise exception ''Un equipo del draft no se da de baja: si no pueden jugar, avísale al organizador'' using errcode = ''42501'';
  end if;']
]);
select pg_temp.reemplazar('public.team_rename(uuid,text,text)', array[
  ['select * into t from teams where id = p_team and kind = ''official'' for update;',
   'select * into t from teams where id = p_team and kind in (''official'', ''draft'') for update; -- (replanteo 173) draft'],
  ['if not adm and v_days > 0 and t.name_changed_at',
   'if not adm and t.kind = ''official'' and v_days > 0 and t.name_changed_at'],
  ['  if lower(v_name) <> lower(t.name) and exists (
       select 1 from teams where id <> p_team and kind = ''official'' and dissolved_at is null and lower(btrim(name)) = lower(v_name)) then',
   '  if t.kind = ''draft'' and exists (select 1 from events e where e.id = t.draft_event_id and e.status in (''finished'', ''cancelled'')) then
    raise exception ''El torneo terminó: el nombre del equipo queda como está'' using errcode = ''V3901'';
  end if;
  if lower(v_name) <> lower(t.name) and team_name_taken(v_name, p_team) then'],
  ['  if v_tag is distinct from t.tag and exists (',
   '  if t.kind = ''official'' and v_tag is distinct from t.tag and exists (']
]);

select pg_temp.reemplazar('public.team_create(text,text)', array[
  ['if exists (select 1 from teams where kind = ''official'' and dissolved_at is null and lower(btrim(name)) = lower(v_name)) then',
   'if team_name_taken(v_name, null) then -- (replanteo 173) también los de draft activos']
]);

select pg_temp.reemplazar('public.team_staff_rename(uuid,text,text,text)', array[
  ['exists (select 1 from teams where id <> p_team and kind = ''official'' and dissolved_at is null and lower(btrim(name)) = lower(v_name))',
   'team_name_taken(v_name, p_team) /* (replanteo 173) */'],
  ['if v_tag is distinct from upper(coalesce(t.tag, '''')) and exists',
   'if t.kind = ''official'' and v_tag is distinct from upper(coalesce(t.tag, '''')) and exists']
]);

select pg_temp.reemplazar('public.team_staff_begin(uuid,text,boolean)', array[
  ['select * into t from teams where id = p_team and kind = ''official'' for update;',
   'select * into t from teams where id = p_team and kind in (''official'', ''draft'') for update; -- (replanteo 173) draft']
]);

-- Moderar equipos: los de draft con el torneo sin terminar, y los reportes de nombre abiertos.
do $$
declare d text := pg_get_viewdef('public.admin_team_list'::regclass, true); marca text := E'\n   FROM teams t';
        w text := E'WHERE t.kind = ''official''::text AND t.dissolved_at IS NULL;';
begin
  if position(marca in d) = 0 or position(w in d) = 0 then raise exception 'replanteo 173: admin_team_list cambió de forma'; end if;
  d := replace(d, marca, E',\n    t.kind,\n    t.draft_event_id,\n    ( SELECT count(*)::integer FROM team_name_reports nr WHERE nr.team_id = t.id AND nr.status = ''open''::text) AS name_reports_open' || marca);
  d := replace(d, w, E'WHERE (t.kind = ''official''::text AND t.dissolved_at IS NULL OR t.kind = ''draft''::text AND (EXISTS ( SELECT 1 FROM events de WHERE de.id = t.draft_event_id AND (de.status <> ALL (ARRAY[''finished''::text, ''cancelled''::text])))));');
  execute 'create or replace view public.admin_team_list with (security_invoker = true) as ' || d;
end $$;

-- =====================================================================================================
-- 11. Reportes de nombre
-- =====================================================================================================
create function public.team_name_report(p_team uuid, p_reason text, p_note text default null) returns uuid
  language plpgsql security definer set search_path = public as $$
declare t teams%rowtype; v_id uuid; v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if auth.uid() is null then raise exception 'Tienes que iniciar sesión' using errcode = '42501'; end if;
  select * into t from teams where id = p_team and kind in ('official', 'draft') and dissolved_at is null;
  if not found then raise exception 'No existe ese equipo' using errcode = 'P0002'; end if;
  if p_reason not in ('offensive', 'impersonation', 'other') then raise exception 'Motivo desconocido'; end if;
  if char_length(v_note) > 300 then raise exception 'La nota tiene hasta 300 caracteres'; end if;
  -- Hasta 20 reportes por día por cuenta.
  if (select count(*) from team_name_reports where reporter = auth.uid() and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Llegaste al máximo de reportes por hoy' using errcode = 'V3901';
  end if;
  insert into team_name_reports(team_id, name, reporter, reason, note) values (p_team, t.name, auth.uid(), p_reason, v_note)
  on conflict (team_id, name, reporter) do nothing returning id into v_id;
  if v_id is null then raise exception 'Ya reportaste este nombre' using errcode = 'V3901'; end if;
  -- Un aviso por nombre: con el primer reporte abierto.
  if (select count(*) from team_name_reports where team_id = p_team and name = t.name and status = 'open') = 1 then
    perform notify(notify_staff_ids(), 'admin_team_name_report',
                   jsonb_build_object('team', jsonb_build_object('id', t.id, 'name', t.name, 'kind', t.kind), 'reason', p_reason),
                   'admin_team_name_report:' || v_id, false);
  end if;
  return v_id;
end $$;

create function public.team_name_reports_list(p_status text default 'open', p_q text default null, p_limit int default 20, p_offset int default 0)
  returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v jsonb; n int; q text := nullif(search_norm(btrim(coalesce(p_q, ''))), '');
begin
  if not is_moderator() then raise exception 'Solo un moderador o un admin' using errcode = '42501'; end if;
  with f as (
    select r.*, t.name as team_name, t.tag as team_tag, t.kind as team_kind, t.draft_event_id, pr.tag as reporter_alias
      from team_name_reports r join teams t on t.id = r.team_id left join profiles pr on pr.id = r.reporter
     where (p_status is null or r.status = p_status)
       and (q is null or search_norm(r.name || ' ' || t.name || ' ' || coalesce(t.tag, '')) like '%' || q || '%'))
  select (select count(*) from f),
         (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'team_id', team_id, 'team_name', team_name, 'team_tag', team_tag,
                   'team_kind', team_kind, 'draft_event_id', draft_event_id, 'name', name, 'reason', reason, 'note', note,
                   'reporter_alias', reporter_alias, 'status', status, 'created_at', created_at, 'resolved_at', resolved_at)
                   order by created_at desc), '[]')
            from (select * from f order by created_at desc limit least(greatest(coalesce(p_limit, 20), 1), 100) offset greatest(coalesce(p_offset, 0), 0)) g)
    into n, v;
  return jsonb_build_object('items', v, 'total', n);
end $$;

-- Resolver: descartar o marcar como cambiado. Vale para todos los reportes abiertos de ese nombre.
create function public.team_name_report_resolve(p_id uuid, p_action text) returns int
  language plpgsql security definer set search_path = public as $$
declare r team_name_reports%rowtype; n int;
begin
  if not is_moderator() then raise exception 'Solo un moderador o un admin' using errcode = '42501'; end if;
  if p_action not in ('dismissed', 'renamed') then raise exception 'Acción desconocida'; end if;
  select * into r from team_name_reports where id = p_id;
  if not found then raise exception 'No existe ese reporte' using errcode = 'P0002'; end if;
  update team_name_reports set status = p_action, resolved_by = auth.uid(), resolved_at = now()
   where team_id = r.team_id and name = r.name and status = 'open';
  get diagnostics n = row_count;
  perform notifications_resolve('admin_team_name_report:' || x.id, 'accepted') from team_name_reports x where x.team_id = r.team_id and x.name = r.name;
  return n;
end $$;

-- Al cambiar el nombre (el capitán o el staff), los reportes abiertos del nombre viejo quedan como cambiados.
create function public.tg_team_name_reports_renamed() returns trigger
  language plpgsql security definer set search_path = public as $$
begin
  update team_name_reports set status = 'renamed', resolved_by = auth.uid(), resolved_at = now()
   where team_id = new.id and name = old.name and status = 'open';
  return null;
end $$;
create trigger team_name_reports_renamed after update of name on public.teams
  for each row when (old.name is distinct from new.name) execute function public.tg_team_name_reports_renamed();

-- =====================================================================================================
-- 12. Avisos
-- =====================================================================================================
select pg_temp.reemplazar('public.notification_category(text)', array[
  ['    when p_type in (''friend_request'', ''friend_accepted'') then ''friends'' -- (replanteo 85)',
   '    when p_type in (''draft_invite'', ''draft_captain'', ''draft_dropped'', ''draft_your_turn'', ''draft_picked'', ''draft_subs_open'',
                    ''draft_sub_picked'', ''draft_sub_added'', ''draft_short'') then ''tournament'' -- (replanteo 173)
    when p_type in (''admin_team_name_report'') then ''admin'' -- (replanteo 173)
    when p_type in (''friend_request'', ''friend_accepted'') then ''friends'' -- (replanteo 85)']
]);
select pg_temp.reemplazar('public.notification_required(text)', array[
  ['''team_staff_action'')', '''team_staff_action'', ''draft_invite'', ''draft_captain'', ''draft_your_turn'') -- (replanteo 173)']
]);
select pg_temp.reemplazar('public.notify(uuid[],text,jsonb,text,boolean)', array[
  ['p_type in (''team_invite'', ''team_join_request'', ''friend_request''), auth.uid()',
   'p_type in (''team_invite'', ''team_join_request'', ''friend_request'', ''draft_invite'', ''draft_captain''), auth.uid() -- (replanteo 173)']
]);

-- =====================================================================================================
-- 12b. Avisos: "Nuevo torneo" dice si es con draft, y al borrar un torneo sus invitaciones dejan de estar pendientes
-- =====================================================================================================
select pg_temp.reemplazar('public.tg_notify_events()', array[
  ['''event_new'', jsonb_build_object(''event'', event_ref(new.id), ''starts_on'', new.starts_on));
    end if;
    return null;',
   '''event_new'', jsonb_build_object(''event'', event_ref(new.id), ''starts_on'', new.starts_on, ''team_source'', new.team_source)); -- (replanteo 173)
    end if;
    return null;'],
  ['''event_new'', jsonb_build_object(''event'', event_ref(new.id), ''starts_on'', new.starts_on));
  end if;
  if new.status = old.status',
   '''event_new'', jsonb_build_object(''event'', event_ref(new.id), ''starts_on'', new.starts_on, ''team_source'', new.team_source)); -- (replanteo 173)
  end if;
  if new.status = old.status']
]);

-- En un equipo de draft el jugador ya supo que juega (draft_picked, draft_sub_picked o draft_sub_added): sin event_lineup.
select pg_temp.reemplazar('public.tg_notify_registration_players()', array[
  ['if v_user is null or v_user is not distinct from (select captain_id from teams where id = r.team_id) then return null; end if;',
   'if v_user is null or v_user is not distinct from (select captain_id from teams where id = r.team_id) then return null; end if;
  if exists (select 1 from teams where id = r.team_id and kind = ''draft'') then return null; end if;   -- (replanteo 173)']
]);

create function public.tg_event_drafts_gone() returns trigger
  language plpgsql security definer set search_path = public as $$
begin
  update notifications set resolution = 'cancelled'
   where resolution is null and ref like 'draft\_%:' || old.event_id || '%';
  return old;
end $$;
create trigger event_drafts_gone after delete on public.event_drafts
  for each row execute function public.tg_event_drafts_gone();

-- =====================================================================================================
-- 13. Permisos
-- =====================================================================================================
revoke all on function public.draft_banned(uuid), public.draft_eligible(), public.draft_my_player(), public.draft_event_json(uuid),
  public.draft_team_count(uuid, int), public.draft_scores(uuid), public.draft_sync_invites(uuid), public.draft_open(uuid),
  public.draft_invite_new(), public.draft_assign(uuid), public.draft_do_close(uuid), public.draft_sync_captains(uuid),
  public.draft_captain_drop(uuid, uuid, text), public.draft_make_ready(uuid), public.draft_next_turn(uuid),
  public.draft_apply_pick(uuid, uuid, boolean), public.draft_free_players(uuid), public.draft_subs_done(uuid),
  public.draft_open_subs(uuid), public.draft_finish(uuid), public.tg_events_draft(), public.tg_events_draft_open(),
  public.tg_team_name_reports_renamed(), public.tg_event_drafts_gone()
  from public, anon, authenticated;
grant execute on function public.draft_invite_new() to service_role;
revoke all on function public.draft_tick(uuid), public.draft_state(uuid), public.team_name_taken(text, uuid),
  public.draft_pot_each(int, int, int), public.draft_turn_info(int, int) from public;
revoke all on function public.draft_eligible_count() from public, anon;
grant execute on function public.draft_eligible_count() to authenticated, service_role;
grant execute on function public.draft_tick(uuid), public.draft_state(uuid), public.team_name_taken(text, uuid),
  public.draft_pot_each(int, int, int), public.draft_turn_info(int, int) to anon, authenticated, service_role;
revoke all on function public.draft_configure(uuid, text, int, timestamptz, int, int, int, int, timestamptz),
  public.draft_signup(uuid, boolean), public.draft_close_signup(uuid), public.draft_extend_signup(uuid, timestamptz),
  public.draft_preview(uuid), public.draft_set_category(uuid, uuid, text), public.draft_invite_captains(uuid),
  public.draft_captain_answer(uuid, boolean), public.draft_start(uuid), public.draft_pause(uuid), public.draft_resume(uuid),
  public.draft_pick(uuid, uuid), public.draft_pick_sub(uuid, uuid), public.draft_close(uuid), public.draft_add_sub(uuid, uuid, uuid),
  public.team_name_report(uuid, text, text), public.team_name_reports_list(text, text, int, int), public.team_name_report_resolve(uuid, text)
  from public, anon;
grant execute on function public.draft_configure(uuid, text, int, timestamptz, int, int, int, int, timestamptz),
  public.draft_signup(uuid, boolean), public.draft_close_signup(uuid), public.draft_extend_signup(uuid, timestamptz),
  public.draft_preview(uuid), public.draft_set_category(uuid, uuid, text), public.draft_invite_captains(uuid),
  public.draft_captain_answer(uuid, boolean), public.draft_start(uuid), public.draft_pause(uuid), public.draft_resume(uuid),
  public.draft_pick(uuid, uuid), public.draft_pick_sub(uuid, uuid), public.draft_close(uuid), public.draft_add_sub(uuid, uuid, uuid),
  public.team_name_report(uuid, text, text), public.team_name_reports_list(text, text, int, int), public.team_name_report_resolve(uuid, text)
  to authenticated, service_role;

commit;
