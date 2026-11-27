-- Aplicar después de professional-marketplace.sql. No modifica pujas existentes.
-- Una posición corresponde a la mejor oferta de cada proveedor; sus ofertas
-- anteriores permanecen en el historial. No expone UUID de proveedores.
begin;
create or replace function public.list_detailed_auction_offers(p_auction_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  return coalesce((
    with provider_offers as (
      select b.id,b.provider_id,b.offered_amount,b.created_at,
        row_number() over(partition by b.provider_id
          order by b.offered_amount,b.created_at,b.id) as own_order
      from public.bids b where b.auction_id=p_auction_id
    ), positions as (
      select po.id,row_number() over(order by po.offered_amount,po.created_at,po.id) as position
      from provider_offers po where po.own_order=1
    )
    select jsonb_agg(to_jsonb(o)||jsonb_build_object(
      'delivery_days',b.delivery_days,'warranty',b.warranty,
      'technical_notes',b.technical_notes,
      'provider_verified',coalesce(v.approved and u.whatsapp_phone ~ '^591[67][0-9]{7}$'
        and a.email_confirmed_at is not null,false),
      'provider_position',p.position,
      'is_my_offer',b.provider_id=auth.uid()
    ) order by o.offered_amount,o.created_at,o.id)
    from public.list_auction_offers(p_auction_id) o
    join public.bids b on b.id=o.id
    left join positions p on p.id=b.id
    left join public.provider_verifications v on v.user_id=b.provider_id
    left join public.users u on u.id=b.provider_id
    left join auth.users a on a.id=b.provider_id
  ),'[]'::jsonb);
end;
$$;
revoke all on function public.list_detailed_auction_offers(uuid) from public,anon,authenticated;
grant execute on function public.list_detailed_auction_offers(uuid) to authenticated;
commit;
