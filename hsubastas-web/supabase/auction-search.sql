-- Aplicar después de auction-images.sql. Consulta pública limitada a subastas visibles.
begin;
create index if not exists auctions_public_catalog_idx on public.auctions(status,ends_at,id);
create or replace function public.search_active_auctions(
  p_search text default '',p_category text default null,p_limit integer default 12,p_offset integer default 0
) returns table(id uuid,title text,description text,category text,city text,
  max_budget numeric,ends_at timestamptz,status text,image_url text)
language plpgsql stable security definer set search_path = '' as $$
declare v_search text := lower(trim(coalesce(p_search,'')));
begin
  if length(v_search)>120 or p_limit is null or p_limit not between 1 and 50
    or p_offset is null or p_offset not between 0 and 10000
    or (p_category is not null and p_category not in ('Tecnología','Construcción','Servicios','Insumos'))
  then raise exception 'INVALID_SEARCH' using errcode='P0001'; end if;
  return query select a.id,a.title,a.description,a.category,a.city,a.max_budget,a.ends_at,a.status,a.image_url
    from public.auctions a
    where a.status='active' and a.ends_at>clock_timestamp()
      and (p_category is null or a.category=p_category)
      and (v_search='' or position(v_search in lower(concat_ws(' ',a.title,a.description,a.city)))>0)
    order by a.ends_at asc,a.id asc limit p_limit offset p_offset;
end;
$$;
revoke all on function public.search_active_auctions(text,text,integer,integer) from public,anon,authenticated;
grant execute on function public.search_active_auctions(text,text,integer,integer) to anon,authenticated;
commit;
