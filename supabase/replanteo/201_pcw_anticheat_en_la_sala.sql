-- Replanteo 201: quién tiene el anticheat abierto en la sala de una PCW
-- (bitácora docs/bitacora/2026-12-29-sala-pcw-datos-reales, Daniel 2026-12-29).
-- match_booking suma `anticheat`: las fichas de los dos bandos con el agente activo en los últimos 90 segundos, la misma regla
-- que mm_player_card. Solo en una PCW y para sus planteles o el staff; para los demás, null. Sin cambio de firma.
-- Cambia solo esa línea del texto de la función. Va después del 199.
-- Inversa: docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/201_pcw_anticheat_en_la_sala.sql.
begin;

do $do$
declare
  d text := pg_get_functiondef('public.match_booking(uuid)'::regprocedure);
  viejo text := $t$    'my_side', v_side,$t$;
  nuevo text := $t$    'my_side', v_side,
    'anticheat', case when m.kind = 'pcw' and (v_side > 0 or v_manage) then   -- (replanteo 201)
      (select coalesce(jsonb_agg(distinct p.id), '[]') from (select match_roster(m.id, m.team1) r union select match_roster(m.id, m.team2)) x
         join players p on p.id = x.r
        where exists (select 1 from ac_devices a where a.user_id = p.user_id and a.revoked_at is null and a.last_seen_at > now() - interval '90 seconds')) end,$t$;
begin
  if (length(d) - length(replace(d, viejo, ''))) / length(viejo) <> 1 or d like '%(replanteo 201)%' then
    raise exception 'replanteo 201: match_booking no es la esperada (¿ya se aplicó?)';
  end if;
  execute replace(d, viejo, nuevo);
end $do$;

commit;
