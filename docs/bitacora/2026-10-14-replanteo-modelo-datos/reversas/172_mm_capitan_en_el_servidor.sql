-- Inversa del replanteo 172 (el capitán del veto elige el lado, docs/bitacora/2026-12-03-capitan-del-veto-elige-lado).
-- Saca cap1= y cap2= de csstv_mm_poll. El reporter 2.13.3 sigue andando: sin esos campos elige el capitán al azar, como antes.
begin;

do $$
declare
  fn regprocedure := 'public.csstv_mm_poll(text,text,text)';
  d text := pg_get_functiondef(fn);
  ini int := position('    -- (replanteo 172)' in d);
  fin int := position('    case when l.forfeit_team is not null' in d);
begin
  if ini = 0 or fin < ini then
    raise exception 'inversa 172: csstv_mm_poll no tiene el replanteo 172';
  end if;
  execute left(d, ini - 1) || substr(d, fin);
end $$;

commit;
