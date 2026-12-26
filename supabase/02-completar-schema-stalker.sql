-- STALKER App · Completar schema en stalker-store (2026-12-26)
-- Corrige el schema parcial: añade columnas y tablas faltantes sin borrar nada.
-- Camisa Taíno: $40 más tax, preventa, entrega estimada febrero 2027.

create extension if not exists pgcrypto;

-- Permitir el estado de preventa en productos
alter table public.products drop constraint if exists products_status_check;
alter table public.products add constraint products_status_check
  check (status in ('coming_soon', 'preorder', 'active', 'sold_out', 'archived', 'draft'));

-- Columnas que la app necesita en tablas existentes
alter table public.profiles add column if not exists display_name text;
alter table public.profiles add column if not exists handle text;
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists is_admin boolean not null default false;

alter table public.brands add column if not exists handle text;
alter table public.brands add column if not exists logo_url text;
alter table public.brands add column if not exists description text;

alter table public.products add column if not exists preorder_delivery_estimate text;
alter table public.products add column if not exists launch_at timestamptz;

alter table public.product_variants add column if not exists color text;
alter table public.product_variants add column if not exists size text;
alter table public.product_variants add column if not exists price_cents integer;
alter table public.product_variants add column if not exists inventory integer not null default 0;
alter table public.product_variants add column if not exists allow_preorder boolean not null default false;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false);
$$;

-- Tablas faltantes
create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete cascade,
  name text not null,
  slug text not null,
  launch_at timestamptz,
  created_at timestamptz not null default now(),
  unique (brand_id, slug)
);

alter table public.products add column if not exists collection_id uuid references public.collections(id) on delete set null;

create table if not exists public.product_media (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  media_type text not null default 'image' check (media_type in ('image', 'video')),
  sort_order integer not null default 0
);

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
  user_id uuid references public.profiles(id) on delete cascade,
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

create table if not exists public.saved_posts (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.launch_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  email text,
  push_token text,
  created_at timestamptz not null default now()
);

create or replace view public.post_comment_counts
with (security_invoker = true) as
select post_id, count(*)::integer as comment_count
from public.post_comments
group by post_id;

-- RLS: lectura pública del catálogo y el feed; escritura solo admin/dueño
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
alter table public.launch_notifications enable row level security;

drop policy if exists "brands public read" on public.brands;
create policy "brands public read" on public.brands for select using (true);
drop policy if exists "collections public read" on public.collections;
create policy "collections public read" on public.collections for select using (true);
drop policy if exists "products public read" on public.products;
create policy "products public read" on public.products for select using (true);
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

drop policy if exists "brands admin write" on public.brands;
create policy "brands admin write" on public.brands for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "products admin write" on public.products;
create policy "products admin write" on public.products for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "variants admin write" on public.product_variants;
create policy "variants admin write" on public.product_variants for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "posts admin write" on public.posts;
create policy "posts admin write" on public.posts for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "comments insert own" on public.post_comments;
create policy "comments insert own" on public.post_comments for insert with check (user_id = auth.uid());
drop policy if exists "comments delete own" on public.post_comments;
create policy "comments delete own" on public.post_comments for delete using (user_id = auth.uid());
drop policy if exists "post likes own" on public.post_likes;
create policy "post likes own" on public.post_likes for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "comment likes own" on public.comment_likes;
create policy "comment likes own" on public.comment_likes for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "follows own" on public.follows;
create policy "follows own" on public.follows for all using (follower_id = auth.uid()) with check (follower_id = auth.uid());
drop policy if exists "saved own" on public.saved_posts;
create policy "saved own" on public.saved_posts for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "launch notifications own" on public.launch_notifications;
create policy "launch notifications own" on public.launch_notifications for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Datos: 4 marcas (sin duplicar)
insert into public.brands (name, slug, handle, description)
select v.name, v.slug, v.handle, v.description
from (values
  ('Stalker Clothing', 'stalker-clothing', '@stalker_clothing_and_desing', 'Identidad, historia y flow humilde.'),
  ('Heartless Goat', 'heartless-goat', '@heartlessgoat', 'Premium streetwear.'),
  ('SJ KeepMo', 'sj-keepmo', '@sjkeepmo', 'KeepMoving the world one step at a time.'),
  ('STAY', 'stay', '@stay', 'Próximos lanzamientos.')
) as v(name, slug, handle, description)
where not exists (select 1 from public.brands b where b.slug = v.slug);

insert into public.collections (brand_id, name, slug)
select id, 'Taíno Collection', 'taino-collection' from public.brands where slug = 'stalker-clothing'
on conflict (brand_id, slug) do nothing;

-- Camisa Taíno a $40 más tax, preventa (actualiza la fila existente o la crea)
update public.products
set base_price_cents = 4000,
    status = 'preorder',
    preorder_delivery_estimate = 'febrero de 2027',
    description = 'Camisa oversized 100% algodón 230 gsm con logo Taíno en relieve al frente y TAÍNO con coquí en la espalda. Preventa: $40 más tax, envío desde el 2 de enero de 2027, entrega estimada en febrero de 2027.',
    collection_id = (select c.id from public.collections c join public.brands b on b.id = c.brand_id where b.slug = 'stalker-clothing' and c.slug = 'taino-collection')
where slug = 'camisa-taino';

insert into public.products (brand_id, collection_id, name, slug, description, base_price_cents, currency, status, preorder_delivery_estimate)
select b.id, c.id, 'Camisa Taíno', 'camisa-taino',
  'Camisa oversized 100% algodón 230 gsm con logo Taíno en relieve al frente y TAÍNO con coquí en la espalda. Preventa: $40 más tax, envío desde el 2 de enero de 2027, entrega estimada en febrero de 2027.',
  4000, 'USD', 'preorder', 'febrero de 2027'
from public.brands b
join public.collections c on c.brand_id = b.id and c.slug = 'taino-collection'
where b.slug = 'stalker-clothing'
  and not exists (select 1 from public.products p where p.slug = 'camisa-taino');

-- Variantes S-XL en 6 colores; 2XL solo 1 en negro, blanco y gris carbón
insert into public.product_variants (product_id, color, size, price_cents, inventory, allow_preorder)
select p.id, v.color, v.size, 4000, v.inventory, true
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
  and not exists (
    select 1 from public.product_variants pv
    where pv.product_id = p.id and pv.color = v.color and pv.size = v.size
  );

update public.product_variants pv
set price_cents = 4000, allow_preorder = true
from public.products p
where pv.product_id = p.id and p.slug = 'camisa-taino';

-- Storage: buckets de imágenes exactas
insert into storage.buckets (id, name, public) values
  ('brand-assets', 'brand-assets', true),
  ('product-media', 'product-media', true),
  ('post-media', 'post-media', true)
on conflict (id) do nothing;

drop policy if exists "stalker media public read" on storage.objects;
create policy "stalker media public read" on storage.objects for select
  using (bucket_id in ('brand-assets', 'product-media', 'post-media', 'product-images'));
drop policy if exists "stalker media admin write" on storage.objects;
create policy "stalker media admin write" on storage.objects for insert
  with check (bucket_id in ('brand-assets', 'product-media', 'post-media', 'product-images') and public.is_admin());
drop policy if exists "stalker media admin update" on storage.objects;
create policy "stalker media admin update" on storage.objects for update
  using (bucket_id in ('brand-assets', 'product-media', 'post-media', 'product-images') and public.is_admin());
drop policy if exists "stalker media admin delete" on storage.objects;
create policy "stalker media admin delete" on storage.objects for delete
  using (bucket_id in ('brand-assets', 'product-media', 'post-media', 'product-images') and public.is_admin());
