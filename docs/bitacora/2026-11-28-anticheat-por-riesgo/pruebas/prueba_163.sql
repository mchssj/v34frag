-- Prueba de la 163 (anticheat por riesgo) contra una base con datos reales, SIEMPRE con rollback.
-- Se corre con pruebas/probar_163.sh, que arma: begin; la 163 sin su begin/commit; este archivo; rollback.
-- Usa dos cuentas reales sin agente (una con pocas partidas y una veterana) y un servidor de prueba que solo existe en la
-- transacción (token 'prueba-163', toma salas).
\set ON_ERROR_STOP 1
\pset footer off

create temp table _t (n serial, caso text, ok boolean, detalle text);
create temp table _u as
  select (select p.user_id from players p join player_overview po on po.id = p.id
           where p.user_id is not null and p.steam_id is not null and po.maps between 1 and 3
             and not exists (select 1 from ac_devices d where d.user_id = p.user_id)
             and not exists (select 1 from bans b where b.player_id = p.id and b.lifted_at is null)
             and exists (select 1 from auth.users u where u.id = p.user_id and u.email_confirmed_at is not null)
             and not exists (select 1 from mm_penalties x where x.user_id = p.user_id and x.until > now())
             and not exists (select 1 from mm_bans x where x.user_id = p.user_id and x.until > now())
           order by p.id limit 1) as nuevo,
         (select p.user_id from players p join player_overview po on po.id = p.id
           where p.user_id is not null and p.steam_id is not null and po.maps >= 50
             and not exists (select 1 from ac_devices d where d.user_id = p.user_id)
             and not exists (select 1 from bans b where b.player_id = p.id and b.lifted_at is null)
             and exists (select 1 from auth.users u where u.id = p.user_id and u.email_confirmed_at is not null)
             and not exists (select 1 from mm_penalties x where x.user_id = p.user_id and x.until > now())
             and not exists (select 1 from mm_bans x where x.user_id = p.user_id and x.until > now())
             and not ac_user_shares_banned_ip(p.user_id, 30) and not ac_user_ip_exception(p.user_id)
           order by p.id limit 1) as veterano,
         (select id from profiles where role = 'admin' order by id limit 1) as admin;
create temp table _s as
  select u.*, (select steam_id from players where user_id = u.nuevo) as s_nuevo, (select steam_id from players where user_id = u.veterano) as s_vet from _u u;
select nuevo is not null and veterano is not null and admin is not null as hay_cuentas from _u;

insert into game_servers (name, token_hash, mm_enabled, listed)
  values ('Prueba 163', encode(sha256(convert_to('prueba-163', 'UTF8')), 'hex'), true, false);

create temp table _b (caso text, r jsonb);
create function pg_temp.bridge(p_steam text) returns jsonb language sql as $$
  select ac_bridge_player('prueba-163', p_steam, '10.0.0.1', false, null, null) $$;

-- 1. Por defecto: "Todos" (como hoy)
insert into _t (caso, ok, detalle)
  select 'Por defecto: scope all, obligatorio prendido', c.require_scope = 'all' and m.require_anticheat, c.require_scope || ' / ' || m.require_anticheat
    from ac_config c, mm_config m where c.id = 1;
insert into _t (caso, ok, detalle)
  select 'Todos: el veterano sin agente es expulsado', b->>'action' = 'kick' and b->>'reason' = 'no_agent' and (b->>'linked')::boolean = false, b::text
    from (select pg_temp.bridge(s_vet) b from _s) x;
insert into _t (caso, ok, detalle)
  select 'Todos: la cola le pide vincularlo al veterano', r = 'Para jugar tienes que vincular el anticheat', r
    from (select mm_block_reason(veterano) r from _s) x;
insert into _t (caso, ok, detalle)
  select 'Todos: resumen = activas sin exentas', (s->>'required')::int = (s->>'active')::int, s::text
    from (select ac_required_summary('all', 10, true, 30, 30) s) x;

-- 2. Solo en riesgo
update ac_config set require_scope = 'risk', risk_min_matches = 10, risk_ip_enabled = true, risk_ip_days = 30 where id = 1;
insert into _t (caso, ok, detalle)
  select 'Riesgo: el veterano juega sin el agente (allow, linked)', b->>'action' = 'allow' and (b->>'linked')::boolean and not (b->>'required')::boolean, b::text
    from (select pg_temp.bridge(s_vet) b from _s) x;
insert into _t (caso, ok, detalle)
  select 'Riesgo: la cola deja entrar al veterano', mm_block_reason(veterano) is null, coalesce(mm_block_reason(veterano), 'null') from _s;
insert into _t (caso, ok, detalle)
  select 'Riesgo: la cuenta nueva es expulsada', b->>'action' = 'kick' and (b->>'required')::boolean, b::text
    from (select pg_temp.bridge(s_nuevo) b from _s) x;
insert into _t (caso, ok, detalle)
  select 'Riesgo: la cola le dice cuántas partidas le faltan', r like 'Te faltan % partidas para jugar sin el anticheat%', r
    from (select mm_block_reason(nuevo) r from _s) x;
insert into _t (caso, ok, detalle)
  select 'Riesgo: motivo few_matches y matches_left', e->'reasons' = '["few_matches"]' and (e->>'matches_left')::int between 7 and 9, e::text
    from (select ac_required_core(nuevo) e from _s) x;
insert into _t (caso, ok, detalle)
  select 'Riesgo: partidas en 0 apagan el motivo', not (ac_required_eval(nuevo, 'risk', 0, false, 30)->>'required')::boolean, ac_required_eval(nuevo, 'risk', 0, false, 30)::text from _s;
insert into _t (caso, ok, detalle)
  select 'Riesgo: el resumen cuenta pocas partidas', (s->>'few_matches')::int > 0 and (s->>'required')::int < (s->>'active')::int, s::text
    from (select ac_required_summary('risk', 10, true, 30, 30) s) x;

-- 3. Listas
insert into ac_required_overrides (user_id, kind) select nuevo, 'exempt' from _s;
insert into _t (caso, ok, detalle)
  select 'Nunca se le pide: la cuenta nueva juega', b->>'action' = 'allow', b::text from (select pg_temp.bridge(s_nuevo) b from _s) x;
update ac_config set require_scope = 'all' where id = 1;
insert into _t (caso, ok, detalle)
  select 'Nunca se le pide vale también con Todos', b->>'action' = 'allow' and mm_block_reason(nuevo) is null, b::text from (select pg_temp.bridge(s_nuevo) b, nuevo from _s) x;
update ac_config set require_scope = 'risk' where id = 1;
update ac_required_overrides set expires_at = now() - interval '1 minute' where user_id = (select nuevo from _s);
insert into _t (caso, ok, detalle)
  select 'Una lista vencida no cuenta', b->>'action' = 'kick', b::text from (select pg_temp.bridge(s_nuevo) b from _s) x;
insert into ac_required_overrides (user_id, kind) select veterano, 'require' from _s;
insert into _t (caso, ok, detalle)
  select 'Siempre se le pide: el veterano es expulsado', b->>'action' = 'kick' and b->>'reason' = 'no_agent', b::text from (select pg_temp.bridge(s_vet) b from _s) x;
insert into _t (caso, ok, detalle)
  select 'Siempre se le pide: la cola no dice el motivo', mm_block_reason(veterano) = 'Para jugar tienes que vincular el anticheat', mm_block_reason(veterano) from _s;

-- 4. Nadie: "Anticheat obligatorio" apagado
update mm_config set require_anticheat = false;
insert into _t (caso, ok, detalle)
  select 'Nadie: el servidor no protege', b->>'action' = 'allow' and (b->>'protected')::boolean = false, b::text from (select pg_temp.bridge(s_vet) b from _s) x;
insert into _t (caso, ok, detalle)
  select 'Nadie: la cola deja entrar', mm_block_reason(veterano) is null, coalesce(mm_block_reason(veterano), 'null') from _s;
update mm_config set require_anticheat = true;

-- 5. La cola del jugador (mm_my_live) con su sesión
select set_config('request.jwt.claims', json_build_object('sub', nuevo, 'role', 'authenticated')::text, true) from _s;
delete from ac_required_overrides where user_id = (select nuevo from _s);
insert into _t (caso, ok, detalle)
  select 'mm_my_live: required y matches_left de la cuenta nueva', (a->>'required')::boolean and (a->>'matches_left')::int > 0 and a->>'status' = 'no_agent', a::text
    from (select mm_my_live()->'anticheat' a) x;
select set_config('request.jwt.claims', json_build_object('sub', veterano, 'role', 'authenticated')::text, true) from _s;
delete from ac_required_overrides where user_id = (select veterano from _s);
insert into _t (caso, ok, detalle)
  select 'mm_my_live: el veterano no lo necesita', not (a->>'required')::boolean and a->'matches_left' = 'null'::jsonb, a::text
    from (select mm_my_live()->'anticheat' a) x;

-- 6. Panel, como admin
select set_config('request.jwt.claims', json_build_object('sub', admin, 'role', 'authenticated')::text, true) from _s;
insert into _t (caso, ok, detalle)
  select 'Panel: estado guardado (risk)', g->>'who' = 'risk' and (g->'summary'->>'active')::int > 0, g::text from (select ac_admin_required_get() g) x;
insert into _t (caso, ok, detalle)
  select 'Panel: vista previa con Nadie', (p->>'required')::int = 0, p::text from (select ac_admin_required_preview('none', 10, true, 30) p) x;
insert into _t (caso, ok, detalle)
  select 'Panel: lista de cuentas (paginada)', (l->>'total')::int > 0 and jsonb_array_length(l->'items') <= 5, (l->>'total') || ' cuentas'
    from (select ac_admin_required_accounts(null, 'few_matches', null, null, 30, 'matches', 'asc', 5, 0) l) x;
select ac_admin_required_set(veterano, 'exempt', 'Prueba', null)->>'list' as lista from _s;
insert into _t (caso, ok, detalle)
  select 'Panel: agregar a Nunca se le pide y verlo en la lista', (l->>'total')::int = 1 and l->'items'->0->>'list' = 'exempt', l::text
    from (select ac_admin_required_accounts(null, null, 'exempt', null, null, 'nick', 'asc', 20, 0) l) x;
insert into _t (caso, ok, detalle)
  select 'Panel: moverla a Siempre se le pide', (ac_admin_required_set(veterano, 'require', null, now() + interval '7 days')->>'list') = 'require'
         and (select count(*) from ac_required_overrides) = 1, 'ok' from _s;
insert into _t (caso, ok, detalle)
  select 'Panel: la ficha dice por qué', (f->>'required')::boolean and f->'reasons' ? 'manual', f::text
    from (select ac_admin_required_player((select id from players where user_id = veterano)) f from _s) x;
insert into _t (caso, ok, detalle)
  select 'Panel: sacarla de la lista', ac_admin_required_remove(veterano) and not ac_admin_required_remove(veterano), 'ok' from _s;
insert into _t (caso, ok, detalle)
  select 'Panel: buscar por nick', jsonb_array_length(ac_admin_required_search((select left(nick, 4) from players where user_id = veterano))) >= 1, 'ok' from _s;
select ac_admin_set_required('none', 10, true, 30)->>'who' as who;
insert into _t (caso, ok, detalle)
  select 'Panel: guardar Nadie apaga el obligatorio', not m.require_anticheat and c.require_scope = 'risk', m.require_anticheat || ' / ' || c.require_scope
    from mm_config m, ac_config c;
select ac_admin_set_required('all', 15, false, 60)->>'who' as who;
insert into _t (caso, ok, detalle)
  select 'Panel: guardar Todos lo prende', m.require_anticheat and c.require_scope = 'all' and c.risk_min_matches = 15 and not c.risk_ip_enabled,
         m.require_anticheat || ' / ' || c.require_scope || ' / ' || c.risk_min_matches
    from mm_config m, ac_config c;
insert into _t (caso, ok, detalle)
  select 'Panel: queda registrado', (select count(*) from ac_admin_actions where action in ('required_scope', 'required_list', 'required_list_remove') and created_at >= now()) >= 5, 'ok';
select set_config('request.jwt.claims', json_build_object('sub', veterano, 'role', 'authenticated')::text, true) from _s;
do $$ begin
  perform ac_admin_required_get();
  insert into _t (caso, ok, detalle) values ('Un jugador no ve el panel', false, 'pasó');
exception when insufficient_privilege then
  insert into _t (caso, ok, detalle) values ('Un jugador no ve el panel', true, '42501');
end $$;

select n, case when ok then 'ok' else 'FALLA' end as resultado, caso, left(detalle, 160) as detalle from _t order by n;
select count(*) filter (where ok) || ' de ' || count(*) as total from _t;
