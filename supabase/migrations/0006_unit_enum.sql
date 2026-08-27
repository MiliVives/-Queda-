-- Restringe las unidades de medida a un set fijo: unidad, g, kg, ml, l.
-- Esto también deja el terreno preparado para comparar cantidades de forma
-- confiable más adelante (ej. "necesito 200 g de harina" vs "tengo 1 kg").
create type public.unit_type as enum ('unidad', 'g', 'kg', 'ml', 'l');

-- normaliza los valores existentes antes de convertir la columna
update public.products set unidad = 'unidad' where unidad in ('unidades', 'paquete', 'docena', 'atado', 'unit', 'units');
update public.products set unidad = 'g' where unidad in ('gramos', 'gr', 'grs', 'gramo');
update public.products set unidad = 'kg' where unidad in ('kilos', 'kilogramos', 'kgs');
update public.products set unidad = 'ml' where unidad in ('mililitros', 'mls');
update public.products set unidad = 'l' where unidad in ('litros', 'lt', 'lts');

alter table public.products alter column unidad drop default;
alter table public.products alter column unidad type public.unit_type using unidad::public.unit_type;
alter table public.products alter column unidad set default 'unidad';
