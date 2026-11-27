-- Aplicar después de payments.sql y commission-3-percent.sql.
-- Solo una firma PayPal verificada en la Edge Function puede llamar esta RPC con service_role.
begin;
create table if not exists public.paypal_webhook_events (
  event_id text primary key,
  payment_id uuid not null references public.platform_payments(id),
  event_type text not null,
  received_at timestamptz not null default now()
);
alter table public.paypal_webhook_events enable row level security;
revoke all on public.paypal_webhook_events from public,anon,authenticated;
grant select,insert on public.paypal_webhook_events to service_role;

create or replace function public.apply_verified_paypal_capture(
  p_event_id text,p_order_id text,p_capture_id text,p_status text,
  p_amount numeric,p_currency text,p_environment text
) returns text language plpgsql security definer set search_path='' as $$
declare v_payment public.platform_payments%rowtype;
begin
  if p_event_id is null or length(p_event_id) not between 5 and 160
    or p_order_id is null or length(p_order_id) not between 5 and 160
    or p_capture_id is null or length(p_capture_id) not between 5 and 160
    or p_status is null or p_status not in ('COMPLETED','PENDING','DENIED')
    or p_currency is distinct from 'USD' or p_environment is null or p_environment not in ('sandbox','live')
    or p_amount is null or p_amount<=0 or p_amount>9999999999.99 then
    raise exception 'INVALID_PAYPAL_EVENT';
  end if;
  select * into v_payment from public.platform_payments
    where paypal_order_id=p_order_id and environment=p_environment for update;
  if not found then return 'unmatched'; end if;
  if v_payment.currency<>p_currency or v_payment.amount<>p_amount
    or (v_payment.paypal_capture_id is not null and v_payment.paypal_capture_id<>p_capture_id) then
    raise exception 'PAYMENT_MISMATCH';
  end if;
  insert into public.paypal_webhook_events(event_id,payment_id,event_type)
    values(p_event_id,v_payment.id,'PAYMENT.CAPTURE.'||p_status) on conflict do nothing;
  if not found then return 'duplicate'; end if;
  update public.platform_payments set
    paypal_capture_id=coalesce(paypal_capture_id,p_capture_id),
    status=case when status in ('REFUNDED','REVERSED') then status
      when p_status='COMPLETED' then 'COMPLETED'
      when status='COMPLETED' then status else p_status end,
    updated_at=clock_timestamp()
  where id=v_payment.id;
  return 'updated';
end;
$$;
revoke all on function public.apply_verified_paypal_capture(text,text,text,text,numeric,text,text) from public,anon,authenticated;
grant execute on function public.apply_verified_paypal_capture(text,text,text,text,numeric,text,text) to service_role;
commit;
