select jsonb_build_object(
 'database',current_database(),
 'dependencies',jsonb_build_object('publish',to_regprocedure('public.publish_auction(text,text,text,text,numeric,timestamptz,text,text)') is not null,
 'offers',to_regprocedure('public.list_auction_offers(uuid)') is not null,'admins',to_regprocedure('public.is_platform_admin()') is not null),
 'status_constraints',(select coalesce(jsonb_agg(pg_get_constraintdef(oid)),'[]') from pg_constraint where conrelid='public.auctions'::regclass and contype='c'),
 'professional_installed',to_regprocedure('public.edit_requirement(uuid,jsonb)') is not null
);
