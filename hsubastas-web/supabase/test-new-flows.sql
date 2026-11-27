-- Prueba transaccional remota: todos los datos se revierten al final.
begin;
do $$
declare
  buyer uuid; provider uuid; outsider uuid; administrator uuid;
  v_auction_id uuid; other_id uuid; expired_id uuid; bid_id uuid; other_bid uuid;
  result jsonb; ranking jsonb; rejected boolean;
begin
  select user_id into administrator from public.platform_admins limit 1;
  select id into buyer from public.users where id<>administrator limit 1;
  select id into provider from public.users where id not in (administrator,buyer) limit 1;
  select id into outsider from public.users where id not in (administrator,buyer,provider) limit 1;
  if buyer is null or provider is null or outsider is null or administrator is null then
    raise exception 'TEST_REQUIRES_ADMIN_AND_THREE_USERS';
  end if;
  perform set_config('request.jwt.claim.sub',buyer::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',buyer,'role','authenticated')::text,true);
  v_auction_id:=public.publish_auction('Prueba de cierre descartable','Descripción de ensayo','Tecnología','Sucre',1000,now()+interval '3 days',null);
  perform public.update_my_business_profile('Empresa de prueba','Sucre','Tecnología empresarial','https://example.com');
  result:=public.get_my_business_profile();
  if result->>'business_name'<>'Empresa de prueba' then raise exception 'BUSINESS_PROFILE_SAVE_FAILED'; end if;

  perform set_config('request.jwt.claim.sub',provider::text,true);
  bid_id:=public.submit_bid(v_auction_id,900);
  perform set_config('request.jwt.claim.sub',outsider::text,true);
  perform public.submit_bid(v_auction_id,800);
  perform set_config('request.jwt.claim.sub',provider::text,true);
  perform public.submit_bid(v_auction_id,700);
  perform set_config('request.jwt.claim.sub',buyer::text,true);
  ranking:=public.list_detailed_auction_offers(v_auction_id);
  if jsonb_array_length(ranking)<>3
    or ranking->0->>'provider_position'<>'1'
    or ranking->0->>'offered_amount'<>'700'
    or ranking->1->>'provider_position'<>'2'
    or ranking->1->>'offered_amount'<>'800'
    or ranking->2->>'offered_amount'<>'900'
    or ranking->2->>'provider_position' is not null then
    raise exception 'BID_RANKING_INCORRECT';
  end if;
  if not exists(select 1 from public.list_my_notifications(20) where kind='new_bid' and auction_id=v_auction_id) then
    raise exception 'BID_NOTIFICATION_MISSING';
  end if;
  perform public.award_bid(v_auction_id,bid_id);
  perform set_config('request.jwt.claim.sub',provider::text,true);
  if not exists(select 1 from public.list_my_notifications(20) where kind='awarded' and auction_id=v_auction_id) then
    raise exception 'AWARD_NOTIFICATION_MISSING';
  end if;
  if (public.get_my_business_profile()->>'business_name') is not null then raise exception 'BUSINESS_PROFILE_LEAK'; end if;

  perform set_config('request.jwt.claim.sub',outsider::text,true);
  rejected:=false;
  begin perform public.get_fulfillment(v_auction_id); exception when others then rejected:=sqlerrm='CLOSE_ACCESS_DENIED'; end;
  if not rejected then raise exception 'OUTSIDER_FULFILLMENT_ALLOWED'; end if;
  rejected:=false;
  begin perform public.get_auction_review(v_auction_id); exception when others then rejected:=sqlerrm='REVIEW_ACCESS_DENIED'; end;
  if not rejected then raise exception 'OUTSIDER_REVIEW_ALLOWED'; end if;
  rejected:=false;
  begin perform public.admin_list_auctions(5); exception when others then rejected:=sqlerrm='ADMIN_REQUIRED'; end;
  if not rejected then raise exception 'OUTSIDER_ADMIN_ALLOWED'; end if;

  perform set_config('request.jwt.claim.sub',provider::text,true);
  if public.advance_fulfillment(v_auction_id,'accepted',null)<>'accepted' then raise exception 'ACCEPT_FAILED'; end if;
  if public.advance_fulfillment(v_auction_id,'shipped',null)<>'shipped' then raise exception 'SHIPPED_FAILED'; end if;
  perform public.open_auction_dispute(v_auction_id,'Entrega incompleta en la prueba transaccional');
  rejected:=false;
  begin perform public.advance_fulfillment(v_auction_id,'received',null); exception when others then rejected:=sqlerrm='DISPUTE_OPEN'; end;
  if not rejected then raise exception 'DISPUTE_DID_NOT_PAUSE'; end if;
  perform set_config('request.jwt.claim.sub',administrator::text,true);
  if not exists(select 1 from public.admin_list_disputes() where auction_id=v_auction_id and status='open') then raise exception 'ADMIN_DISPUTE_MISSING'; end if;
  perform public.admin_resolve_dispute(v_auction_id,'Se documentó la solución de la entrega de ensayo');
  perform set_config('request.jwt.claim.sub',buyer::text,true);
  if public.advance_fulfillment(v_auction_id,'received',null)<>'received' then raise exception 'RECEIVED_FAILED'; end if;
  if public.advance_fulfillment(v_auction_id,'completed',null)<>'completed' then raise exception 'COMPLETED_FAILED'; end if;
  perform public.submit_auction_review(v_auction_id,5,'Entrega conforme y comunicación clara');
  result:=public.get_auction_review(v_auction_id);
  if (result->'review'->>'score')::integer<>5 then raise exception 'REVIEW_NOT_SAVED'; end if;
  rejected:=false;
  begin perform public.submit_auction_review(v_auction_id,1,'Intento duplicado de evaluación'); exception when others then rejected:=sqlerrm='REVIEW_ALREADY_EXISTS'; end;
  if not rejected then raise exception 'DUPLICATE_REVIEW_ALLOWED'; end if;

  other_id:=public.publish_auction('Prueba de moderación descartable','Descripción de ensayo','Servicios','La Paz',500,now()+interval '2 days',null);
  perform set_config('request.jwt.claim.sub',provider::text,true);
  other_bid:=public.submit_bid(other_id,450);
  perform set_config('request.jwt.claim.sub',administrator::text,true);
  perform public.admin_remove_auction(other_id,'Publicación retirada como prueba transaccional');
  if not exists(select 1 from public.auction_moderation_events where auction_id=other_id and admin_id=administrator) then raise exception 'MODERATION_AUDIT_MISSING'; end if;
  perform set_config('request.jwt.claim.sub',provider::text,true);
  if not exists(select 1 from public.list_my_notifications(20) where kind='cancelled' and auction_id=other_id) then raise exception 'CANCEL_NOTIFICATION_MISSING'; end if;

  insert into public.auctions(title,description,category,city,max_budget,ends_at,status,buyer_id)
    values('Prueba de vencimiento descartable','Descripción de ensayo','Insumos','Sucre',100,now()-interval '1 hour','active',buyer)
    returning id into expired_id;
  perform public.process_expired_auctions(100);
  if not exists(select 1 from public.auctions where id=expired_id and expired_at is not null) then raise exception 'DEADLINE_NOT_RECORDED'; end if;
  perform public.process_expired_auctions(100);
  if (select count(*) from public.user_notifications where auction_id=expired_id and kind='deadline')<>1 then raise exception 'DEADLINE_DUPLICATE'; end if;
  if has_table_privilege('anon','public.auction_reviews','SELECT')
    or has_table_privilege('authenticated','public.auction_disputes','UPDATE')
    or has_table_privilege('authenticated','public.business_profiles','SELECT') then
    raise exception 'PRIVATE_TABLE_GRANT_DETECTED';
  end if;
end $$;
rollback;
select 'PASS: perfiles, notificaciones, cierre, reclamo, reseña, moderación, vencimiento y permisos; datos revertidos' as result;
