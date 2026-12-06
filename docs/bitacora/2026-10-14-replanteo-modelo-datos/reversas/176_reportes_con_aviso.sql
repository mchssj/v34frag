-- Inversa del replanteo 176 (reportes desde cualquier partida, con aviso al staff).
-- Borra los reportes hechos desde una partida que no tienen sala (match_id sin lobby_id): no entran en el check viejo.
-- Los avisos admin_*_report ya mandados quedan en la campana.
begin;

create or replace function pg_temp.reemplazar(fn regprocedure, cambios text[][]) returns void language plpgsql as $$
declare d text := pg_get_functiondef(fn); i int; a text; b text;
begin
  for i in 1 .. array_length(cambios, 1) loop
    a := replace(cambios[i][1], E'\r', ''); b := replace(cambios[i][2], E'\r', '');
    if position(a in d) = 0 then
      raise exception 'reversa 176: en % no se encontró: %', fn, left(a, 80);
    end if;
    d := replace(d, a, b);
  end loop;
  execute d;
end $$;

drop trigger mm_reports_notify on public.mm_reports;
drop trigger profile_comment_reports_notify on public.profile_comment_reports;
drop trigger tierlist_reports_notify on public.tierlist_reports;
drop trigger profile_media_reports_notify on public.profile_media_reports;
drop function public.tg_reports_notify();
drop function public.notify_support_ids();

select pg_temp.reemplazar('public.notification_category(text)', array[
  ['    when p_type in (''admin_player_report'', ''admin_comment_report'', ''admin_tierlist_report'', ''admin_media_report'') then ''admin'' -- (replanteo 176)
', '']
]);

select pg_temp.reemplazar('public.mm_admin_resolve_report(uuid,text,integer)', array[
  ['if not is_moderator() then raise exception ''Solo moderadores y admins'' using errcode = ''42501''; end if; -- (replanteo 176)',
   'if not is_admin() then raise exception ''Solo un admin puede resolver reportes'' using errcode = ''42501''; end if;']
]);
select pg_temp.reemplazar('public.mm_admin_lists(text,text)', array[
  ['if p_what = ''penalties'' then -- (replanteo 117',
   'if p_what = ''reports'' and not is_admin() then raise exception ''Solo un admin ve los reportes'' using errcode = ''42501''; end if;
  if p_what = ''penalties'' then -- (replanteo 117'],
  ['''reported_user_id'', r.reported_id,
        ''match_id'', coalesce(r.match_id, (select match_id from mm_lobbies where id = r.lobby_id)),
        ''match_kind'', (select kind from matches where id = coalesce(r.match_id, (select match_id from mm_lobbies where id = r.lobby_id))))',
   '''reported_user_id'', r.reported_id)']
]);

drop function public.mm_report_match(uuid, uuid, text, text);
drop function public.match_report_state(uuid);

delete from public.mm_reports where lobby_id is null and message is null;
drop index public.mm_reports_reporter_dia;
drop index public.mm_reports_pendientes;
alter table public.mm_reports drop constraint mm_reports_match_unico;
alter table public.mm_reports drop constraint mm_reports_origen;
alter table public.mm_reports add constraint mm_reports_sala_o_mensaje check (lobby_id is not null or message is not null);
alter table public.mm_reports drop column match_id;

notify pgrst, 'reload schema';

commit;
