-- Prueba SQL reversible. No llama a PayPal ni crea un cobro.
begin;
do $$
declare v_buyer uuid; v_auction uuid; v_payment uuid; v_result text; v_rejected boolean;
begin
  select id into v_buyer from public.users limit 1;
  if v_buyer is null then raise exception 'TEST_REQUIRES_PROFILE'; end if;
  insert into public.auctions(title,description,category,city,max_budget,ends_at,status,buyer_id)
    values('Prueba webhook descartable','Registro reversible','Servicios','Sucre',100,now()+interval '1 day','active',v_buyer)
    returning id into v_auction;
  insert into public.platform_payments(auction_id,payer_id,environment,amount,currency,paypal_order_id,status)
    values(v_auction,v_buyer,'sandbox',3,'USD','ORDER-QA-123456','CREATED') returning id into v_payment;
  v_result:=public.apply_verified_paypal_capture('EVENT-QA-123456','ORDER-QA-123456','CAPTURE-QA-123456','COMPLETED',3,'USD','sandbox');
  if v_result<>'updated' or not exists(select 1 from public.platform_payments where id=v_payment and status='COMPLETED' and paypal_capture_id='CAPTURE-QA-123456') then
    raise exception 'WEBHOOK_COMPLETION_FAILED';
  end if;
  if public.apply_verified_paypal_capture('EVENT-QA-123456','ORDER-QA-123456','CAPTURE-QA-123456','COMPLETED',3,'USD','sandbox')<>'duplicate' then
    raise exception 'WEBHOOK_DUPLICATE_NOT_REJECTED';
  end if;
  perform public.apply_verified_paypal_capture('EVENT-QA-123457','ORDER-QA-123456','CAPTURE-QA-123456','PENDING',3,'USD','sandbox');
  if not exists(select 1 from public.platform_payments where id=v_payment and status='COMPLETED') then raise exception 'WEBHOOK_DOWNGRADED_PAYMENT'; end if;
  v_rejected:=false;
  begin perform public.apply_verified_paypal_capture('EVENT-QA-123458','ORDER-QA-123456','CAPTURE-QA-123456','COMPLETED',4,'USD','sandbox');
  exception when others then v_rejected:=sqlerrm='PAYMENT_MISMATCH'; end;
  if not v_rejected then raise exception 'WEBHOOK_AMOUNT_MISMATCH_ALLOWED'; end if;
  if has_function_privilege('anon','public.apply_verified_paypal_capture(text,text,text,text,numeric,text,text)','EXECUTE')
    or has_function_privilege('authenticated','public.apply_verified_paypal_capture(text,text,text,text,numeric,text,text)','EXECUTE') then
    raise exception 'WEBHOOK_CLIENT_ACCESS_ALLOWED';
  end if;
end $$;
rollback;
select 'PASS: webhook idempotente, importe validado, sin acceso de cliente; datos revertidos' as result;
