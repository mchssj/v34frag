-- Inversa del replanteo 187 (el recálculo del ELO en segundo plano).
-- Vuelve a recalcular dentro del pedido: deshace los mismos reemplazos de texto del 187 y borra los pedidos, sus
-- funciones y el aviso admin_elo_recompute_failed de notification_category. Si hay un pedido sin terminar, se niega:
-- primero hay que dejar que la tarea lo haga (o llamar a elo_recompute_all() desde el SQL Editor y borrarlo).
-- El rol elo_worker no se toca (deploy/supabase/elo_worker.sql).
begin;

do $$
begin
  if to_regclass('public.elo_recompute_requests') is null then
    raise exception 'inversa 187: no está aplicado';
  end if;
  if exists (select 1 from public.elo_recompute_requests where finished_at is null) then
    raise exception 'inversa 187: hay un recálculo pendiente o corriendo';
  end if;
end $$;

do $$
declare
  c record;
  d text;
begin
  for c in select * from (values
    ('public.elo_remove_adjustment(bigint)'::regprocedure,
     '    perform elo_recompute_all();',
     '    perform elo_recompute_request(''deshacer un ajuste'');  -- (replanteo 187)'),
    ('public.claim_with_code(text,text,text,text)'::regprocedure,
     'then perform elo_recompute_all(); end if;',
     'then perform elo_recompute_request(''vincular un SteamID con ELO''); perform set_config(''v34.claim_merge'', ''on'', true); end if;  -- (replanteo 187)'),
    ('public.claim_with_code(text,text,text,text)'::regprocedure,
     '''Listo: sumamos este SteamID a tu ficha''',
     '''Listo: sumamos este SteamID a tu ficha'' || case when current_setting(''v34.claim_merge'', true) = ''on'' then ''. Tu ELO se junta en uno o dos minutos'' else '''' end'),
    -- Sin el port de CS:GO es elo_apply_match; el 178 la renombra a elo_apply_match_base (y el cambio pasa con ella).
    (coalesce(to_regprocedure('public.elo_apply_match_base(uuid)'), 'public.elo_apply_match(uuid)'::regprocedure),
     '    perform elo_recompute_all();',
     '    perform elo_recompute_request(''mix anterior a un cambio de temporada'');  -- (replanteo 187)'),
    ('public.elo_pcw_link()'::regprocedure,
     '  perform elo_recompute_all();',
     '  perform elo_recompute_request(''mix vinculado a una PCW'');  -- (replanteo 187)'),
    ('public.steam_make_primary(text,uuid)'::regprocedure,
     '    perform elo_recompute_all();',
     '    perform elo_recompute_request(''cambio de SteamID principal'');  -- (replanteo 187)'),
    ('public.elo_set_config(integer,integer,numeric,integer,integer,boolean,integer,integer,numeric,numeric,numeric,numeric,integer,integer)'::regprocedure,
     '    return elo_recompute_all();',
     '    perform elo_recompute_request(''reglas del ELO'');  -- (replanteo 187)
    return 0;')
  ) as x(fn, viejo, nuevo)
  loop
    d := pg_get_functiondef(c.fn);
    if position(c.nuevo in d) = 0 then
      raise exception 'inversa 187: en % no está: %', c.fn, c.nuevo;
    end if;
    execute replace(d, c.nuevo, c.viejo);
  end loop;

  d := pg_get_functiondef('public.notification_category(text)'::regprocedure);
  if position('''admin_elo_recompute_failed'', ' in d) = 0 then
    raise exception 'inversa 187: notification_category no tiene admin_elo_recompute_failed';
  end if;
  execute replace(d, '''admin_elo_recompute_failed'', ', '');
end $$;

delete from public.notifications where type = 'admin_elo_recompute_failed';
drop function public.elo_recompute_status();
drop function public.elo_recompute_run(bigint);
drop function public.elo_recompute_take();
drop function public.elo_recompute_request(text);
drop table public.elo_recompute_requests;

commit;
