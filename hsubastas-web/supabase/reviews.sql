-- Aplicar después de fulfillment.sql y commercial-close.sql.
begin;
create table if not exists public.auction_reviews (
  auction_id uuid primary key references public.auctions(id) on delete cascade,
  buyer_id uuid not null references auth.users(id),
  provider_id uuid not null references auth.users(id),
  score integer not null check(score between 1 and 5),
  comment text check(comment is null or length(comment) between 10 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists auction_reviews_provider_idx on public.auction_reviews(provider_id,created_at desc);
alter table public.auction_reviews enable row level security;
revoke all on public.auction_reviews from public,anon,authenticated;

create or replace function public.submit_auction_review(p_auction_id uuid,p_score integer,p_comment text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v_a public.auctions%rowtype; v_provider uuid; v_comment text:=nullif(trim(p_comment),'');
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode='P0001'; end if;
  if p_score is null or p_score not between 1 and 5
    or (v_comment is not null and length(v_comment) not between 10 and 1000) then
    raise exception 'INVALID_REVIEW' using errcode='P0001';
  end if;
  select * into v_a from public.auctions where id=p_auction_id for update;
  if not found or v_a.status is distinct from 'closed' or v_a.awarded_bid_id is null
    or v_a.buyer_id is distinct from auth.uid() then
    raise exception 'REVIEW_ACCESS_DENIED' using errcode='P0001';
  end if;
  if not exists(select 1 from public.auction_fulfillment
    where auction_id=p_auction_id and status='completed') then
    raise exception 'FULFILLMENT_REQUIRED' using errcode='P0001';
  end if;
  select provider_id into v_provider from public.bids
    where id=v_a.awarded_bid_id and auction_id=p_auction_id;
  if v_provider is null or v_provider=auth.uid() then
    raise exception 'INVALID_WINNER' using errcode='P0001';
  end if;
  insert into public.auction_reviews(auction_id,buyer_id,provider_id,score,comment)
    values(p_auction_id,auth.uid(),v_provider,p_score,v_comment);
exception when unique_violation then
  raise exception 'REVIEW_ALREADY_EXISTS' using errcode='P0001';
end;
$$;

create or replace function public.get_auction_review(p_auction_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_review public.auction_reviews%rowtype; v_provider uuid; v_count bigint; v_average numeric;
begin
  if not public.fulfillment_access(p_auction_id) then
    raise exception 'REVIEW_ACCESS_DENIED' using errcode='P0001';
  end if;
  select b.provider_id into v_provider from public.auctions a join public.bids b
    on b.id=a.awarded_bid_id and b.auction_id=a.id where a.id=p_auction_id;
  select * into v_review from public.auction_reviews where auction_id=p_auction_id;
  select count(*),round(avg(score)::numeric,1) into v_count,v_average
    from public.auction_reviews where provider_id=v_provider;
  return jsonb_build_object('review',case when v_review.auction_id is null then null else
    jsonb_build_object('score',v_review.score,'comment',v_review.comment,'created_at',v_review.created_at) end,
    'provider_count',v_count,'provider_average',v_average);
end;
$$;
revoke all on function public.submit_auction_review(uuid,integer,text),public.get_auction_review(uuid) from public,anon,authenticated;
grant execute on function public.submit_auction_review(uuid,integer,text),public.get_auction_review(uuid) to authenticated;
commit;
