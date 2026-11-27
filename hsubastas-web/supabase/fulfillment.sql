-- Aplicar después de commercial-close.sql y chat.sql. No cambia pagos ni adjudicaciones.
begin;
create table if not exists public.auction_fulfillment (
  auction_id uuid primary key references public.auctions(id) on delete cascade,
  status text not null default 'awaiting_provider'
    check (status in ('awaiting_provider','accepted','shipped','received','completed')),
  updated_at timestamptz not null default now()
);
create table if not exists public.fulfillment_events (
  id uuid primary key default gen_random_uuid(),
  auction_id uuid not null references public.auctions(id) on delete cascade,
  actor_id uuid not null references auth.users(id),
  event_type text not null check(event_type in ('accepted','shipped','received','completed','dispute_opened','dispute_resolved')),
  note text,
  created_at timestamptz not null default now()
);
create index if not exists fulfillment_events_auction_date on public.fulfillment_events(auction_id,created_at,id);
create table if not exists public.auction_disputes (
  auction_id uuid primary key references public.auctions(id) on delete cascade,
  opened_by uuid not null references auth.users(id),
  reason text not null check(length(trim(reason)) between 20 and 2000),
  status text not null default 'open' check(status in ('open','resolved')),
  resolution text,
  resolved_by uuid references auth.users(id),
  opened_at timestamptz not null default now(),
  resolved_at timestamptz
);
alter table public.auction_fulfillment enable row level security;
alter table public.fulfillment_events enable row level security;
alter table public.auction_disputes enable row level security;
revoke all on public.auction_fulfillment,public.fulfillment_events,public.auction_disputes from public,anon,authenticated;

create or replace function public.fulfillment_access(p_auction_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and exists(
    select 1 from public.auctions a join public.bids b
      on b.id=a.awarded_bid_id and b.auction_id=a.id
    where a.id=p_auction_id and a.status='closed'
      and (a.buyer_id=auth.uid() or b.provider_id=auth.uid())
  );
$$;

create or replace function public.get_fulfillment(p_auction_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_status text; v_dispute jsonb;
begin
  if not public.fulfillment_access(p_auction_id) then raise exception 'CLOSE_ACCESS_DENIED' using errcode='P0001'; end if;
  select status into v_status from public.auction_fulfillment where auction_id=p_auction_id;
  select jsonb_build_object('status',status,'reason',reason,'resolution',resolution,'opened_at',opened_at,'resolved_at',resolved_at)
    into v_dispute from public.auction_disputes where auction_id=p_auction_id;
  return jsonb_build_object('status',coalesce(v_status,'awaiting_provider'),'dispute',v_dispute,
    'events',coalesce((select jsonb_agg(jsonb_build_object('type',event_type,'note',note,'created_at',created_at)
      order by created_at,id) from public.fulfillment_events where auction_id=p_auction_id),'[]'::jsonb));
end;
$$;

create or replace function public.advance_fulfillment(p_auction_id uuid,p_action text,p_note text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare v_a public.auctions%rowtype; v_provider uuid; v_status text; v_next text;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode='P0001'; end if;
  select * into v_a from public.auctions where id=p_auction_id for update;
  if not found or v_a.status is distinct from 'closed' or v_a.awarded_bid_id is null then raise exception 'AWARD_REQUIRED' using errcode='P0001'; end if;
  select provider_id into v_provider from public.bids where id=v_a.awarded_bid_id and auction_id=p_auction_id;
  if v_provider is null or (auth.uid() <> v_a.buyer_id and auth.uid() <> v_provider) then raise exception 'CLOSE_ACCESS_DENIED' using errcode='P0001'; end if;
  if exists(select 1 from public.auction_disputes where auction_id=p_auction_id and status='open') then raise exception 'DISPUTE_OPEN' using errcode='P0001'; end if;
  insert into public.auction_fulfillment(auction_id) values(p_auction_id) on conflict do nothing;
  select status into v_status from public.auction_fulfillment where auction_id=p_auction_id for update;
  if p_note is not null and length(trim(p_note))>1000 then raise exception 'INVALID_NOTE' using errcode='P0001'; end if;
  v_next := case
    when v_status='awaiting_provider' and p_action='accepted' and auth.uid()=v_provider then 'accepted'
    when v_status='accepted' and p_action='shipped' and auth.uid()=v_provider then 'shipped'
    when v_status='shipped' and p_action='received' and auth.uid()=v_a.buyer_id then 'received'
    when v_status='received' and p_action='completed' and auth.uid()=v_a.buyer_id then 'completed'
    else null end;
  if v_next is null then raise exception 'INVALID_TRANSITION' using errcode='P0001'; end if;
  update public.auction_fulfillment set status=v_next,updated_at=clock_timestamp() where auction_id=p_auction_id;
  insert into public.fulfillment_events(auction_id,actor_id,event_type,note)
    values(p_auction_id,auth.uid(),v_next,nullif(trim(p_note),''));
  return v_next;
end;
$$;

create or replace function public.open_auction_dispute(p_auction_id uuid,p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_a public.auctions%rowtype;
begin
  select * into v_a from public.auctions where id=p_auction_id for update;
  if not public.fulfillment_access(p_auction_id) then raise exception 'CLOSE_ACCESS_DENIED' using errcode='P0001'; end if;
  if p_reason is null or length(trim(p_reason)) not between 20 and 2000 then raise exception 'INVALID_REASON' using errcode='P0001'; end if;
  if exists(select 1 from public.auction_fulfillment where auction_id=p_auction_id and status='completed') then raise exception 'FULFILLMENT_COMPLETED' using errcode='P0001'; end if;
  insert into public.auction_disputes(auction_id,opened_by,reason) values(p_auction_id,auth.uid(),trim(p_reason));
  insert into public.fulfillment_events(auction_id,actor_id,event_type,note)
    values(p_auction_id,auth.uid(),'dispute_opened',trim(p_reason));
end;
$$;

create or replace function public.admin_list_disputes()
returns table(auction_id uuid,title text,status text,reason text,opened_at timestamptz)
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_platform_admin() then raise exception 'ADMIN_REQUIRED' using errcode='P0001'; end if;
  return query select d.auction_id,a.title,d.status,d.reason,d.opened_at
    from public.auction_disputes d join public.auctions a on a.id=d.auction_id
    order by d.opened_at desc limit 100;
end;
$$;
create or replace function public.admin_resolve_dispute(p_auction_id uuid,p_resolution text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_a public.auctions%rowtype;
begin
  if not public.is_platform_admin() then raise exception 'ADMIN_REQUIRED' using errcode='P0001'; end if;
  if p_resolution is null or length(trim(p_resolution)) not between 20 and 2000 then raise exception 'INVALID_RESOLUTION' using errcode='P0001'; end if;
  select * into v_a from public.auctions where id=p_auction_id for update;
  update public.auction_disputes set status='resolved',resolution=trim(p_resolution),
    resolved_by=auth.uid(),resolved_at=clock_timestamp()
    where auction_id=p_auction_id and status='open';
  if not found then raise exception 'DISPUTE_NOT_OPEN' using errcode='P0001'; end if;
  insert into public.fulfillment_events(auction_id,actor_id,event_type,note)
    values(p_auction_id,auth.uid(),'dispute_resolved',trim(p_resolution));
end;
$$;
revoke all on function public.fulfillment_access(uuid),public.get_fulfillment(uuid),public.advance_fulfillment(uuid,text,text),public.open_auction_dispute(uuid,text),public.admin_list_disputes(),public.admin_resolve_dispute(uuid,text) from public,anon,authenticated;
grant execute on function public.get_fulfillment(uuid),public.advance_fulfillment(uuid,text,text),public.open_auction_dispute(uuid,text),public.admin_list_disputes(),public.admin_resolve_dispute(uuid,text) to authenticated;
commit;
