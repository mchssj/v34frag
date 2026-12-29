-- Replanteo 200: clips favoritos (bitácora docs/bitacora/2026-12-29-clips-favoritos, Daniel 2026-12-29).
--   1. clip_favorites: los clips propios que marcó cada cuenta. Cada una ve solo los suyos (RLS) y se escribe solo con la
--      función. No tiene que ver con los destacados de la ficha (player_featured_clips, replanteo 76), que son públicos.
--   2. clip_favorite_set(clip, sí o no): marcar exige VIP y que el clip sea de la ficha de la cuenta y tenga video;
--      desmarcar, solo sesión. Como match_favorite_set (replanteo 140).
-- Inversa: docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/200_clips_favoritos.sql.
begin;

create table public.clip_favorites (
  user_id    uuid not null references auth.users(id) on delete cascade,
  clip_id    uuid not null references public.match_clips(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, clip_id)
);
comment on table public.clip_favorites is 'Clips propios favoritos de cada cuenta: marcar es VIP (replanteo 200)';
create index clip_favorites_clip on public.clip_favorites (clip_id);

alter table public.clip_favorites enable row level security;
revoke all on public.clip_favorites from public, anon, authenticated;
grant select on public.clip_favorites to authenticated;
create policy "clips favoritos: ver los propios" on public.clip_favorites for select to authenticated using (user_id = auth.uid());

create function public.clip_favorite_set(p_clip uuid, p_on boolean) returns void
  language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'Para guardar un clip tienes que iniciar sesión' using errcode = '28000'; end if;
  if not p_on then
    delete from clip_favorites where user_id = v_user and clip_id = p_clip;
    return;
  end if;
  if not exists (select 1 from match_clip_list l join players p on p.id = l.player_id
                  where l.id = p_clip and p.user_id = v_user and l.video_status = 'done' and l.review is distinct from 'pending') then
    raise exception 'Ese clip no es tuyo o no tiene video' using errcode = 'P0002';
  end if;
  if not is_vip(v_user) then raise exception 'Guardar clips favoritos es para los VIP' using errcode = 'V8901'; end if;
  insert into clip_favorites (user_id, clip_id) values (v_user, p_clip) on conflict do nothing;
end $$;
comment on function public.clip_favorite_set(uuid, boolean) is 'Marcar (VIP) o desmarcar un clip propio como favorito (replanteo 200)';
revoke all on function public.clip_favorite_set(uuid, boolean) from public, anon, authenticated;
grant execute on function public.clip_favorite_set(uuid, boolean) to authenticated;

notify pgrst, 'reload schema';

commit;
