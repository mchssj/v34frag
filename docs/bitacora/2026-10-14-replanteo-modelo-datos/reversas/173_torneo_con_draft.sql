-- Inversa del replanteo 173 (torneo con draft de capitanes, docs/bitacora/2026-12-03-torneo-con-draft).
-- Aborta si hay drafts o equipos de draft: se perderían. Deja las funciones como antes (los fragmentos al revés),
-- admin_team_list como estaba (con sus permisos) y borra lo nuevo.
begin;

do $$
begin
  if to_regclass('public.event_drafts') is null then raise exception 'inversa 173: el replanteo 173 no está aplicado'; end if;
  if exists (select 1 from public.event_drafts) or exists (select 1 from public.teams where kind = 'draft')
     or exists (select 1 from public.events where team_source = 'draft') then
    raise exception 'inversa 173: hay torneos con draft o equipos de draft';
  end if;
end $$;

create or replace function pg_temp.reemplazar(fn regprocedure, cambios text[][]) returns void language plpgsql as $$
declare d text := pg_get_functiondef(fn); i int; a text; b text;
begin
  for i in 1 .. array_length(cambios, 1) loop
    a := replace(cambios[i][1], E'\r', ''); b := replace(cambios[i][2], E'\r', '');
    if position(a in d) = 0 then
      raise exception 'inversa 173: en % no se encontró: %', fn, left(a, 80);
    end if;
    d := replace(d, a, b);
  end loop;
  execute d;
end $$;

select pg_temp.reemplazar('public.event_unregister(uuid,uuid)', array[
  ['
  -- (replanteo 173) un equipo del draft no se da de baja solo: lo saca el organizador
  if e.team_source = ''draft'' and not can_manage_event(p_event) then
    raise exception ''Un equipo del draft no se da de baja: si no pueden jugar, avísale al organizador'' using errcode = ''42501'';
  end if;', '']
]);
select pg_temp.reemplazar('public.tg_notify_registration_players()', array[
  ['
  if exists (select 1 from teams where id = r.team_id and kind = ''draft'') then return null; end if;   -- (replanteo 173)', '']
]);
select pg_temp.reemplazar('public.tg_notify_events()', array[
  ['''starts_on'', new.starts_on, ''team_source'', new.team_source)); -- (replanteo 173)', '''starts_on'', new.starts_on));']
]);
select pg_temp.reemplazar('public.event_register(uuid,uuid,uuid[],uuid[],integer)', array[
  ['
  -- (replanteo 173) en un torneo con draft los equipos salen del draft
  if e.team_source = ''draft'' then
    raise exception ''En un torneo con draft de capitanes los equipos salen del draft'' using errcode = ''V3901'';
  end if;', '']
]);
select pg_temp.reemplazar('public.team_rename(uuid,text,text)', array[
  ['select * into t from teams where id = p_team and kind in (''official'', ''draft'') for update; -- (replanteo 173) draft',
   'select * into t from teams where id = p_team and kind = ''official'' for update;'],
  ['if not adm and t.kind = ''official'' and v_days > 0 and t.name_changed_at',
   'if not adm and v_days > 0 and t.name_changed_at'],
  ['  if t.kind = ''draft'' and exists (select 1 from events e where e.id = t.draft_event_id and e.status in (''finished'', ''cancelled'')) then
    raise exception ''El torneo terminó: el nombre del equipo queda como está'' using errcode = ''V3901'';
  end if;
  if lower(v_name) <> lower(t.name) and team_name_taken(v_name, p_team) then',
   '  if lower(v_name) <> lower(t.name) and exists (
       select 1 from teams where id <> p_team and kind = ''official'' and dissolved_at is null and lower(btrim(name)) = lower(v_name)) then'],
  ['  if t.kind = ''official'' and v_tag is distinct from t.tag and exists (',
   '  if v_tag is distinct from t.tag and exists (']
]);
select pg_temp.reemplazar('public.team_create(text,text)', array[
  ['if team_name_taken(v_name, null) then -- (replanteo 173) también los de draft activos',
   'if exists (select 1 from teams where kind = ''official'' and dissolved_at is null and lower(btrim(name)) = lower(v_name)) then']
]);
select pg_temp.reemplazar('public.team_staff_rename(uuid,text,text,text)', array[
  ['team_name_taken(v_name, p_team) /* (replanteo 173) */',
   'exists (select 1 from teams where id <> p_team and kind = ''official'' and dissolved_at is null and lower(btrim(name)) = lower(v_name))'],
  ['if t.kind = ''official'' and v_tag is distinct from upper(coalesce(t.tag, '''')) and exists',
   'if v_tag is distinct from upper(coalesce(t.tag, '''')) and exists']
]);
select pg_temp.reemplazar('public.team_staff_begin(uuid,text,boolean)', array[
  ['select * into t from teams where id = p_team and kind in (''official'', ''draft'') for update; -- (replanteo 173) draft',
   'select * into t from teams where id = p_team and kind = ''official'' for update;']
]);
-- Los avisos de los tipos nuevos se van antes: sin su categoría no pasarían notifications_type_ok.
delete from public.notifications where type like 'draft\_%' or type = 'admin_team_name_report';
select pg_temp.reemplazar('public.notification_category(text)', array[
  ['    when p_type in (''draft_invite'', ''draft_captain'', ''draft_dropped'', ''draft_your_turn'', ''draft_picked'', ''draft_subs_open'',
                    ''draft_sub_picked'', ''draft_sub_added'', ''draft_short'') then ''tournament'' -- (replanteo 173)
    when p_type in (''admin_team_name_report'') then ''admin'' -- (replanteo 173)
', '']
]);
select pg_temp.reemplazar('public.notification_required(text)', array[
  ['''team_staff_action'', ''draft_invite'', ''draft_captain'', ''draft_your_turn'') -- (replanteo 173)', '''team_staff_action'')']
]);
select pg_temp.reemplazar('public.notify(uuid[],text,jsonb,text,boolean)', array[
  ['p_type in (''team_invite'', ''team_join_request'', ''friend_request'', ''draft_invite'', ''draft_captain''), auth.uid() -- (replanteo 173)',
   'p_type in (''team_invite'', ''team_join_request'', ''friend_request''), auth.uid()']
]);

-- admin_team_list como antes, con los mismos permisos.
create temp table acl173 as
select a.grantee::regrole::text as grantee, a.privilege_type
  from pg_class c cross join lateral aclexplode(c.relacl) a
 where c.oid = 'public.admin_team_list'::regclass and a.grantee <> 0;
drop view public.admin_team_list;
create view public.admin_team_list with (security_invoker = true) as
 SELECT t.id,
    t.name,
    t.tag,
    t.logo_url,
    t.founded_at,
    cp.id AS captain_player_id,
    cp.nick AS captain_alias,
    ( SELECT count(*)::integer AS count
           FROM team_members m
          WHERE m.team_id = t.id AND m.left_at IS NULL) AS members,
    team_players(t.id) AS players,
    ( SELECT count(*)::integer AS count
           FROM tournament_registrations r
             JOIN events e ON e.id = r.event_id
          WHERE r.team_id = t.id AND (e.status = ANY (ARRAY['registration'::text, 'in_progress'::text]))) AS events_active,
    team_name_blocked(t.name, t.tag) AS blocked,
    ( SELECT max(a.at) AS max
           FROM team_audit a
          WHERE a.team_id = t.id) AS last_change_at,
    search_norm((((t.name || ' '::text) || COALESCE(t.tag, ''::text)) || ' '::text) || COALESCE(( SELECT string_agg(p.nick, ' '::text) AS string_agg
           FROM team_members m
             JOIN players p ON p.id = m.player_id
          WHERE m.team_id = t.id AND m.left_at IS NULL), ''::text)) AS search
   FROM teams t
     LEFT JOIN players cp ON cp.user_id = t.captain_id
  WHERE t.kind = 'official'::text AND t.dissolved_at IS NULL;
do $$
declare r record;
begin
  for r in select * from acl173 loop
    execute format('grant %s on public.admin_team_list to %s', r.privilege_type, quote_ident(r.grantee));
  end loop;
end $$;

drop trigger team_name_reports_renamed on public.teams;
drop trigger events_draft on public.events;
drop trigger events_draft_open on public.events;
drop trigger event_drafts_gone on public.event_drafts;
drop view public.event_draft_entry_list;

drop function public.tg_event_drafts_gone(), public.tg_team_name_reports_renamed(), public.tg_events_draft(), public.tg_events_draft_open(),
  public.team_name_report(uuid, text, text), public.team_name_reports_list(text, text, int, int), public.team_name_report_resolve(uuid, text),
  public.draft_state(uuid), public.draft_tick(uuid), public.draft_eligible_count(), public.draft_add_sub(uuid, uuid, uuid), public.draft_close(uuid),
  public.draft_finish(uuid), public.draft_pick_sub(uuid, uuid), public.draft_open_subs(uuid), public.draft_subs_done(uuid),
  public.draft_free_players(uuid), public.draft_pick(uuid, uuid), public.draft_apply_pick(uuid, uuid, boolean),
  public.draft_next_turn(uuid), public.draft_resume(uuid), public.draft_pause(uuid), public.draft_start(uuid),
  public.draft_make_ready(uuid), public.draft_captain_answer(uuid, boolean), public.draft_captain_drop(uuid, uuid, text),
  public.draft_invite_captains(uuid), public.draft_sync_captains(uuid), public.draft_set_category(uuid, uuid, text),
  public.draft_preview(uuid), public.draft_extend_signup(uuid, timestamptz), public.draft_close_signup(uuid),
  public.draft_do_close(uuid), public.draft_assign(uuid), public.draft_invite_new(), public.draft_signup(uuid, boolean),
  public.draft_configure(uuid, text, int, timestamptz, int, int, int, int, timestamptz), public.draft_open(uuid),
  public.draft_sync_invites(uuid), public.draft_scores(uuid), public.draft_turn_info(int, int), public.draft_pot_each(int, int, int),
  public.draft_team_count(uuid, int), public.team_name_taken(text, uuid), public.draft_event_json(uuid), public.draft_my_player(),
  public.draft_eligible(), public.draft_banned(uuid);

drop table public.team_name_reports, public.event_draft_picks, public.event_draft_captains, public.event_draft_override_log,
  public.event_draft_overrides, public.event_draft_pool, public.event_draft_entries, public.event_drafts;

drop index public.teams_draft_event;
alter table public.teams drop column draft_event_id;
alter table public.teams drop constraint teams_kind_check;
alter table public.teams add constraint teams_kind_check check (kind in ('official', 'pcw', 'historic'));
alter table public.events drop column team_source;

commit;
