-- Fecha de vencimiento del producto CERRADO (la impresa en el paquete),
-- separada de opened_products.fecha_vencimiento_estimada (que es la del
-- producto ya abierto y dura mucho menos). Se carga a mano — a diferencia
-- de la de "abiertos", acá no se infiere por categoría porque la duración
-- sin abrir varía demasiado de un producto a otro.
alter table public.products add column fecha_vencimiento date;
