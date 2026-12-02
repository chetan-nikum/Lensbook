-- ============================================================================
-- Lensbook Storage: buckets + policies.
--   portfolio/<photographer_id>/<uuid>.<ext>   photographers' portfolio photos
--   avatars/<user_id>/<uuid>.<ext>             profile pictures
-- Size and type limits are enforced by the bucket itself (and again in the app).
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('portfolio', 'portfolio', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),  -- 5 MB
  ('avatars',   'avatars',   true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])   -- 2 MB
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------- portfolio ----
-- Read: anyone can read objects that back an approved, public portfolio image;
-- owners and admins can read everything in their scope. (Public buckets also
-- serve files by direct URL; file names are random UUIDs.)
drop policy if exists "portfolio read" on storage.objects;
create policy "portfolio read" on storage.objects for select to anon, authenticated
  using (
    bucket_id = 'portfolio' and (
      (storage.foldername(name))[1] = public.my_photographer_id()::text
      or public.is_admin()
      or exists (select 1 from public.portfolio_images pi
                 where pi.storage_path = storage.objects.name and pi.is_public
                   and public.photographer_is_visible(pi.photographer_id))
    )
  );

drop policy if exists "portfolio upload own" on storage.objects;
create policy "portfolio upload own" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'portfolio'
    and (storage.foldername(name))[1] = public.my_photographer_id()::text
    and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp')
  );

drop policy if exists "portfolio update own" on storage.objects;
create policy "portfolio update own" on storage.objects for update to authenticated
  using (bucket_id = 'portfolio' and (storage.foldername(name))[1] = public.my_photographer_id()::text)
  with check (bucket_id = 'portfolio' and (storage.foldername(name))[1] = public.my_photographer_id()::text);

drop policy if exists "portfolio delete own" on storage.objects;
create policy "portfolio delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'portfolio' and ((storage.foldername(name))[1] = public.my_photographer_id()::text or public.is_admin()));

-- ------------------------------------------------------------ avatars ----
drop policy if exists "avatars read" on storage.objects;
create policy "avatars read" on storage.objects for select to anon, authenticated
  using (bucket_id = 'avatars');

drop policy if exists "avatars upload own" on storage.objects;
create policy "avatars upload own" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
    and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp')
  );

drop policy if exists "avatars update own" on storage.objects;
create policy "avatars update own" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars delete own" on storage.objects;
create policy "avatars delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
