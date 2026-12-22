-- STALKER App - esquema inicial de producción (Postgres)

create table users (
  id uuid primary key,
  email text unique not null,
  password_hash text,
  display_name text,
  role text not null default 'customer',
  created_at timestamptz not null default now()
);

create table brands (
  id uuid primary key,
  name text unique not null,
  slug text unique not null,
  logo_url text,
  description text,
  created_at timestamptz not null default now()
);

create table collections (
  id uuid primary key,
  brand_id uuid not null references brands(id),
  name text not null,
  slug text not null,
  launch_at timestamptz,
  created_at timestamptz not null default now(),
  unique (brand_id, slug)
);

create table products (
  id uuid primary key,
  brand_id uuid not null references brands(id),
  collection_id uuid references collections(id),
  name text not null,
  slug text unique not null,
  description text,
  base_price_cents integer,
  currency text not null default 'USD',
  status text not null default 'coming_soon',
  launch_at timestamptz,
  preorder_delivery_estimate text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table product_media (
  id uuid primary key,
  product_id uuid not null references products(id) on delete cascade,
  url text not null,
  media_type text not null default 'image',
  sort_order integer not null default 0
);

create table product_variants (
  id uuid primary key,
  product_id uuid not null references products(id) on delete cascade,
  sku text unique,
  color text,
  size text,
  price_cents integer,
  inventory integer not null default 0,
  allow_preorder boolean not null default false,
  created_at timestamptz not null default now()
);

create table orders (
  id uuid primary key,
  user_id uuid references users(id),
  status text not null default 'pending_payment',
  subtotal_cents integer not null,
  tax_cents integer not null default 0,
  shipping_cents integer not null default 0,
  total_cents integer not null,
  currency text not null default 'USD',
  stripe_payment_intent_id text,
  shipping_name text,
  shipping_address jsonb,
  tracking_number text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table order_items (
  id uuid primary key,
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid not null references products(id),
  variant_id uuid references product_variants(id),
  product_name text not null,
  brand_name text not null,
  color text,
  size text,
  unit_price_cents integer not null,
  quantity integer not null default 1
);

create table launch_notifications (
  id uuid primary key,
  user_id uuid references users(id),
  product_id uuid not null references products(id) on delete cascade,
  email text,
  push_token text,
  created_at timestamptz not null default now()
);


create table posts (
  id uuid primary key,
  author_id uuid references users(id),
  brand_id uuid references brands(id),
  product_id uuid references products(id),
  caption text,
  created_at timestamptz not null default now()
);

create table post_media (
  id uuid primary key,
  post_id uuid not null references posts(id) on delete cascade,
  url text not null,
  media_type text not null default 'image',
  sort_order integer not null default 0
);

create table post_likes (
  post_id uuid not null references posts(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table post_comments (
  id uuid primary key,
  post_id uuid not null references posts(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table follows (
  follower_id uuid not null references users(id) on delete cascade,
  followed_brand_id uuid references brands(id) on delete cascade,
  followed_user_id uuid references users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table saved_posts (
  post_id uuid not null references posts(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
