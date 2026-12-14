-- Inversa del replanteo 185 (torneos, draft, PCW y mapas por juego): todo vuelve a como quedó en el 184.
-- Se niega si hay torneos o PCW de otro juego (al quitar la columna pasarían a ser de v34): hay que borrarlos antes.
-- Los mapas de otros juegos se borran y los de v34 que quitó el 185 vuelven. La API y la web del parche 185 dejan de
-- andar: volver también a las de antes.

begin;

do $$ begin
  if to_regclass('public.replanteo185_respaldo') is null then raise exception 'inversa 185: no está aplicada'; end if;
  if exists (select 1 from public.events where game <> 'v34') then
    raise exception 'inversa 185: hay torneos de otro juego'; end if;
  if exists (select 1 from public.pcw_posts p join public.teams t on t.id = p.team_id where t.game <> 'v34' and p.status in ('open', 'matched')) then
    raise exception 'inversa 185: hay PCW de otro juego abiertas o por jugar'; end if;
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

create or replace function pg_temp.vista_de_antes(v text) returns void language plpgsql as $$
declare r public.replanteo185_respaldo%rowtype;
begin
  select * into strict r from public.replanteo185_respaldo where tipo = 'view' and firma = v;
  execute 'drop view public.' || v;
  execute 'create view public.' || v || case when r.opciones is null then '' else ' with (' || array_to_string(r.opciones, ', ') || ')' end
          || ' as ' || r.def;
  perform pg_temp.poner_acl('table', 'public.' || v, r.acl, (select relowner from pg_class where oid = ('public.' || v)::regclass));
  if r.comentario is not null then execute format('comment on view public.%s is %L', v, r.comentario); end if;
end $$;

-- Vistas (pierden la columna game).
select pg_temp.vista_de_antes('event_list'), pg_temp.vista_de_antes('pcw_post_list'), pg_temp.vista_de_antes('game_servers_public');

-- Funciones: fuera las que cambiaron de argumentos, y todas como antes.
do $$
declare r record;
begin
  for r in select nueva from public.replanteo185_respaldo where tipo = 'function' and nueva is not null loop
    execute 'drop function ' || r.nueva;
  end loop;
  for r in select * from public.replanteo185_respaldo where tipo = 'function' order by orden loop
    execute r.def;
    perform pg_temp.poner_acl('function', r.firma, r.acl, (select proowner from pg_proc where oid = r.firma::regprocedure));
    if r.comentario is not null then execute format('comment on function %s is %L', r.firma, r.comentario); end if;
  end loop;
end $$;
drop function public.event_game(uuid);

-- Torneos.
drop index public.events_game;
alter table public.events drop column game;

-- Mapas: un solo catálogo otra vez, con los de v34 que quitó el 185.
drop trigger mm_maps_game on public.mm_mode_maps;
drop trigger mm_maps_game on public.mm_prevetos;
drop function public.mm_maps_game();
alter table public.mm_mode_maps drop constraint mm_mode_maps_map_fkey;
alter table public.mm_prevetos drop constraint mm_prevetos_map_fkey;
insert into public.map_pool (game, name, versions, position, active, image_url, mixes, veto_default)
select 'v34', name, versions, position, active, image_url, mixes, veto_default from public.replanteo185_mapas;

do $$
declare v text;
begin
  select x.map into v from (select map from public.mm_mode_maps union select map from public.mm_prevetos) x
   where not exists (select 1 from public.map_pool m where m.game = 'v34' and m.name = x.map) limit 1;
  if v is not null then raise exception 'inversa 185: el mapa % solo existe en otro juego y lo usa un modo', v; end if;
end $$;

delete from public.map_pool where game <> 'v34';
alter table public.map_pool drop constraint map_pool_pkey;
alter table public.map_pool drop column game;
alter table public.map_pool add constraint map_pool_pkey primary key (name);
alter table public.mm_mode_maps drop column game;
alter table public.mm_prevetos drop column game;
alter table public.mm_mode_maps add constraint mm_mode_maps_map_fkey foreign key (map)
  references public.map_pool (name) on update cascade on delete cascade;
alter table public.mm_prevetos add constraint mm_prevetos_map_fkey foreign key (map)
  references public.map_pool (name) on update cascade on delete cascade;

drop table public.replanteo185_mapas;
drop table public.replanteo185_respaldo;

notify pgrst, 'reload schema';
commit;
