-- Aplicar después de chat.sql, qr-payments.sql y professional-marketplace.sql.
-- Solo expone cifras agregadas a miembros de platform_admins.
begin;
create or replace function public.admin_dashboard_summary()
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.is_platform_admin() then
    raise exception 'ADMIN_REQUIRED' using errcode = 'P0001';
  end if;
  return jsonb_build_object(
    'users', (select count(*) from public.users),
    'active_auctions', (select count(*) from public.auctions where status='active' and ends_at>clock_timestamp()),
    'expired_auctions', (select count(*) from public.auctions where status='active' and ends_at<=clock_timestamp()),
    'awarded_auctions', (select count(*) from public.auctions where awarded_bid_id is not null),
    'cancelled_auctions', (select count(*) from public.auctions where status='cancelled'),
    'bids', (select count(*) from public.bids),
    'support_threads', (select count(*) from public.chat_threads where kind='support'),
    'qr_pending_review', (select count(*) from public.qr_payments where status='UNDER_REVIEW'),
    'generated_at', clock_timestamp()
  );
end;
$$;
revoke all on function public.admin_dashboard_summary() from public, anon, authenticated;
grant execute on function public.admin_dashboard_summary() to authenticated;
commit;
