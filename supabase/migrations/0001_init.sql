-- Despensa Familiar — esquema inicial
-- Ejecutar en el SQL Editor de Supabase (o vía `supabase db push` si usás la CLI).

create extension if not exists pgcrypto;

-- =========================================================
-- 1. PERFILES (espejo de auth.users)
-- =========================================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null,
  email text not null,
  created_at timestamptz not null default now()
);

-- crea automáticamente el perfil cuando alguien se registra
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nombre, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nombre', split_part(new.email, '@', 1)),
    new.email
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- =========================================================
-- 2. DESPENSAS Y MIEMBROS
-- =========================================================
create table public.pantries (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create type public.member_role as enum ('dueño', 'colaborador');
create type public.member_status as enum ('invitado', 'aceptado');

create table public.pantry_members (
  pantry_id uuid not null references public.pantries(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rol public.member_role not null default 'colaborador',
  estado public.member_status not null default 'aceptado',
  created_at timestamptz not null default now(),
  primary key (pantry_id, user_id)
);

-- =========================================================
-- 3. INVITACIONES (token único con vencimiento)
-- =========================================================
create type public.invitation_status as enum ('pendiente', 'aceptada', 'expirada');

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  pantry_id uuid not null references public.pantries(id) on delete cascade,
  token text not null unique,
  email text,
  created_by uuid not null references public.profiles(id),
  status public.invitation_status not null default 'pendiente',
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- =========================================================
-- 4. CATEGORÍAS
-- =========================================================
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  pantry_id uuid references public.pantries(id) on delete cascade, -- null = predefinida global
  es_predefinida boolean not null default false,
  created_at timestamptz not null default now(),
  unique (pantry_id, nombre)
);

-- =========================================================
-- 5. PRODUCTOS (stock cerrado)
-- =========================================================
create table public.products (
  id uuid primary key default gen_random_uuid(),
  pantry_id uuid not null references public.pantries(id) on delete cascade,
  nombre text not null,
  category_id uuid references public.categories(id) on delete set null,
  cantidad numeric not null default 0,
  unidad text not null default 'unidad',
  umbral_alerta numeric,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================================
-- 6. PRODUCTOS ABIERTOS (v2 — heladera/alacena)
-- =========================================================
create type public.location_type as enum ('heladera', 'alacena');
create type public.estimate_source as enum ('usuario', 'inferida');

create table public.opened_products (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  fecha_apertura date not null default current_date,
  ubicacion public.location_type not null default 'alacena',
  fecha_vencimiento_estimada date,
  fuente_estimacion public.estimate_source not null default 'usuario',
  created_at timestamptz not null default now()
);

-- =========================================================
-- 7. DURACIÓN POR CATEGORÍA (v2 — para inferir vencimientos)
-- =========================================================
create table public.category_durations (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete cascade,
  patron_nombre text, -- fallback: coincidencia por nombre de producto si no hay categoría
  dias_duracion integer not null,
  created_at timestamptz not null default now()
);

-- =========================================================
-- 8. HISTORIAL DE CONSUMO (v2 — panel estadístico)
-- =========================================================
create table public.consumption_history (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  pantry_id uuid not null references public.pantries(id) on delete cascade,
  cantidad numeric not null,
  fecha timestamptz not null default now()
);

-- =========================================================
-- 9. FUNCIONES DE SOPORTE (usadas por RLS y por la app)
-- =========================================================

-- ¿el usuario actual es miembro aceptado de la despensa?
create function public.is_pantry_member(p_pantry_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.pantry_members m
    where m.pantry_id = p_pantry_id
      and m.user_id = auth.uid()
      and m.estado = 'aceptado'
  );
$$;

-- ¿el usuario actual es dueño de la despensa?
create function public.is_pantry_owner(p_pantry_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.pantry_members m
    where m.pantry_id = p_pantry_id
      and m.user_id = auth.uid()
      and m.rol = 'dueño'
      and m.estado = 'aceptado'
  );
$$;

-- crea una despensa y agrega al creador como dueño (operación atómica)
create function public.create_pantry(p_nombre text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pantry_id uuid;
begin
  insert into public.pantries (nombre, owner_id)
  values (p_nombre, auth.uid())
  returning id into v_pantry_id;

  insert into public.pantry_members (pantry_id, user_id, rol, estado)
  values (v_pantry_id, auth.uid(), 'dueño', 'aceptado');

  return v_pantry_id;
end;
$$;

-- crea una invitación con token único (el dueño la comparte por fuera de la app)
create function public.create_invitation(p_pantry_id uuid, p_email text default null)
returns table (id uuid, token text, expires_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_token text;
  v_id uuid;
  v_expires timestamptz;
begin
  if not public.is_pantry_owner(p_pantry_id) then
    raise exception 'Solo el dueño de la despensa puede crear invitaciones';
  end if;

  v_token := encode(extensions.gen_random_bytes(24), 'hex');
  v_expires := now() + interval '7 days';

  insert into public.invitations (pantry_id, token, email, created_by, expires_at)
  values (p_pantry_id, v_token, p_email, auth.uid(), v_expires)
  returning invitations.id into v_id;

  return query select v_id, v_token, v_expires;
end;
$$;

-- acepta una invitación por token (requiere estar autenticado)
create function public.accept_invitation(p_token text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_invitation public.invitations;
  v_pantry_id uuid;
begin
  select * into v_invitation
  from public.invitations
  where token = p_token
  for update;

  if v_invitation.id is null then
    raise exception 'Invitación no encontrada';
  end if;

  if v_invitation.status <> 'pendiente' then
    raise exception 'La invitación ya no está disponible';
  end if;

  if v_invitation.expires_at < now() then
    update public.invitations set status = 'expirada' where id = v_invitation.id;
    raise exception 'La invitación expiró';
  end if;

  v_pantry_id := v_invitation.pantry_id;

  insert into public.pantry_members (pantry_id, user_id, rol, estado)
  values (v_pantry_id, auth.uid(), 'colaborador', 'aceptado')
  on conflict (pantry_id, user_id) do update set estado = 'aceptado';

  update public.invitations
  set status = 'aceptada', accepted_by = auth.uid()
  where id = v_invitation.id;

  return v_pantry_id;
end;
$$;

-- =========================================================
-- 10. ROW LEVEL SECURITY
-- =========================================================
alter table public.profiles enable row level security;
alter table public.pantries enable row level security;
alter table public.pantry_members enable row level security;
alter table public.invitations enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.opened_products enable row level security;
alter table public.category_durations enable row level security;
alter table public.consumption_history enable row level security;

-- profiles: uno mismo, o alguien con quien comparte una despensa
create policy "profiles: ver propio o de miembros de mis despensas"
  on public.profiles for select
  using (
    id = auth.uid()
    or exists (
      select 1 from public.pantry_members mine
      join public.pantry_members theirs on theirs.pantry_id = mine.pantry_id
      where mine.user_id = auth.uid()
        and mine.estado = 'aceptado'
        and theirs.user_id = profiles.id
        and theirs.estado = 'aceptado'
    )
  );

create policy "profiles: actualizar propio perfil"
  on public.profiles for update
  using (id = auth.uid());

-- pantries
create policy "pantries: ver si soy miembro"
  on public.pantries for select
  using (public.is_pantry_member(id));

create policy "pantries: actualizar si soy dueño"
  on public.pantries for update
  using (public.is_pantry_owner(id));

create policy "pantries: borrar si soy dueño"
  on public.pantries for delete
  using (public.is_pantry_owner(id));

-- (el insert de pantries se hace vía la función create_pantry, que es security definer)

-- pantry_members
create policy "miembros: ver si soy miembro de esa despensa"
  on public.pantry_members for select
  using (public.is_pantry_member(pantry_id));

create policy "miembros: el dueño puede quitar miembros"
  on public.pantry_members for delete
  using (public.is_pantry_owner(pantry_id) or user_id = auth.uid());

create policy "miembros: el dueño puede cambiar roles"
  on public.pantry_members for update
  using (public.is_pantry_owner(pantry_id));

-- invitations
create policy "invitaciones: ver si soy miembro de la despensa"
  on public.invitations for select
  using (public.is_pantry_member(pantry_id));

-- (el insert/accept de invitaciones se hace vía funciones security definer)

-- categories: predefinidas visibles para todos los autenticados; propias solo para miembros
create policy "categorias: ver predefinidas o de mi despensa"
  on public.categories for select
  using (pantry_id is null or public.is_pantry_member(pantry_id));

create policy "categorias: crear en mi despensa"
  on public.categories for insert
  with check (pantry_id is not null and public.is_pantry_member(pantry_id) and es_predefinida = false);

create policy "categorias: borrar propias de mi despensa"
  on public.categories for delete
  using (pantry_id is not null and public.is_pantry_member(pantry_id) and es_predefinida = false);

-- products
create policy "productos: ver si soy miembro"
  on public.products for select
  using (public.is_pantry_member(pantry_id));

create policy "productos: crear si soy miembro"
  on public.products for insert
  with check (public.is_pantry_member(pantry_id));

create policy "productos: editar si soy miembro"
  on public.products for update
  using (public.is_pantry_member(pantry_id));

create policy "productos: borrar si soy miembro"
  on public.products for delete
  using (public.is_pantry_member(pantry_id));

-- opened_products (vía pantry_id del producto asociado)
create policy "abiertos: ver si soy miembro"
  on public.opened_products for select
  using (exists (
    select 1 from public.products p
    where p.id = opened_products.product_id and public.is_pantry_member(p.pantry_id)
  ));

create policy "abiertos: crear si soy miembro"
  on public.opened_products for insert
  with check (exists (
    select 1 from public.products p
    where p.id = opened_products.product_id and public.is_pantry_member(p.pantry_id)
  ));

create policy "abiertos: editar si soy miembro"
  on public.opened_products for update
  using (exists (
    select 1 from public.products p
    where p.id = opened_products.product_id and public.is_pantry_member(p.pantry_id)
  ));

create policy "abiertos: borrar si soy miembro"
  on public.opened_products for delete
  using (exists (
    select 1 from public.products p
    where p.id = opened_products.product_id and public.is_pantry_member(p.pantry_id)
  ));

-- category_durations: globales (category_id de categoría predefinida) visibles para todos
create policy "duraciones: ver globales o de mi despensa"
  on public.category_durations for select
  using (
    category_id is null
    or exists (
      select 1 from public.categories c
      where c.id = category_durations.category_id
        and (c.pantry_id is null or public.is_pantry_member(c.pantry_id))
    )
  );

-- consumption_history
create policy "consumo: ver si soy miembro"
  on public.consumption_history for select
  using (public.is_pantry_member(pantry_id));

create policy "consumo: crear si soy miembro"
  on public.consumption_history for insert
  with check (public.is_pantry_member(pantry_id));

-- =========================================================
-- 11. DATOS SEMILLA — categorías predefinidas
-- =========================================================
insert into public.categories (nombre, pantry_id, es_predefinida) values
  ('Lácteos', null, true),
  ('Harinas y cereales', null, true),
  ('Enlatados', null, true),
  ('Limpieza', null, true),
  ('Condimentos', null, true),
  ('Bebidas', null, true);
