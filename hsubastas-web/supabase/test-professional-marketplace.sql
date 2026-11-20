-- Prueba de integración ejecutada dentro de una transacción que SIEMPRE se revierte.
-- Aplicar antes professional-marketplace.sql. No crea cuentas ni envía mensajes/pagos.
begin;
do $$
declare buyer uuid; provider uuid; admin_id uuid; draft uuid; auction uuid; bid uuid; draft2 uuid;
  data jsonb; result jsonb; failed boolean;
begin
  select user_id into admin_id from public.platform_admins limit 1;
  select u.id into buyer from public.users u join auth.users a on a.id=u.id where u.id is distinct from admin_id limit 1;
  select u.id into provider from public.users u join auth.users a on a.id=u.id where u.id<>buyer and u.id is distinct from admin_id limit 1;
  if buyer is null or provider is null or admin_id is null then raise exception 'TEST_REQUIRES_ADMIN_AND_TWO_USERS'; end if;
  perform set_config('request.jwt.claim.sub',buyer::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',buyer,'role','authenticated')::text,true);
  data:=jsonb_build_object('title','Prueba transaccional descartable','description','Especificaciones de prueba','category','Tecnología','city','Sucre','max_budget',1000,'ends_at',now()+interval '3 days','image_url',null,'phone',null);
  draft:=public.save_requirement_draft(null,'{"title":"Parcial"}');
  if not exists(select 1 from public.list_my_requirement_drafts() where id=draft) then raise exception 'DRAFT_NOT_SAVED'; end if;
  auction:=public.publish_requirement_draft(draft,data);
  if exists(select 1 from public.requirement_drafts where id=draft) then raise exception 'DRAFT_NOT_CONSUMED'; end if;
  perform public.edit_requirement(auction,data||'{"title":"Edición antes de ofertas"}');
  draft2:=public.save_requirement_draft(null,'{}');
  perform set_config('request.jwt.claim.sub',provider::text,true);
  if exists(select 1 from public.list_my_requirement_drafts() where id=draft2) then raise exception 'DRAFT_LEAK'; end if;
  failed:=false;
  begin perform public.edit_requirement(auction,data); exception when others then if sqlerrm<>'NOT_AUCTION_OWNER' then raise; end if;failed:=true;end;
  if not failed then raise exception 'FOREIGN_EDIT_ALLOWED'; end if;
  bid:=public.submit_detailed_bid(auction,900,7,'Un año','Instalación incluida');
  if not exists(select 1 from public.bids where id=bid and provider_id=provider and delivery_days=7 and warranty='Un año') then raise exception 'PROPOSAL_NOT_PERSISTED'; end if;
  failed:=false;
  begin perform public.review_provider_verification(buyer,true,'No soy administrador'); exception when others then if sqlerrm<>'ADMIN_REQUIRED' then raise;end if;failed:=true;end;
  if not failed then raise exception 'SELF_GRANTED_VERIFICATION'; end if;
  perform set_config('request.jwt.claim.sub',buyer::text,true);
  failed:=false;
  begin perform public.edit_requirement(auction,data); exception when others then if sqlerrm<>'EDIT_HAS_BIDS' then raise;end if;failed:=true;end;
  if not failed then raise exception 'EDIT_WITH_BIDS_ALLOWED'; end if;
  result:=public.list_detailed_auction_offers(auction);
  if result->0->>'warranty'<>'Un año' then raise exception 'PROPOSAL_NOT_LISTED'; end if;
  perform public.cancel_requirement(auction,'Cambio documentado de las condiciones de adquisición');
  if not exists(select 1 from public.auctions where id=auction and status='cancelled' and cancellation_reason is not null) then raise exception 'CANCEL_NOT_PERSISTED'; end if;
  failed:=false;
  begin perform public.award_bid(auction,bid); exception when others then if sqlerrm<>'AUCTION_CLOSED' then raise;end if;failed:=true;end;
  if not failed then raise exception 'CANCELLED_AWARD_ALLOWED'; end if;
  perform set_config('request.jwt.claim.sub',provider::text,true);
  failed:=false;
  begin perform public.submit_detailed_bid(auction,800,null,null,null); exception when others then if sqlerrm<>'AUCTION_CLOSED' then raise;end if;failed:=true;end;
  if not failed then raise exception 'CANCELLED_BID_ALLOWED'; end if;
  perform public.update_my_whatsapp('59171234567');
  -- Las cuentas elegidas deben tener correo confirmado para probar aprobación real.
  if exists(select 1 from auth.users where id=provider and email_confirmed_at is not null) then
    perform set_config('request.jwt.claim.sub',admin_id::text,true);
    perform public.review_provider_verification(provider,true,'Expediente de identidad y actividad comercial revisado en prueba');
    perform set_config('request.jwt.claim.sub',provider::text,true);
    if not (public.get_my_provider_verification()->>'approved')::boolean then raise exception 'APPROVAL_NOT_VISIBLE'; end if;
    perform public.update_my_whatsapp(null);
    if (public.get_my_provider_verification()->>'approved')::boolean then raise exception 'BADGE_WITHOUT_CONTACT'; end if;
    perform public.update_my_whatsapp('59171234567');
  end if;
  perform set_config('request.jwt.claim.sub',admin_id::text,true);
  perform public.review_provider_verification(provider,false,'Retiro de prueba transaccional con expediente revisado');
  if not exists(select 1 from public.provider_verification_events where user_id=provider and reviewed_by=admin_id) then raise exception 'AUDIT_NOT_SAVED'; end if;
  failed:=false;
  begin perform public.review_provider_verification(admin_id,true,'Intento de aprobar mi propia cuenta'); exception when others then if sqlerrm<>'SELF_VERIFICATION_DENIED' then raise;end if;failed:=true;end;
  if not failed then raise exception 'ADMIN_SELF_APPROVAL_ALLOWED'; end if;
  if has_table_privilege('authenticated','public.provider_verifications','INSERT') or has_table_privilege('authenticated','public.requirement_drafts','SELECT')
    or has_function_privilege('anon','public.edit_requirement(uuid,jsonb)','EXECUTE') then raise exception 'UNEXPECTED_PUBLIC_PERMISSION'; end if;
end $$;
rollback;
select 'PASS: borradores privados, edición, ofertas detalladas, cancelación, verificación y permisos; todos los datos de prueba revertidos' as result;
