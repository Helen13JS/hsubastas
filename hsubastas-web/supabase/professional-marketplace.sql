-- Después de auction-images.sql, profile-whatsapp.sql y chat.sql.
-- Conserva las RPC originales, pagos, ofertas y adjudicaciones.
begin;
alter table public.auctions add column if not exists cancellation_reason text;
alter table public.auctions add column if not exists cancelled_at timestamptz;
alter table public.auctions add column if not exists edited_at timestamptz;
alter table public.bids add column if not exists delivery_days integer check (delivery_days between 1 and 3650);
alter table public.bids add column if not exists warranty text check (length(warranty)<=2000);
alter table public.bids add column if not exists technical_notes text check (length(technical_notes)<=3000);

create table if not exists public.requirement_drafts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users(id),
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);
create table if not exists public.provider_verifications (
  user_id uuid primary key references public.users(id),
  approved boolean not null default false,
  reviewed_by uuid not null references auth.users(id),
  evidence text not null check(length(trim(evidence)) between 10 and 1000),
  reviewed_at timestamptz not null default now()
);
create table if not exists public.provider_verification_events (
  id uuid primary key default gen_random_uuid(),user_id uuid not null references public.users(id),
  approved boolean not null, reviewed_by uuid not null references auth.users(id),
  evidence text not null, reviewed_at timestamptz not null default now()
);
alter table public.requirement_drafts enable row level security;
alter table public.provider_verifications enable row level security;
alter table public.provider_verification_events enable row level security;
revoke all on public.requirement_drafts,public.provider_verifications,public.provider_verification_events from public,anon,authenticated;
create index if not exists requirement_drafts_owner_idx on public.requirement_drafts(owner_id,updated_at desc);

-- Función interna: todas las ediciones se validan también en el servidor.
create or replace function public.validate_requirement_data(p_data jsonb)
returns void language plpgsql set search_path='' as $$
declare v_amount numeric; v_date timestamptz; v_image text := nullif(trim(p_data->>'image_url'),'');
begin
  if p_data is null or jsonb_typeof(p_data)<>'object'
    or coalesce(length(trim(p_data->>'title')),0) not between 1 and 160
    or coalesce(length(trim(p_data->>'description')),0) not between 1 and 5000
    or coalesce(length(trim(p_data->>'city')),0) not between 1 and 100
    or coalesce(p_data->>'category','') not in ('Tecnología','Construcción','Servicios','Insumos') then
    raise exception 'INVALID_AUCTION';
  end if;
  v_amount := (p_data->>'max_budget')::numeric;
  if v_amount is null or v_amount::text in ('NaN','Infinity','-Infinity') or v_amount<=0
    or v_amount>999999999999.99 or round(v_amount,2)<>v_amount then raise exception 'INVALID_AMOUNT'; end if;
  v_date := (p_data->>'ends_at')::timestamptz;
  if v_date is null or not isfinite(v_date) or v_date<=clock_timestamp() then raise exception 'INVALID_DEADLINE'; end if;
  if nullif(p_data->>'phone','') is not null and (p_data->>'phone') !~ '^591[67][0-9]{7}$' then raise exception 'INVALID_PHONE'; end if;
  if v_image is not null and (length(v_image)>2048 or v_image !~
    '^https://[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?(:[0-9]{1,5})?([/?#][^[:space:]\\]*)?$') then raise exception 'INVALID_IMAGE_URL'; end if;
end; $$;

create or replace function public.save_requirement_draft(p_id uuid,p_data jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid; v_user uuid:=auth.uid();
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_data is null or jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>16000
    or exists(select 1 from jsonb_each(p_data) e where e.key not in ('title','description','category','city','max_budget','ends_at','phone','image_url') or jsonb_typeof(e.value)<>'string')
    or coalesce(length(p_data->>'title'),0)>160 or coalesce(length(p_data->>'description'),0)>5000
    or coalesce(length(p_data->>'image_url'),0)>2048 then raise exception 'INVALID_AUCTION'; end if;
  perform 1 from public.users where id=v_user for update;
  if not found then raise exception 'PROFILE_REQUIRED'; end if;
  if p_id is null then
    if (select count(*) from public.requirement_drafts where owner_id=v_user)>=100 then raise exception 'DRAFT_LIMIT'; end if;
    insert into public.requirement_drafts(owner_id,data) values(v_user,p_data) returning id into v_id;
  else
    update public.requirement_drafts set data=p_data,updated_at=clock_timestamp() where id=p_id and owner_id=v_user returning id into v_id;
    if not found then raise exception 'AUCTION_UNAVAILABLE'; end if;
  end if;
  return v_id;
end; $$;
create or replace function public.list_my_requirement_drafts()
returns setof public.requirement_drafts language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  return query select * from public.requirement_drafts where owner_id=auth.uid() order by updated_at desc;
end; $$;
create or replace function public.publish_requirement_draft(p_id uuid,p_data jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  perform 1 from public.requirement_drafts where id=p_id and owner_id=auth.uid() for update;
  if not found then raise exception 'AUCTION_UNAVAILABLE'; end if;
  perform public.validate_requirement_data(p_data);
  v_id:=public.publish_auction(p_data->>'title',p_data->>'description',p_data->>'category',p_data->>'city',
    (p_data->>'max_budget')::numeric,(p_data->>'ends_at')::timestamptz,nullif(p_data->>'phone',''),nullif(p_data->>'image_url',''));
  delete from public.requirement_drafts where id=p_id;
  return v_id;
end; $$;
create or replace function public.edit_requirement(p_id uuid,p_data jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_auction public.auctions%rowtype;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_auction from public.auctions where id=p_id for update;
  if not found or v_auction.buyer_id is distinct from auth.uid() then raise exception 'NOT_AUCTION_OWNER'; end if;
  if v_auction.status is distinct from 'active' or v_auction.awarded_bid_id is not null or v_auction.ends_at<=clock_timestamp() then raise exception 'AUCTION_CLOSED'; end if;
  if exists(select 1 from public.bids where auction_id=p_id) then raise exception 'EDIT_HAS_BIDS'; end if;
  perform public.validate_requirement_data(p_data);
  update public.auctions set title=trim(p_data->>'title'),description=trim(p_data->>'description'),
    category=p_data->>'category',city=trim(p_data->>'city'),max_budget=(p_data->>'max_budget')::numeric,
    ends_at=(p_data->>'ends_at')::timestamptz,image_url=nullif(trim(p_data->>'image_url'),''),edited_at=clock_timestamp() where id=p_id;
  delete from public.auction_contacts where auction_id=p_id;
  if nullif(p_data->>'phone','') is not null then insert into public.auction_contacts values(p_id,p_data->>'phone'); end if;
  return p_id;
end; $$;
create or replace function public.cancel_requirement(p_id uuid,p_reason text)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_auction public.auctions%rowtype;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_auction from public.auctions where id=p_id for update;
  if not found or v_auction.buyer_id is distinct from auth.uid() then raise exception 'NOT_AUCTION_OWNER'; end if;
  if v_auction.status is distinct from 'active' or v_auction.awarded_bid_id is not null then raise exception 'AUCTION_CLOSED'; end if;
  if coalesce(length(trim(p_reason)),0) not between 10 and 1000 then raise exception 'INVALID_CANCEL_REASON'; end if;
  update public.auctions set status='cancelled',cancellation_reason=trim(p_reason),cancelled_at=clock_timestamp() where id=p_id;
  return p_id;
end; $$;

create or replace function public.submit_detailed_bid(p_auction_id uuid,p_amount numeric,p_delivery_days integer,p_warranty text,p_technical_notes text)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
  if p_delivery_days is not null and p_delivery_days not between 1 and 3650
    or length(p_warranty)>2000 or length(p_technical_notes)>3000 then raise exception 'INVALID_PROPOSAL'; end if;
  -- Reutiliza el bloqueo de la fila, la identidad y la validación de precio vigentes.
  v_id:=public.submit_bid(p_auction_id,p_amount);
  update public.bids set delivery_days=p_delivery_days,warranty=nullif(trim(p_warranty),''),technical_notes=nullif(trim(p_technical_notes),'') where id=v_id;
  return v_id;
end; $$;

create or replace function public.get_my_provider_verification()
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  return coalesce((select jsonb_build_object('approved',v.approved and coalesce(u.whatsapp_phone ~ '^591[67][0-9]{7}$',false) and a.email_confirmed_at is not null,'reviewed_at',v.reviewed_at) from public.provider_verifications v join public.users u on u.id=v.user_id join auth.users a on a.id=v.user_id where v.user_id=auth.uid()),'{"approved":false}'::jsonb);
end; $$;
create or replace function public.admin_provider_verifications()
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not public.is_platform_admin() then raise exception 'ADMIN_REQUIRED'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',u.id,'name',u.name,'email',u.email,'approved',coalesce(v.approved,false),
    'email_confirmed',a.email_confirmed_at is not null,'has_phone',coalesce(u.whatsapp_phone ~ '^591[67][0-9]{7}$',false),'reviewed_at',v.reviewed_at) order by u.name)
    from public.users u join auth.users a on a.id=u.id left join public.provider_verifications v on v.user_id=u.id),'[]'::jsonb);
end; $$;
create or replace function public.review_provider_verification(p_user_id uuid,p_approved boolean,p_evidence text)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not public.is_platform_admin() then raise exception 'ADMIN_REQUIRED'; end if;
  if p_user_id=auth.uid() then raise exception 'SELF_VERIFICATION_DENIED'; end if;
  if p_approved is null or coalesce(length(trim(p_evidence)),0) not between 10 and 1000 then raise exception 'INVALID_VERIFICATION'; end if;
  perform 1 from public.users u join auth.users a on a.id=u.id where u.id=p_user_id for update of u;
  if not found then raise exception 'PROFILE_REQUIRED'; end if;
  if p_approved and not exists(select 1 from public.users u join auth.users a on a.id=u.id where u.id=p_user_id
    and a.email_confirmed_at is not null and u.whatsapp_phone ~ '^591[67][0-9]{7}$') then raise exception 'VERIFICATION_CRITERIA'; end if;
  insert into public.provider_verifications values(p_user_id,p_approved,auth.uid(),trim(p_evidence),clock_timestamp())
    on conflict(user_id) do update set approved=excluded.approved,reviewed_by=excluded.reviewed_by,evidence=excluded.evidence,reviewed_at=excluded.reviewed_at;
  insert into public.provider_verification_events(user_id,approved,reviewed_by,evidence) values(p_user_id,p_approved,auth.uid(),trim(p_evidence));
end; $$;

-- Envuelve el listado anterior: conserva su autorización y ocultación de contactos.
create or replace function public.list_detailed_auction_offers(p_auction_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  return coalesce((select jsonb_agg(to_jsonb(o)||jsonb_build_object('delivery_days',b.delivery_days,'warranty',b.warranty,'technical_notes',b.technical_notes,
    'provider_verified',coalesce(v.approved and u.whatsapp_phone ~ '^591[67][0-9]{7}$' and a.email_confirmed_at is not null,false)) order by o.offered_amount,o.created_at,o.id)
    from public.list_auction_offers(p_auction_id) o join public.bids b on b.id=o.id
    left join public.provider_verifications v on v.user_id=b.provider_id left join public.users u on u.id=b.provider_id
    left join auth.users a on a.id=b.provider_id),'[]'::jsonb);
end; $$;
revoke all on function public.validate_requirement_data(jsonb) from public,anon,authenticated;
revoke all on function public.save_requirement_draft(uuid,jsonb),public.list_my_requirement_drafts(),public.publish_requirement_draft(uuid,jsonb),public.edit_requirement(uuid,jsonb),public.cancel_requirement(uuid,text),public.submit_detailed_bid(uuid,numeric,integer,text,text),public.get_my_provider_verification(),public.admin_provider_verifications(),public.review_provider_verification(uuid,boolean,text),public.list_detailed_auction_offers(uuid) from public,anon,authenticated;
grant execute on function public.save_requirement_draft(uuid,jsonb),public.list_my_requirement_drafts(),public.publish_requirement_draft(uuid,jsonb),public.edit_requirement(uuid,jsonb),public.cancel_requirement(uuid,text),public.submit_detailed_bid(uuid,numeric,integer,text,text),public.get_my_provider_verification(),public.admin_provider_verifications(),public.review_provider_verification(uuid,boolean,text),public.list_detailed_auction_offers(uuid) to authenticated;
notify pgrst,'reload schema';
commit;
