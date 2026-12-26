-- STALKER App · Permisos de lectura pública y datos faltantes (2026-12-26)
-- La app usa la llave publicable (rol anon) para leer catálogo y feed.

grant usage on schema public to anon, authenticated;
grant select on public.brands, public.collections, public.products,
  public.product_media, public.product_variants, public.posts,
  public.post_media, public.post_likes, public.post_comments,
  public.comment_likes, public.post_comment_counts
  to anon, authenticated;
grant select, insert, update, delete on public.post_comments,
  public.post_likes, public.comment_likes, public.follows,
  public.saved_posts, public.launch_notifications
  to authenticated;
grant select on public.profiles to authenticated;

-- Marcas de la app (sin duplicar por slug)
insert into public.brands (name, slug, handle, description)
select v.name, v.slug, v.handle, v.description
from (values
  ('Stalker Clothing', 'stalker-clothing', '@stalker_clothing_and_desing', 'Identidad, historia y flow humilde.'),
  ('Heartless Goat', 'heartless-goat', '@heartlessgoat', 'Premium streetwear.'),
  ('SJ KeepMo', 'sj-keepmo', '@sjkeepmo', 'KeepMoving the world one step at a time.'),
  ('STAY', 'stay', '@stay', 'Próximos lanzamientos.')
) as v(name, slug, handle, description)
where not exists (select 1 from public.brands b where b.slug = v.slug);

-- Variantes Camisa Taíno $40: S-XL en 6 colores; 2XL solo 1 en negro, blanco y gris carbón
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

update public.products
set base_price_cents = 4000, status = 'preorder',
    preorder_delivery_estimate = 'febrero de 2027'
where slug = 'camisa-taino';
