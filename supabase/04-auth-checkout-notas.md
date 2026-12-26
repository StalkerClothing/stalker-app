# STALKER · Cuentas y checkout seguro — notas de activación

Preparado el 2026-12-26. La app ya trae: crear cuenta / iniciar sesión /
cerrar sesión con Supabase Auth (correo y contraseña) en la pestaña Perfil,
comentarios guardados en `post_comments` cuando hay sesión y la publicación
es de Supabase, y el botón de pago llamando la Edge Function
`create-checkout`. **Todavía no se cobra dinero real**: falta activar Stripe.

## 1. Supabase Auth — verificar en el panel

Proyecto `stalker-store` → Authentication:

- **Providers → Email**: activado.
- **Confirm email**: decidir si queda activado. Con confirmación activada,
  el cliente crea la cuenta, confirma el correo y luego inicia sesión
  (la app ya muestra ese mensaje). Sin confirmación, entra directo.
- **URL Configuration → Site URL**: la URL pública de la app
  (hoy `https://stalkerclothing.github.io/stalker-app/`; cambiar al dominio
  propio cuando exista) y añadirla también en Redirect URLs.
- Revisar las plantillas de correo (confirmación y recuperación) y, en
  producción, conectar un SMTP propio para que los correos no caigan en spam
  ni tengan el límite del correo gratis de Supabase.
- La tabla `profiles` se llena con el trigger de la migración; el nombre
  que escribe el cliente viaja como `display_name`.

## 2. Edge Function `create-checkout`

Código en `supabase/functions/create-checkout/index.ts`. Valida el JWT del
cliente, lee precios e inventario 2XL en el servidor con la service role
(nunca confía en el precio que manda la app) y crea la sesión de
Stripe Checkout. Sin secretos configurados responde 501 y la app muestra
«Pago en activación» sin cobrar nada.

Despliegue (con Supabase CLI, desde la raíz del repo):

```bash
supabase link --project-ref fmtjvvhbzbtnocudjpqj
supabase functions deploy create-checkout
```

## 3. Secretos requeridos (solo nombres, nunca en el código ni en chat)

Se configuran en Supabase → Edge Functions → Secrets, o con
`supabase secrets set NOMBRE=valor`:

- `STRIPE_SECRET_KEY` — llave secreta de la cuenta Stripe de STALKER LLC.
- `CHECKOUT_SUCCESS_URL` — página de gracias tras pagar.
- `CHECKOUT_CANCEL_URL` — página si el cliente cancela.
- `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` — los inyecta Supabase
  automáticamente en las Edge Functions; verificar que estén presentes.

La llave publicable de Stripe no se necesita para Checkout hospedado.
Apple Pay y Google Pay se activan dentro de Stripe Checkout al verificar
el dominio en Stripe.

## 4. Pendiente (TODO)

- [ ] Cuenta Stripe de STALKER LLC verificada y llaves en modo live.
- [ ] Webhook de Stripe (`checkout.session.completed`) → otra Edge Function
      que cree la orden en `orders`/`order_items`, descuente inventario
      (ojo con la regla 2XL: 1 por color) y envíe el correo de confirmación.
      Secreto adicional: `STRIPE_WEBHOOK_SECRET`.
- [ ] Tax y envío: activar Stripe Tax y tarifas de envío en la sesión.
- [ ] Páginas de éxito/cancelación con el dominio propio.
- [ ] Persistencia de sesión nativa iPhone/Android con AsyncStorage
      (en web ya persiste con el cliente de Supabase).
