-- Ajuste atómico de cantidad (botones +/- del stock).
-- Evita que se pierdan incrementos cuando dos miembros tocan el mismo producto
-- casi al mismo tiempo: en vez de "leer cantidad, calcular, escribir" desde el
-- cliente (condición de carrera), el cálculo se hace en la propia fila de la base.
create function public.adjust_product_quantity(p_product_id uuid, p_delta numeric)
returns numeric
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_new numeric;
begin
  update public.products
  set cantidad = greatest(0, cantidad + p_delta), updated_at = now()
  where id = p_product_id
  returning cantidad into v_new;

  if v_new is null then
    raise exception 'Producto no encontrado o sin permiso';
  end if;

  return v_new;
end;
$$;
