-- Fotografías públicas de requerimientos. No modifica tablas ni mensajes existentes.
begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('auction-images','auction-images',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=true,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists "Upload own auction image" on storage.objects;
create policy "Upload own auction image" on storage.objects for insert to authenticated
with check(bucket_id='auction-images' and (storage.foldername(name))[1]=(select auth.uid())::text
  and name ~ '^[0-9a-f-]+/[0-9a-f-]+\.(jpg|png|webp)$');
-- Listado solo del propietario; la descarga pública de imágenes la sirve Storage.
drop policy if exists "List own auction images" on storage.objects;
create policy "List own auction images" on storage.objects for select to authenticated
using(bucket_id='auction-images' and (storage.foldername(name))[1]=(select auth.uid())::text);
-- Sin UPDATE/DELETE para el navegador: no puede sustituir una imagen de una puja ya publicada.
commit;
