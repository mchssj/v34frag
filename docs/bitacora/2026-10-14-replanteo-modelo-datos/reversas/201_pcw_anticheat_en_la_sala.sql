-- Inversa del replanteo 201: match_booking vuelve a no devolver `anticheat`.
begin;
do $do$
declare
  d text := pg_get_functiondef('public.match_booking(uuid)'::regprocedure);
  n text := regexp_replace(d, E'\n    ''anticheat'', case when m\\.kind = ''pcw''.*?interval ''90 seconds''\\)\\) end,', '');
begin
  if n = d then raise exception 'inversa 201: no está aplicado'; end if;
  execute n;
end $do$;
commit;
