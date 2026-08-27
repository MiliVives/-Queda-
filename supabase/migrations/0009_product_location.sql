-- Ubicación del stock cerrado (no solo de los abiertos): dónde guardás el
-- producto puede importar y puede cambiar, independientemente de si está
-- abierto. Reutiliza el mismo enum location_type que ya usa opened_products.
alter table public.products add column ubicacion public.location_type;
