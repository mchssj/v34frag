-- 172: el capitán del veto elige el lado tras el cuchillo (bitácora docs/bitacora/2026-12-03-capitan-del-veto-elige-lado/).
--
-- csstv_mm_poll suma cap1= y cap2=: todos los SteamID de la ficha del capitán de cada equipo de la sala
-- (mm_lobby_players.is_captain, el que vetó en la web), sin el reemplazado. El reporter 2.13.3 lo usa como capitán
-- (elige el lado tras el cuchillo y pide !rr); uno anterior ignora los campos. Sin cambio de firma.
-- Inversa: docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/172_mm_capitan_en_el_servidor.sql.
begin;

create or replace function pg_temp.reemplazar(fn regprocedure, cambios text[][]) returns void language plpgsql as $$
declare d text := pg_get_functiondef(fn); i int; a text; b text;
begin
  if position('replanteo 172' in d) > 0 then
    raise exception 'replanteo 172: % ya está aplicado', fn;
  end if;
  for i in 1 .. array_length(cambios, 1) loop
    -- Sin \r: con el archivo en CRLF (autocrlf), los textos de varias líneas no coincidirían con la función.
    a := replace(cambios[i][1], E'\r', ''); b := replace(cambios[i][2], E'\r', '');
    if position(a in d) = 0 then
      raise exception 'replanteo 172: en % no se encontró: %', fn, left(a, 80);
    end if;
    if position(a in substr(d, position(a in d) + 1)) > 0 then
      raise exception 'replanteo 172: el fragmento aparece más de una vez en %: %', fn, left(a, 80);
    end if;
    d := replace(d, a, b);
  end loop;
  execute d;
end $$;

select pg_temp.reemplazar('public.csstv_mm_poll(text,text,text)', array[
  ['    case when l.forfeit_team is not null then ''forfeit='' || l.forfeit_team end);',
   '    -- (replanteo 172) El capitán de cada equipo (el del veto), con todos sus SteamID: elige el lado tras el cuchillo.' || E'\n' ||
   '    ''cap1='' || coalesce((select string_agg(csstv_steam2(x.steam_id), '','') from mm_lobby_players lp join player_steam_all x on x.player_id = lp.player_id' || E'\n' ||
   '       where lp.lobby_id = l.id and lp.team = 1 and lp.is_captain and not mm_replace_out(l.id, lp.user_id)), ''''),' || E'\n' ||
   '    ''cap2='' || coalesce((select string_agg(csstv_steam2(x.steam_id), '','') from mm_lobby_players lp join player_steam_all x on x.player_id = lp.player_id' || E'\n' ||
   '       where lp.lobby_id = l.id and lp.team = 2 and lp.is_captain and not mm_replace_out(l.id, lp.user_id)), ''''),' || E'\n' ||
   '    case when l.forfeit_team is not null then ''forfeit='' || l.forfeit_team end);']
]);

commit;
