-- Después de marketplace.sql/awards.sql. Conserva publicaciones y permisos existentes.
begin;
alter table public.auctions add column if not exists image_url text;
-- La función original de siete argumentos mantiene las validaciones y compatibilidad.
-- La variante de ocho argumentos guarda la imagen en la misma transacción.
create or replace function public.publish_auction(
  p_title text,p_description text,p_category text,p_city text,
  p_max_budget numeric,p_ends_at timestamptz,p_whatsapp_phone text,p_image_url text
) returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid; v_image text := nullif(trim(p_image_url),'');
begin
  if v_image is not null and (length(v_image)>2048 or v_image !~
    '^https://[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?(:[0-9]{1,5})?([/?#][^[:space:]\\]*)?$') then
    raise exception 'INVALID_IMAGE_URL' using errcode='P0001';
  end if;
  v_id := public.publish_auction(p_title,p_description,p_category,p_city,p_max_budget,p_ends_at,p_whatsapp_phone);
  update public.auctions set image_url=v_image where id=v_id;
  return v_id;
end; $$;
revoke all on function public.publish_auction(text,text,text,text,numeric,timestamptz,text,text) from public,anon,authenticated;
grant execute on function public.publish_auction(text,text,text,text,numeric,timestamptz,text,text) to authenticated;
notify pgrst,'reload schema';
commit;
