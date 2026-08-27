-- Sección de "abiertos" (spec v2): productos abiertos/en uso, con vencimiento
-- inferido a partir de una tabla de referencia por categoría cuando el usuario
-- no lo completa a mano.

-- Un producto solo puede estar "abierto" una vez a la vez (se borra el registro
-- cuando se marca como terminado/consumido).
alter table public.opened_products
  add constraint opened_products_product_id_key unique (product_id);

-- Colaboración en tiempo real, igual que products/categories.
alter publication supabase_realtime add table public.opened_products;

-- Duración de referencia por categoría predefinida (días una vez abierto).
-- Editable/ampliable más adelante; por ahora se carga a mano.
insert into public.category_durations (category_id, dias_duracion)
select id, dias
from public.categories
join (values
  ('Lácteos', 5),
  ('Harinas y cereales', 90),
  ('Enlatados', 3),
  ('Condimentos', 180),
  ('Bebidas', 4)
) as v(nombre, dias) on v.nombre = categories.nombre
where categories.pantry_id is null;
