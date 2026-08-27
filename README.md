# Despensa Familiar

App web (PWA, instalable desde el celular) para llevar el control colaborativo del stock de la despensa familiar.

## Stack

- **Next.js** (App Router, TypeScript, Tailwind) — frontend + backend en un solo proyecto.
- **Supabase** — Postgres gestionado, autenticación (email + contraseña) y colaboración en tiempo real.
- **Despliegue sugerido:** Vercel (frontend/API) + Supabase (base de datos).

## 1. Crear el proyecto de Supabase

1. Andá a [supabase.com](https://supabase.com), creá una cuenta gratis y un nuevo proyecto.
2. En **Project Settings → API**, copiá el `Project URL` y la `anon public key`.
3. En **Project Settings → Authentication → Email**, dejá activado "Confirm email" si querés que se confirme por mail, o desactivalo para probar más rápido en desarrollo.
4. En el **SQL Editor** del proyecto, pegá y ejecutá el contenido de [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql). Esto crea todas las tablas, los permisos de seguridad (RLS) y las categorías predefinidas.

## 2. Configurar el proyecto local

```bash
cp .env.local.example .env.local
```

Completá `.env.local` con la URL y la anon key de tu proyecto de Supabase.

## 3. Correr en desarrollo

```bash
npm install
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000).

## Estructura del modelo de datos

Ver el detalle completo en [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql). Resumen:

- `profiles` — un registro por usuario (espejo de `auth.users`).
- `pantries` — despensas.
- `pantry_members` — quién pertenece a cada despensa y con qué rol.
- `invitations` — invitaciones por token único con vencimiento a 7 días.
- `categories` — predefinidas (globales) y propias de cada despensa.
- `products` — stock cerrado.
- `opened_products`, `category_durations`, `consumption_history` — reservadas para v2 (abiertos/vencimientos y panel estadístico).

La seguridad de acceso (quién puede ver/editar qué) está resuelta con **Row Level Security** de Postgres: un usuario solo puede ver despensas de las que es miembro aceptado.

## Ideas a futuro (todavía no construidas)

- **Recetas** (guardadas o propias) que avisen si te alcanzan los ingredientes. Para que sea confiable, cada ingrediente de una receta se vincularía a un producto existente de la despensa (elegido de una lista, no texto libre) en vez de intentar matchear nombres automáticamente — así la comparación de cantidades es exacta, no una adivinanza. Falta decidir dónde va en la navegación (¿reemplaza una pestaña existente o se suma una quinta?).
- **Escaneo de recibos** para carga rápida de productos — evaluado y descartado por ahora: la opción viable (mandar la foto a un modelo multimodal) suma un costo por uso y una dependencia externa nueva, no encaja con el resto del stack que es gratuito. Si se retoma, conviene primero armar una carga rápida por texto (pegar una lista) con pantalla de revisión, que después serviría también para el escaneo.

## PWA (instalar en el celular)

La app incluye `manifest.webmanifest` y un service worker (`public/sw.js`), por lo que Android (Chrome) y iOS (Safari) ofrecen la opción "Agregar a pantalla de inicio / Instalar app" al visitarla. No usa datos en caché para nada que venga de Supabase, así que siempre ves el stock real cuando hay conexión.
