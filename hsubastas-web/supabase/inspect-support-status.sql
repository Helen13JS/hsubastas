select jsonb_build_object(
'helen_is_admin',exists(select 1 from public.platform_admins where user_id='c448fb2f-964c-480d-8e7f-1ce3a188121f'),
'support_threads',(select count(*) from public.chat_threads where kind='support'),
'support_messages',(select count(*) from public.chat_messages m join public.chat_threads t on t.id=m.thread_id where t.kind='support'),
'clients',(select jsonb_agg(jsonb_build_object('name',u.name,'messages',(select count(*) from public.chat_messages m where m.thread_id=t.id))) from public.chat_threads t left join public.users u on u.id=t.owner_id where t.kind='support'),
'admin_rpc_allowed',has_function_privilege('authenticated','public.is_platform_admin()','execute')
);