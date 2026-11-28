-- Inversa del replanteo 162.
begin;
drop function if exists public.conn_block_lift(uuid);
drop function if exists public.admin_conn_blocks();
drop function if exists public.csstv_conn_block_lift(text, text, uuid);
drop function if exists public.csstv_conn_block_list(text, text);
drop function if exists public.csstv_conn_block_poll(text);
drop function if exists public.csstv_conn_block_add(text, text, text, text, int);
drop function if exists public.conn_block_staff(text);
drop table if exists public.conn_blocks;
delete from public.support_actions where action = 'conn_block_lift';
-- Saca conn_block_lift de la lista de acciones del soporte, sin tocar las demás.
do $$
declare v text;
begin
  select pg_get_constraintdef(oid) into v from pg_constraint
   where conrelid = 'public.support_actions'::regclass and conname = 'support_actions_action_check';
  execute 'alter table public.support_actions drop constraint support_actions_action_check';
  execute 'alter table public.support_actions add constraint support_actions_action_check '
          || replace(v, '''conn_block_lift''::text, ', '');
end $$;
notify pgrst, 'reload schema';
commit;
