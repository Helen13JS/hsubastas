-- Ejecutar una vez en SQL Editor después de auction-deadlines.sql.
-- Requiere habilitar la extensión pg_cron en el proyecto Supabase.
do $$
begin
  if to_regnamespace('cron') is null then
    raise exception 'Habilita pg_cron antes de programar el vencimiento';
  end if;
  if not exists(select 1 from cron.job where jobname='hsubastas-expired-auctions') then
    perform cron.schedule('hsubastas-expired-auctions','* * * * *',
      'select public.process_expired_auctions(100)');
  end if;
end $$;
