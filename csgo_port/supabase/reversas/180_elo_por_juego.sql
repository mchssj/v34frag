-- Inversa del replanteo 180 (el ELO de CSSO y CS:GO en toda la web): las funciones y vistas como antes.
-- Las vistas pierden la columna `game`, así que se borran y se vuelven a crear con su definición, opciones, permisos y
-- comentario de antes. La API y la web del parche 180 dejan de andar: volver también a la web de antes.

begin;

do $$ begin
  if to_regclass('public.replanteo180_funciones') is null then
    raise exception 'inversa 180: no está aplicada (falta replanteo180_funciones)';
  end if;
end $$;

create or replace function pg_temp.poner_acl(kind text, obj text, acl aclitem[], v_owner oid) returns void language plpgsql as $$
declare r record;
begin
  execute format('revoke all on %s %s from public, anon, authenticated, service_role', kind, obj);
  if acl is null then
    if kind = 'function' then execute format('grant execute on function %s to public', obj); end if;
    return;
  end if;
  for r in select a.privilege_type, a.grantee from aclexplode(acl) a where a.grantee <> v_owner loop
    execute format('grant %s on %s %s to %s', r.privilege_type, kind, obj,
                   case when r.grantee = 0 then 'public' else quote_ident(r.grantee::regrole::text) end);
  end loop;
end $$;

-- Funciones
drop function public.player_game_elos(uuid);
drop function public.elo_recompute_player(text, text[]);
alter function public.elo_recompute_player_base(text, text[]) rename to elo_recompute_player;

do $$
declare r record;
begin
  for r in select nombre, def, acl from public.replanteo180_funciones where nombre not like 'view:%' loop
    execute r.def;
    perform pg_temp.poner_acl('function', 'public.' || r.nombre, r.acl,
                              (select proowner from pg_proc where oid = to_regprocedure('public.' || r.nombre)));
  end loop;
end $$;

-- Vistas: de la que depende de otra a la base, y después al revés.
drop view public.mix_stats;
drop view public.mix_list;
drop view public.live_match_list;
drop view public.player_matches;
drop view public.player_elo_history;

do $$
declare r record; v text;
begin
  for r in select * from public.replanteo180_funciones where nombre like 'view:%' order by orden loop
    v := 'public.' || substr(r.nombre, 6);
    execute 'create view ' || v
         || case when r.opciones is null then '' else ' with (' || array_to_string(r.opciones, ', ') || ')' end
         || ' as ' || r.def;
    perform pg_temp.poner_acl('table', v, r.acl, (select relowner from pg_class where oid = v::regclass));
    if r.comentario is not null then execute format('comment on view %s is %L', v, r.comentario); end if;
  end loop;
end $$;

drop table public.replanteo180_funciones;

notify pgrst, 'reload schema';
commit;
