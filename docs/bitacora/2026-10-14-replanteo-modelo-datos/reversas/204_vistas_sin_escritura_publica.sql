-- Inversa de la 204. Ojo: vuelve a dejar que cualquiera, sin sesión, cambie los servidores por game_servers_public.

begin;
set local lock_timeout = '5s';

grant insert, update, delete, truncate, references, trigger
  on public.game_servers_public, public.admin_demo_worker_list to anon, authenticated;

commit;
