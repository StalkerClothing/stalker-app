-- STALKER App · Supabase (Postgres + Auth + Storage)
-- Preparado el 2026-12-18 para la organización "Stalker Clothing And Desing".
-- Se pega completo en Supabase > SQL Editor y se corre una vez.
-- No contiene claves ni contraseñas. Nunca pegues aquí la service_role key.

create extension if not exists pgcrypto;

-- ============ Perfiles (ligados a Supabase Auth, sin guardar contraseñas) ============
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  handle text unique,
  avatar_url text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false);
$$;

-- ============ Marcas, colecciones y modelos ============
create table if not exists public.brands (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  slug text unique not null,
  handle text,
  logo_url text,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete cascade,
  name text not null,
  slug text not null,
  launch_at timestamptz,
  created_at timestamptz not null default now(),
  unique (brand_id, slug)
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete cascade,
  collection_id uuid references public.collections(id) on delete set null,
  name text not null,
  slug text unique not null,
  description text,
  base_price_cents integer check (base_price_cents is null or base_price_cents >= 0),
  currency text not null default 'USD',
  status text not null default 'coming_soon'
    check (status in ('coming_soon', 'preorder', 'active', 'sold_out', 'archived')),
  launch_at timestamptz,
  preorder_delivery_estimate text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_media (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  media_type text not null default 'image' check (media_type in ('image', 'video')),
  sort_order integer not null default 0
);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku text unique,
  color text,
  size text,
  price_cents integer check (price_cents is null or price_cents >= 0),
  inventory integer not null default 0 check (inventory >= 0),
  allow_preorder boolean not null default false,
  created_at timestamptz not null default now(),
  unique (product_id, color, size)
);

-- ============ Feed social: posts, likes, comentarios con respuesta y like ============
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles(id) on delete cascade,
  brand_id uuid references public.brands(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  caption text,
  created_at timestamptz not null default now(),
  check (author_id is not null or brand_id is not null)
);

create table if not exists public.post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  url text not null,
  media_type text not null default 'image' check (media_type in ('image', 'video')),
  sort_order integer not null default 0
);

create table if not exists public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  parent_comment_id uuid references public.post_comments(id) on delete cascade,
  body text not null check (char_length(trim(body)) > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.comment_likes (
  comment_id uuid not null references public.post_comments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  followed_brand_id uuid references public.brands(id) on delete cascade,
  followed_user_id uuid references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((followed_brand_id is null) <> (followed_user_id is null))
);
create unique index if not exists follows_brand_unique
  on public.follows (follower_id, followed_brand_id) where followed_brand_id is not null;
create unique index if not exists follows_user_unique
  on public.follows (follower_id, followed_user_id) where followed_user_id is not null;

create table if not exists public.saved_posts (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- ============ Órdenes (privadas; el checkout se conecta después con Stripe) ============
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  status text not null default 'pending_payment',
  subtotal_cents integer not null check (subtotal_cents >= 0),
  tax_cents integer not null default 0 check (tax_cents >= 0),
  shipping_cents integer not null default 0 check (shipping_cents >= 0),
  total_cents integer not null check (total_cents >= 0),
  currency text not null default 'USD',
  stripe_payment_intent_id text,
  shipping_name text,
  shipping_address jsonb,
  tracking_number text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  brand_name text not null,
  color text,
  size text,
  unit_price_cents integer not null check (unit_price_cents >= 0),
  quantity integer not null default 1 check (quantity > 0)
);

create table if not exists public.launch_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  email text,
  push_token text,
  created_at timestamptz not null default now()
);

-- Conteo vivo de comentarios por publicación
create or replace view public.post_comment_counts
with (security_invoker = true) as
select post_id, count(*)::integer as comment_count
from public.post_comments
group by post_id;

-- ============ Seguridad por filas (RLS): sin esto, las tablas quedan expuestas ============
alter table public.profiles enable row level security;
alter table public.brands enable row level security;
alter table public.collections enable row level security;
alter table public.products enable row level security;
alter table public.product_media enable row level security;
alter table public.product_variants enable row level security;
alter table public.posts enable row level security;
alter table public.post_media enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_comments enable row level security;
alter table public.comment_likes enable row level security;
alter table public.follows enable row level security;
alter table public.saved_posts enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.launch_notifications enable row level security;

-- Lectura pública: catálogo, feed y perfiles (sin correos en profiles)
drop policy if exists "profiles public read" on public.profiles;
create policy "profiles public read" on public.profiles for select using (true);
drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

-- Nadie se nombra admin a sí mismo desde la app; solo desde el panel de Supabase
create or replace function public.protect_is_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.is_admin is distinct from old.is_admin
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'is_admin solo se cambia desde el panel de Supabase';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_is_admin on public.profiles;
create trigger protect_is_admin
  before update on public.profiles
  for each row execute function public.protect_is_admin();

drop policy if exists "brands public read" on public.brands;
create policy "brands public read" on public.brands for select using (true);
drop policy if exists "collections public read" on public.collections;
create policy "collections public read" on public.collections for select using (true);
drop policy if exists "products public read" on public.products;
create policy "products public read" on public.products for select using (status <> 'archived' or public.is_admin());
drop policy if exists "product media public read" on public.product_media;
create policy "product media public read" on public.product_media for select using (true);
drop policy if exists "variants public read" on public.product_variants;
create policy "variants public read" on public.product_variants for select using (true);
drop policy if exists "posts public read" on public.posts;
create policy "posts public read" on public.posts for select using (true);
drop policy if exists "post media public read" on public.post_media;
create policy "post media public read" on public.post_media for select using (true);
drop policy if exists "post likes public read" on public.post_likes;
create policy "post likes public read" on public.post_likes for select using (true);
drop policy if exists "comments public read" on public.post_comments;
create policy "comments public read" on public.post_comments for select using (true);
drop policy if exists "comment likes public read" on public.comment_likes;
create policy "comment likes public read" on public.comment_likes for select using (true);

-- Solo John (admin) escribe catálogo y marcas
drop policy if exists "brands admin write" on public.brands;
create policy "brands admin write" on public.brands for all
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "collections admin write" on public.collections;
create policy "collections admin write" on public.collections for all
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "products admin write" on public.products;
create policy "products admin write" on public.products for all
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "product media admin write" on public.product_media;
create policy "product media admin write" on public.product_media for all
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "variants admin write" on public.product_variants;
create policy "variants admin write" on public.product_variants for all
  using (public.is_admin()) with check (public.is_admin());

-- Cada usuario escribe solo lo suyo en el feed
drop policy if exists "posts insert own or admin brand" on public.posts;
create policy "posts insert own or admin brand" on public.posts for insert
  with check ((author_id = auth.uid() and brand_id is null) or public.is_admin());
drop policy if exists "posts update own or admin" on public.posts;
create policy "posts update own or admin" on public.posts for update
  using (author_id = auth.uid() or public.is_admin())
  with check (author_id = auth.uid() or public.is_admin());
drop policy if exists "posts delete own or admin" on public.posts;
create policy "posts delete own or admin" on public.posts for delete
  using (author_id = auth.uid() or public.is_admin());

drop policy if exists "post likes own" on public.post_likes;
create policy "post likes own" on public.post_likes for insert with check (user_id = auth.uid());
drop policy if exists "post likes delete own" on public.post_likes;
create policy "post likes delete own" on public.post_likes for delete using (user_id = auth.uid());

drop policy if exists "comments insert own" on public.post_comments;
create policy "comments insert own" on public.post_comments for insert with check (user_id = auth.uid());
drop policy if exists "comments delete own or admin" on public.post_comments;
create policy "comments delete own or admin" on public.post_comments for delete
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "comment likes own" on public.comment_likes;
create policy "comment likes own" on public.comment_likes for insert with check (user_id = auth.uid());
drop policy if exists "comment likes delete own" on public.comment_likes;
create policy "comment likes delete own" on public.comment_likes for delete using (user_id = auth.uid());

drop policy if exists "follows own read" on public.follows;
create policy "follows own read" on public.follows for select using (follower_id = auth.uid());
drop policy if exists "follows insert own" on public.follows;
create policy "follows insert own" on public.follows for insert with check (follower_id = auth.uid());
drop policy if exists "follows delete own" on public.follows;
create policy "follows delete own" on public.follows for delete using (follower_id = auth.uid());

drop policy if exists "saved own read" on public.saved_posts;
create policy "saved own read" on public.saved_posts for select using (user_id = auth.uid());
drop policy if exists "saved insert own" on public.saved_posts;
create policy "saved insert own" on public.saved_posts for insert with check (user_id = auth.uid());
drop policy if exists "saved delete own" on public.saved_posts;
create policy "saved delete own" on public.saved_posts for delete using (user_id = auth.uid());

-- Órdenes: cada quien ve solo las suyas; crearlas queda para el checkout seguro
drop policy if exists "orders read own or admin" on public.orders;
create policy "orders read own or admin" on public.orders for select
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists "order items read own or admin" on public.order_items;
create policy "order items read own or admin" on public.order_items for select
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())));

drop policy if exists "launch notifications own" on public.launch_notifications;
create policy "launch notifications own" on public.launch_notifications for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ============ Datos iniciales: tus 4 marcas y la Camisa Taíno en preventa ============
insert into public.brands (name, slug, handle, description) values
  ('Stalker Clothing', 'stalker-clothing', '@stalker_clothing_and_desing', 'Identidad, historia y flow humilde.'),
  ('Heartless Goat', 'heartless-goat', '@heartlessgoat', 'Premium streetwear.'),
  ('SJ KeepMo', 'sj-keepmo', '@sjkeepmo', 'KeepMoving the world one step at a time.'),
  ('STAY', 'stay', '@stay', 'Próximos lanzamientos.')
on conflict (slug) do nothing;

insert into public.collections (brand_id, name, slug)
select id, 'Taíno Collection', 'taino-collection' from public.brands where slug = 'stalker-clothing'
on conflict (brand_id, slug) do nothing;

insert into public.products (brand_id, collection_id, name, slug, description, base_price_cents, currency, status, preorder_delivery_estimate)
select b.id, c.id, 'Camisa Taíno', 'camisa-taino',
  'Camisa oversized 100% algodón 230 gsm con logo Taíno en relieve al frente y TAÍNO con coquí en la espalda. Preventa: $30 más tax, envío desde el 2 de enero de 2027, entrega estimada en febrero de 2027.',
  3000, 'USD', 'preorder', 'febrero de 2027'
from public.brands b
join public.collections c on c.brand_id = b.id and c.slug = 'taino-collection'
where b.slug = 'stalker-clothing'
on conflict (slug) do nothing;

-- Variantes: S a XL en los 6 colores (preventa). 2XL solo 1 en negro, blanco y gris carbón.
insert into public.product_variants (product_id, color, size, price_cents, inventory, allow_preorder)
select p.id, v.color, v.size, 3000, v.inventory, true
from public.products p
cross join (values
  ('Negro','S',0),('Negro','M',0),('Negro','L',0),('Negro','XL',0),('Negro','2XL',1),
  ('Blanco','S',0),('Blanco','M',0),('Blanco','L',0),('Blanco','XL',0),('Blanco','2XL',1),
  ('Azul marino','S',0),('Azul marino','M',0),('Azul marino','L',0),('Azul marino','XL',0),
  ('Gris carbón','S',0),('Gris carbón','M',0),('Gris carbón','L',0),('Gris carbón','XL',0),('Gris carbón','2XL',1),
  ('Crema','S',0),('Crema','M',0),('Crema','L',0),('Crema','XL',0),
  ('Verde olivo','S',0),('Verde olivo','M',0),('Verde olivo','L',0),('Verde olivo','XL',0)
) as v(color, size, inventory)
where p.slug = 'camisa-taino'
on conflict (product_id, color, size) do nothing;

-- ============ Storage: imágenes exactas, completas, sin recorte ============
insert into storage.buckets (id, name, public) values
  ('brand-assets', 'brand-assets', true),
  ('product-media', 'product-media', true),
  ('post-media', 'post-media', true)
on conflict (id) do nothing;

drop policy if exists "stalker media public read" on storage.objects;
create policy "stalker media public read" on storage.objects for select
  using (bucket_id in ('brand-assets', 'product-media', 'post-media'));
drop policy if exists "stalker media admin write" on storage.objects;
create policy "stalker media admin write" on storage.objects for insert
  with check (bucket_id in ('brand-assets', 'product-media', 'post-media') and public.is_admin());
drop policy if exists "stalker media admin update" on storage.objects;
create policy "stalker media admin update" on storage.objects for update
  using (bucket_id in ('brand-assets', 'product-media', 'post-media') and public.is_admin());
drop policy if exists "stalker media admin delete" on storage.objects;
create policy "stalker media admin delete" on storage.objects for delete
  using (bucket_id in ('brand-assets', 'product-media', 'post-media') and public.is_admin());
