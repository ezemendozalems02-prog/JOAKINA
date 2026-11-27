-- ════════════════════════════════════════════════════════════════════
-- JOAKINA SUSHI ART · 04 · STORAGE (fotos de productos, promos, banners y galería)
-- Bucket público de sólo lectura; subir, reemplazar y borrar exige ser administrador.
-- ════════════════════════════════════════════════════════════════════

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'])
on conflict (id) do update
  set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists jk_media_read   on storage.objects;
drop policy if exists jk_media_insert on storage.objects;
drop policy if exists jk_media_update on storage.objects;
drop policy if exists jk_media_delete on storage.objects;

create policy jk_media_read   on storage.objects for select to anon, authenticated using (bucket_id = 'media');
create policy jk_media_insert on storage.objects for insert to authenticated with check (bucket_id = 'media' and (select public.is_admin()));
create policy jk_media_update on storage.objects for update to authenticated using (bucket_id = 'media' and (select public.is_admin())) with check (bucket_id = 'media' and (select public.is_admin()));
create policy jk_media_delete on storage.objects for delete to authenticated using (bucket_id = 'media' and (select public.is_admin()));
