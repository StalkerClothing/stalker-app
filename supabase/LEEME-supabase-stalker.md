# Tu servidor propio ya tiene base: Supabase para STALKER

Preparado el 18 de diciembre de 2026.

## Lo que vi anoche

Entre las 12:56 y las 2:09 de la madrugada (hora central) quedó creado:

- GitHub como **StalkerClothing**, entrando con la cuenta de Google de Stalker.
- **Supabase**, con la organización **Stalker Clothing And Desing**.
- **ChatGPT autorizado** en esa organización, con permiso de leer y escribir base de datos, funciones y proyectos.

Si fuiste tú, perfecto: ese es el servidor propio que habíamos dejado para después, y ya diste el primer paso. Si no fuiste tú, hay que revocar ese acceso hoy mismo.

Ojo con el permiso de ChatGPT: es amplio. Sirve pa' que te ayude a montar, pero no le des nunca la clave `service_role` ni la contraseña de la base de datos por chat, ni a ChatGPT ni a mí.

## Por qué no usar el esquema viejo tal cual

El esquema que teníamos guardado (`docs/schema.sql`) era de antes de Supabase:

1. Guardaba contraseñas en una tabla propia. En Supabase eso lo hace Auth; guardarlas nosotros sería un riesgo.
2. No tenía seguridad por filas (RLS). Sin RLS, las tablas quedan expuestas por la API pública.
3. Le faltaba lo que pediste anoche: respuestas a comentarios y like a comentarios. Los comentarios se hubieran quedado locales otra vez.

## Lo que te preparé

`01-stalker-supabase.sql` — se pega completo en **Supabase > SQL Editor** y se corre una vez. Trae:

- Perfiles ligados a Supabase Auth, con un solo admin: tú.
- Tus 4 marcas ya sembradas: Stalker Clothing, Heartless Goat, SJ KeepMo y STAY.
- La **Camisa Taíno en preventa**: $40 más tax, S a XL en los 6 colores, y tu regla de 2XL metida en la base — solo 1 en negro, 1 en blanco y 1 en gris carbón; sin 2XL en azul marino, crema ni verde olivo.
- Feed completo: posts, likes, comentarios con respuesta y like, seguir marcas y guardadas, con conteo vivo de comentarios.
- Órdenes privadas: cada cliente ve solo las suyas. Crear órdenes queda pa' cuando conectemos el checkout seguro con Stripe.
- Seguridad por filas en todo: el público lee catálogo y feed; cada usuario escribe solo lo suyo; solo tú, como admin, escribes marcas, modelos e inventario.
- Tres espacios pa' tus imágenes exactas y completas, sin recorte: `brand-assets`, `product-media` y `post-media`.

## El paso que falta, en orden

1. Correr el SQL en tu proyecto de Supabase (tú, o ChatGPT con el permiso que ya le diste — pero con este archivo, no con el esquema viejo).
2. Marcarte admin: en Table Editor > `profiles`, tu fila con `is_admin = true`. Esto se hace después de crear tu usuario en Authentication.
3. Subir tus imágenes exactas a los tres espacios de Storage.
4. Conectar la app: yo adapto el código que ya construimos (tienda, feed, Universo y comentarios) pa' que lea de Supabase en vez de los datos locales. Pa' eso solo necesito la URL del proyecto y la clave pública (`anon` / publishable), que es la que va en la app — nunca la `service_role`.
5. Después: dominio, Stripe y cuentas de Apple/Google pa' publicar.

Nada de esto toca Shopify. La app sigue siendo tuya, con tu servidor.
