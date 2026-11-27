-- Aplicar después de admin-dashboard.sql y professional-marketplace.sql.
begin;
create table if not exists public.auction_moderation_events (
  id uuid primary key default gen_random_uuid(),
  auction_id uuid not null references public.auctions(id),
  admin_id uuid not null references auth.users(id),
  action text not null check(action='remove'),
  reason text not null check(length(trim(reason)) between 20 and 1000),
  created_at timestamptz not null default now()
);
alter table public.auction_moderation_events enable row level security;
revoke all on public.auction_moderation_events from public,anon,authenticated;

create or replace function public.admin_list_auctions(p_limit integer default 50)
returns table(id uuid,title text,city text,max_budget numeric,ends_at timestamptz,
  status text,buyer_name text,bid_count bigint)
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_platform_admin() then raise exception 'ADMIN_REQUIRED' using errcode='P0001'; end if;
  if p_limit is null or p_limit not between 1 and 100 then raise exception 'INVALID_LIMIT' using errcode='P0001'; end if;
  return query select a.id,a.title,a.city,a.max_budget,a.ends_at,a.status,
    coalesce(u.name,'Usuario'),(select count(*) from public.bids b where b.auction_id=a.id)
    from public.auctions a left join public.users u on u.id=a.buyer_id
    order by a.ends_at desc,a.id desc limit p_limit;
end;
$$;

create or replace function public.admin_remove_auction(p_auction_id uuid,p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_auction public.auctions%rowtype;
begin
  if not public.is_platform_admin() then raise exception 'ADMIN_REQUIRED' using errcode='P0001'; end if;
  if p_reason is null or length(trim(p_reason)) not between 20 and 1000 then raise exception 'INVALID_REASON' using errcode='P0001'; end if;
  select * into v_auction from public.auctions where id=p_auction_id for update;
  if not found or v_auction.status is distinct from 'active' or v_auction.awarded_bid_id is not null then
    raise exception 'AUCTION_UNAVAILABLE' using errcode='P0001';
  end if;
  update public.auctions set status='cancelled',cancellation_reason=trim(p_reason),
    cancelled_at=clock_timestamp() where id=p_auction_id;
  insert into public.auction_moderation_events(auction_id,admin_id,action,reason)
    values(p_auction_id,auth.uid(),'remove',trim(p_reason));
end;
$$;
revoke all on function public.admin_list_auctions(integer),public.admin_remove_auction(uuid,text) from public,anon,authenticated;
grant execute on function public.admin_list_auctions(integer),public.admin_remove_auction(uuid,text) to authenticated;
commit;
