-- Aplicar después de awards.sql y professional-marketplace.sql.
begin;
create table if not exists public.user_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  auction_id uuid not null references public.auctions(id) on delete cascade,
  kind text not null check(kind in ('new_bid','awarded','cancelled')),
  message text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists user_notifications_inbox_idx on public.user_notifications(user_id,created_at desc,id desc);
alter table public.user_notifications enable row level security;
revoke all on public.user_notifications from public,anon,authenticated;

create or replace function public.notify_new_bid()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_buyer uuid; v_title text;
begin
  select buyer_id,title into v_buyer,v_title from public.auctions where id=new.auction_id;
  if v_buyer is not null and v_buyer<>new.provider_id then
    insert into public.user_notifications(user_id,auction_id,kind,message)
    values(v_buyer,new.auction_id,'new_bid',left('Nueva oferta en '||v_title,220));
  end if;
  return new;
end;
$$;
drop trigger if exists notify_bid_insert on public.bids;
create trigger notify_bid_insert after insert on public.bids
  for each row execute function public.notify_new_bid();

create or replace function public.notify_auction_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_provider uuid;
begin
  if old.awarded_bid_id is null and new.awarded_bid_id is not null then
    select provider_id into v_provider from public.bids where id=new.awarded_bid_id and auction_id=new.id;
    if v_provider is not null then
      insert into public.user_notifications(user_id,auction_id,kind,message)
      values(v_provider,new.id,'awarded',left('Tu oferta fue adjudicada en '||new.title,220));
    end if;
  end if;
  if old.status is distinct from 'cancelled' and new.status='cancelled' then
    insert into public.user_notifications(user_id,auction_id,kind,message)
    select distinct b.provider_id,new.id,'cancelled',left('Requerimiento cancelado: '||new.title,220)
    from public.bids b where b.auction_id=new.id and b.provider_id is not null;
  end if;
  return new;
end;
$$;
drop trigger if exists notify_auction_update on public.auctions;
create trigger notify_auction_update after update of status,awarded_bid_id on public.auctions
  for each row execute function public.notify_auction_change();

create or replace function public.list_my_notifications(p_limit integer default 20)
returns table(id uuid,auction_id uuid,kind text,message text,created_at timestamptz,read_at timestamptz)
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode='P0001'; end if;
  if p_limit is null or p_limit not between 1 and 50 then raise exception 'INVALID_LIMIT' using errcode='P0001'; end if;
  return query select n.id,n.auction_id,n.kind,n.message,n.created_at,n.read_at
    from public.user_notifications n where n.user_id=auth.uid()
    order by n.created_at desc,n.id desc limit p_limit;
end;
$$;
create or replace function public.mark_my_notifications_read()
returns integer language plpgsql security definer set search_path = '' as $$
declare v_count integer;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode='P0001'; end if;
  update public.user_notifications set read_at=clock_timestamp()
    where user_id=auth.uid() and read_at is null;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function public.list_my_notifications(integer),public.mark_my_notifications_read() from public,anon,authenticated;
grant execute on function public.list_my_notifications(integer),public.mark_my_notifications_read() to authenticated;
commit;
