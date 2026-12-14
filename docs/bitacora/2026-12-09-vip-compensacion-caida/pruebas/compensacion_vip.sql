-- Compensación de VIP por la caída de MVZG (2026-12-05 al 2026-12-09). Plan: ../PLAN.md
--   - VIP con fecha de fin vigente en algún momento de la caída y todavía vigente: 4 días más, desde el fin de su último período.
--   - VIP vencido durante la caída: 3 días desde ahora.
--   - Lifetime: nada. Quien ya tiene la compensación: nada (se puede correr dos veces).
-- Termina en ROLLBACK. Para aplicarlo, cambiar la última línea por COMMIT (o pasarlo por sed 's/^rollback;$/commit;/').
begin;
set local lock_timeout = '3s';
set local timezone = 'America/Bogota';

create temp table compensacion on commit drop as
with caida as (select timestamptz '2026-12-05 12:00-05' as desde, timestamptz '2026-12-09 08:00-05' as hasta),
afectados as (
  select distinct v.user_id
    from vip_memberships v, caida c
   where v.revoked_at is null and v.starts_at < c.hasta and (v.ends_at is null or v.ends_at > c.desde)
),
ultimo as (
  select a.user_id,
         bool_or(v.ends_at is null) as lifetime,
         max(v.ends_at) as fin_actual
    from afectados a join vip_memberships v on v.user_id = a.user_id and v.revoked_at is null
   group by a.user_id
)
select u.user_id, u.fin_actual,
       greatest(u.fin_actual, now()) as nuevo_desde,
       case when u.fin_actual > now() then u.fin_actual + interval '4 days' else now() + interval '3 days' end as nuevo_hasta
  from ultimo u
 where not u.lifetime
   and not exists (select 1 from vip_memberships x
                    where x.user_id = u.user_id and x.revoked_at is null
                      and x.note = 'Compensación por la caída de MVZG (2026-12-05 al 2026-12-09)');

select p.tag as cuenta, c.fin_actual::timestamp(0) as fin_actual, c.nuevo_desde::timestamp(0) as desde, c.nuevo_hasta::timestamp(0) as fin_nuevo,
       (c.nuevo_hasta - c.nuevo_desde) as suma
  from compensacion c join profiles p on p.id = c.user_id
 order by c.fin_actual;

insert into vip_memberships (user_id, starts_at, ends_at, source, note)
select user_id, nuevo_desde, nuevo_hasta, 'manual', 'Compensación por la caída de MVZG (2026-12-05 al 2026-12-09)'
  from compensacion;

-- Comprobación: el fin del VIP de cada cuenta compensada, como lo ve la web.
select p.tag as cuenta, max(v.ends_at)::timestamp(0) as vip_hasta, is_vip(c.user_id) as vip_hoy
  from compensacion c join profiles p on p.id = c.user_id
  join vip_memberships v on v.user_id = c.user_id and v.revoked_at is null
 group by p.tag, c.user_id
 order by 2;

rollback;
