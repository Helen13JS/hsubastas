-- Aplicar después de notifications.sql y professional-marketplace.sql.
-- Conserva status='active' para permitir adjudicar ofertas recibidas antes del plazo.
begin;
alter table public.auctions add column if not exists expired_at timestamptz;
alter table public.user_notifications drop constraint if exists user_notifications_kind_check;
alter table public.user_notifications add constraint user_notifications_kind_check
  check(kind in ('new_bid','awarded','cancelled','deadline'));

create or replace function public.process_expired_auctions(p_batch integer default 100)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_count integer;
begin
  if p_batch is null or p_batch not between 1 and 500 then
    raise exception 'INVALID_BATCH' using errcode='P0001';
  end if;
  with candidates as (
    select id from public.auctions
    where status='active' and awarded_bid_id is null and expired_at is null
      and ends_at<=clock_timestamp()
    order by ends_at,id limit p_batch for update skip locked
  ), expired as (
    update public.auctions a set expired_at=clock_timestamp()
    from candidates c where a.id=c.id
    returning a.id,a.title,a.buyer_id
  ), recipients as (
    select e.buyer_id user_id,e.id auction_id,e.title from expired e where e.buyer_id is not null
    union
    select b.provider_id,e.id,e.title from expired e
      join public.bids b on b.auction_id=e.id where b.provider_id is not null
  ), notices as (
    insert into public.user_notifications(user_id,auction_id,kind,message)
    select r.user_id,r.auction_id,'deadline',left('Plazo finalizado: '||r.title,220)
    from recipients r returning 1
  ) select count(*) into v_count from expired;
  return v_count;
end;
$$;
revoke all on function public.process_expired_auctions(integer) from public,anon,authenticated;
grant execute on function public.process_expired_auctions(integer) to service_role;
commit;

-- Programar después de confirmar que pg_cron está habilitado:
-- select cron.schedule('hsubastas-expired-auctions','* * * * *',
--   'select public.process_expired_auctions(100)');
-- Este paso se hace una sola vez; revisar cron.job antes de repetirlo.
