# STALKER App

Plataforma propia de John D. Colon Hernández para vender y lanzar modelos de todas sus marcas. No usa Shopify.

## Estado actual

Primera base funcional creada el 2026-12-12:

- App nativa con React Native + Expo para iPhone y Android desde un solo código.
- Catálogo por marcas: Stalker Clothing, Heartless Goat, SJ KeepMo y STAY.
- Buscador y filtros por marca.
- Página de producto con colores, tallas, precio y estado de lanzamiento.
- Carrito.
- Panel inicial para añadir modelos.
- Feed social tipo Instagram con historias por marca, publicaciones, likes, guardar, seguir marcas y enlace directo al modelo.
- Comentarios funcionando en cada publicación: ver, publicar, responder, dar like y borrar comentarios propios; API con listar, crear, like y borrar comentarios.
- Perfil de cada marca al tocar su historia, foto o nombre: publicaciones en cuadrícula, modelos de la marca y botón de seguir. La pestaña Perfil muestra las publicaciones de las marcas y las publicaciones guardadas.
- API inicial en `server.mjs` con productos, órdenes y publicaciones del feed.
- Configuración inicial para builds de iOS y Android con EAS.
- Inventario por variante para la Camisa Taíno en 2XL: solo 1 unidad en negro, 1 en blanco y 1 en gris carbón; sin 2XL en azul marino, crema ni verde olivo. La app bloquea esas combinaciones y el servidor rechaza órdenes que pasen de ese límite. Cantidades del resto de colores/tallas pendientes de confirmar con Annie Zhang.

## Arquitectura de producción

```text
App iPhone + App Android (React Native / Expo)
                |
                v
API propia (api.tudominio.com)
                |
      +---------+----------+
      |                    |
Base de datos Postgres   Almacenamiento de fotos/videos
      |
      +-- usuarios y cuentas
      +-- marcas, colecciones y modelos
      +-- variantes: color, talla e inventario
      +-- carritos y órdenes
      +-- lanzamientos y notificaciones
      +-- feed social: posts, likes, comentarios, guardados y seguidores

Pagos: Stripe + Apple Pay + Google Pay
Dominio: tudominio.com / api.tudominio.com / admin.tudominio.com
Panel admin: añadir modelos, fotos, precios, inventario, fechas y estados
```

## Lo que falta para vender de verdad

1. Escoger y comprar el dominio oficial.
2. Crear cuentas a nombre de John o de su compañía: Apple Developer, Google Play Console, Expo, hosting/base de datos y Stripe.
3. Mover la API y la base de datos a producción con HTTPS, backups y monitoreo.
4. Conectar Stripe Payment Sheet, Apple Pay y Google Pay.
5. Añadir cuentas de clientes, direcciones, órdenes, tracking, devoluciones y correos/notificaciones.
6. Añadir panel admin seguro con login y subida de fotos/videos.
7. Preparar privacidad, términos, política de envío/devolución y fichas de App Store/Google Play.
8. Probar en iPhone y Android reales, corregir, enviar a revisión y publicar.

## Costos conocidos

- Apple Developer: $99 por año.
- Google Play Console: $25 una sola vez.
- Expo: plan gratis para empezar; Starter $19/mes si se necesita más capacidad.
- Servidor/base de datos inicial: aproximadamente $25-$45/mes en planes pagos pequeños, antes de uso adicional.
- Stripe: 2.9% + $0.30 por transacción exitosa con tarjeta doméstica en EE. UU.
- Dominio: depende del nombre y la extensión.

## Comandos

API local:

```bash
cd ~/workspace/stalker-app
npm start
```

App móvil:

```bash
cd ~/workspace/stalker-app/mobile
npm start
```

Verificación de tipos:

```bash
cd ~/workspace/stalker-app/mobile
npx tsc --noEmit
```
