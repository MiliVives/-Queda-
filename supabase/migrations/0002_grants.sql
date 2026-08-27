-- Otorga los privilegios base de tabla al rol `authenticated`.
-- RLS (0001_init.sql) restringe QUÉ FILAS puede ver/tocar cada usuario,
-- pero sin este GRANT Postgres rechaza la operación antes de evaluar RLS.

grant usage on schema public to authenticated;

grant select, insert, update, delete on
  public.profiles,
  public.pantries,
  public.pantry_members,
  public.invitations,
  public.categories,
  public.products,
  public.opened_products,
  public.category_durations,
  public.consumption_history
to authenticated;

alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
