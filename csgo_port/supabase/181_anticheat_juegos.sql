-- Replanteo 181: el anticheat en CSSO y CS:GO (csgo_port y csso_port, 2026-12-03). Va después del 178 (varios juegos).
--
-- El agente 0.7.3 reconoce, además de ClientMod (CMLauncher.exe), CS:GO (csgo.exe junto a su carpeta csgo\) y CS Source
-- Offensive (csso_win64.exe o csso_win32.exe junto a su carpeta csso\), y lo manda en el latido: game.csgo y game.csso.
--
-- 1. ac_devices: game_csgo y game_csso (último latido; null con un agente anterior a 0.7.3).
-- 2. ac_heartbeat: los guarda.
-- 3. ac_bridge_player: el juego que tiene que estar abierto es el del servidor (game_servers.game). En CSSO y CS:GO no cuentan
--    hl2.exe ni el EAC de ClientMod, que son de v34. Un agente anterior a 0.7.3 no manda game_csgo ni game_csso: en esos
--    servidores responde game_not_seen (subir agent_min_version a 0.7.3 cuando esté publicado).
--
-- Las dos funciones se cambian sobre su definición vigente (la del 168 de 32 bits y la del 166), con reemplazos que tienen que
-- encontrarse; la original queda en replanteo181_funciones para la inversa (reversas/181_anticheat_juegos.sql).

begin;

do $$ begin
  if to_regclass('public.games') is null then raise exception 'replanteo 181: falta el 178 (varios juegos)'; end if;
  if to_regprocedure('public.ac_same_ip_family(text,text)') is null then raise exception 'replanteo 181: falta la 160'; end if;
  if to_regclass('public.replanteo181_funciones') is not null then raise exception 'replanteo 181: ya está aplicado'; end if;
end $$;

create or replace function pg_temp.reemplazar(fn regprocedure, cambios text[][]) returns void language plpgsql as $$
declare d text := replace(pg_get_functiondef(fn), E'\r', ''); i int; a text; b text; -- sin \r: en producción hay cuerpos con CRLF
begin
  for i in 1 .. array_length(cambios, 1) loop
    a := replace(cambios[i][1], E'\r', ''); b := replace(cambios[i][2], E'\r', '');
    if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then
      raise exception 'replanteo 181: en % no se encontró una sola vez: %', fn, left(a, 80);
    end if;
    d := replace(d, a, b);
  end loop;
  execute d;
end $$;

create table public.replanteo181_funciones (nombre text primary key, def text not null, acl aclitem[]);
alter table public.replanteo181_funciones enable row level security;
insert into public.replanteo181_funciones(nombre, def, acl)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid), p.proacl from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.proname in ('ac_heartbeat', 'ac_bridge_player');

-- 1. Las columnas
alter table public.ac_devices add column game_csgo boolean, add column game_csso boolean;
comment on column public.ac_devices.game_csgo is 'Último latido: hay un csgo.exe abierto, junto a su carpeta csgo. null: agente anterior a 0.7.3 (replanteo 181)';
comment on column public.ac_devices.game_csso is 'Último latido: hay un csso_win64.exe o csso_win32.exe abierto, junto a su carpeta csso. null: agente anterior a 0.7.3 (replanteo 181)';

-- 2. ac_heartbeat
select pg_temp.reemplazar('public.ac_heartbeat(text,text,text,text,jsonb,bigint,text,jsonb)'::regprocedure, array[
  [$a$  v_ok boolean;
begin$a$,
   $b$  v_go boolean := case when jsonb_typeof(p_game->'csgo') = 'boolean' then (p_game->>'csgo')::boolean end;  -- (181)
  v_so boolean := case when jsonb_typeof(p_game->'csso') = 'boolean' then (p_game->>'csso')::boolean end;  -- (181)
  v_ok boolean;
begin$b$],
  [$a$game_clientmod = v_cm, game_hl2 = v_hl2,$a$,
   $b$game_clientmod = v_cm, game_hl2 = v_hl2, game_csgo = v_go, game_csso = v_so,$b$]
]);

-- 3. ac_bridge_player
select pg_temp.reemplazar('public.ac_bridge_player(text,text,text,boolean,text,integer)'::regprocedure, array[
  [$a$  v_req    boolean := true;
begin$a$,
   $b$  v_req    boolean := true;
  v_game   text;  -- (181) el juego del servidor
begin$b$],
  [$a$  select * into c from ac_config where id = 1;
$a$,
   $b$  select * into c from ac_config where id = 1;
  v_game := coalesce((select gs.game from game_servers gs where gs.id = v_server), 'v34');
$b$],
  [$a$elsif coalesce(d.game_hl2, false) then v_reason := 'hl2_detected';$a$,
   $b$elsif v_game = 'v34' and coalesce(d.game_hl2, false) then v_reason := 'hl2_detected';$b$],
  [$a$or not coalesce(d.game_clientmod, false) then v_reason := 'game_not_seen';$a$,
   $b$or not coalesce(case v_game when 'csgo' then d.game_csgo when 'csso' then d.game_csso else d.game_clientmod end, false)
          then v_reason := 'game_not_seen';$b$],
  [$a$elsif coalesce(d.game_eac, false) then v_reason := 'eac_on';$a$,
   $b$elsif v_game = 'v34' and coalesce(d.game_eac, false) then v_reason := 'eac_on';$b$]
]);

-- Los permisos de antes (create or replace los conserva, pero se comprueba).
do $$
declare r record;
begin
  for r in select f.nombre, f.acl from public.replanteo181_funciones f loop
    if (select p.proacl from pg_proc p where p.oid = to_regprocedure('public.' || r.nombre)) is distinct from r.acl then
      raise exception 'replanteo 181: cambiaron los permisos de %', r.nombre;
    end if;
  end loop;
end $$;

notify pgrst, 'reload schema';
commit;
