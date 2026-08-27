-- Habilita la colaboración en tiempo real (spec MVP #5) para stock y categorías:
-- los cambios que hace un miembro de la despensa se reflejan al instante en los demás.
alter publication supabase_realtime add table public.products;
alter publication supabase_realtime add table public.categories;
