-- Aplicar después de auth.sql y professional-marketplace.sql.
-- La información comercial autodeclarada no concede verificación institucional.
begin;
create table if not exists public.business_profiles (
  user_id uuid primary key references public.users(id) on delete cascade,
  business_name text,
  city text,
  specialty text,
  website text,
  updated_at timestamptz not null default now(),
  check (business_name is null or length(business_name) between 2 and 160),
  check (city is null or length(city) between 2 and 100),
  check (specialty is null or length(specialty) between 2 and 500),
  check (website is null or length(website)<=500)
);
alter table public.business_profiles enable row level security;
revoke all on public.business_profiles from public,anon,authenticated;

create or replace function public.get_my_business_profile()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_profile public.business_profiles%rowtype;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode='P0001'; end if;
  select * into v_profile from public.business_profiles where user_id=auth.uid();
  return jsonb_build_object('business_name',v_profile.business_name,'city',v_profile.city,
    'specialty',v_profile.specialty,'website',v_profile.website,'updated_at',v_profile.updated_at);
end;
$$;

create or replace function public.update_my_business_profile(
  p_business_name text,p_city text,p_specialty text,p_website text
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_name text := nullif(trim(p_business_name),'');
  v_city text := nullif(trim(p_city),'');
  v_specialty text := nullif(trim(p_specialty),'');
  v_website text := nullif(trim(p_website),'');
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode='P0001'; end if;
  if not exists(select 1 from public.users where id=auth.uid()) then raise exception 'PROFILE_REQUIRED' using errcode='P0001'; end if;
  if (v_name is not null and length(v_name) not between 2 and 160)
    or (v_city is not null and length(v_city) not between 2 and 100)
    or (v_specialty is not null and length(v_specialty) not between 2 and 500)
    or (v_website is not null and (length(v_website)>500 or v_website !~* '^https://[a-z0-9]([a-z0-9.-]*[a-z0-9])?(/[^[:space:]]*)?$'))
  then raise exception 'INVALID_BUSINESS_PROFILE' using errcode='P0001'; end if;
  insert into public.business_profiles(user_id,business_name,city,specialty,website,updated_at)
  values(auth.uid(),v_name,v_city,v_specialty,v_website,clock_timestamp())
  on conflict(user_id) do update set business_name=excluded.business_name,city=excluded.city,
    specialty=excluded.specialty,website=excluded.website,updated_at=excluded.updated_at;
end;
$$;
revoke all on function public.get_my_business_profile(),public.update_my_business_profile(text,text,text,text) from public,anon,authenticated;
grant execute on function public.get_my_business_profile(),public.update_my_business_profile(text,text,text,text) to authenticated;
commit;
