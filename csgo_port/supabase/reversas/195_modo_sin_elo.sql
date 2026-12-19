-- Inversa del 195. Ojo: con un modo sin ELO encendido, sus resultados vuelven a mover el ELO.
begin;

do $$
declare d text := replace(pg_get_functiondef('public.elo_apply_match_base(uuid)'::regprocedure), E'\r', ''); n text;
begin
  n := regexp_replace(d, '  -- \(replanteo 195\)[^\n]*\n[^\n]*\n', '');
  if n = d then raise exception 'reversa 195: no está aplicado'; end if;
  execute n;
end $$;

commit;
