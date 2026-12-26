// STALKER · create-checkout (Supabase Edge Function, Deno)
// Crea una sesión de Stripe Checkout validando precios en el servidor.
// Secretos SOLO por variables de entorno de Supabase; nunca en el código:
//   STRIPE_SECRET_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
//   CHECKOUT_SUCCESS_URL, CHECKOUT_CANCEL_URL
import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

type CartItem = { slug: string; color?: string; size?: string; quantity: number };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405);

  const stripeKey = Deno.env.get('STRIPE_SECRET_KEY');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const successUrl = Deno.env.get('CHECKOUT_SUCCESS_URL');
  const cancelUrl = Deno.env.get('CHECKOUT_CANCEL_URL');
  if (!stripeKey || !supabaseUrl || !serviceRoleKey || !successUrl || !cancelUrl) {
    return json({ error: 'Pago en activación: faltan las llaves de Stripe en el servidor.' }, 501);
  }

  const authHeader = req.headers.get('Authorization') || '';
  const supabase = createClient(supabaseUrl, serviceRoleKey);
  const { data: userData, error: userError } = await supabase.auth.getUser(
    authHeader.replace('Bearer ', ''),
  );
  if (userError || !userData.user) return json({ error: 'Inicia sesión primero.' }, 401);

  let items: CartItem[] = [];
  try {
    const body = await req.json();
    items = Array.isArray(body?.items) ? body.items : [];
  } catch {
    return json({ error: 'Carrito inválido.' }, 400);
  }
  if (!items.length) return json({ error: 'El carrito está vacío.' }, 400);

  const lineItems: Record<string, string> = {};
  let index = 0;
  for (const item of items) {
    const quantity = Math.max(1, Math.min(10, Number(item.quantity) || 1));
    const { data: product, error } = await supabase
      .from('products')
      .select('id, name, slug, base_price_cents, currency, status')
      .eq('slug', item.slug)
      .single();
    if (error || !product || product.base_price_cents == null) {
      return json({ error: `Modelo no disponible: ${item.slug}` }, 400);
    }
    if (item.color && item.size) {
      const { data: variant } = await supabase
        .from('product_variants')
        .select('id, inventory, price_cents')
        .eq('product_id', product.id)
        .eq('color', item.color)
        .eq('size', item.size)
        .maybeSingle();
      if (!variant) return json({ error: `Combinación no disponible: ${item.color} ${item.size}` }, 400);
      if (item.size === '2XL' && quantity > Number(variant.inventory || 0)) {
        return json({ error: `Solo queda ${variant.inventory} unidad 2XL en ${item.color}.` }, 400);
      }
    }
    const unitAmount = product.base_price_cents;
    lineItems[`line_items[${index}][price_data][currency]`] = (product.currency || 'USD').toLowerCase();
    lineItems[`line_items[${index}][price_data][unit_amount]`] = String(unitAmount);
    lineItems[`line_items[${index}][price_data][product_data][name]`] =
      `${product.name}${item.color ? ` · ${item.color}` : ''}${item.size ? ` · Talla ${item.size}` : ''}`;
    lineItems[`line_items[${index}][quantity]`] = String(quantity);
    index += 1;
  }

  const form = new URLSearchParams({
    mode: 'payment',
    success_url: successUrl,
    cancel_url: cancelUrl,
    customer_email: userData.user.email || '',
    'metadata[user_id]': userData.user.id,
    'metadata[items]': JSON.stringify(items).slice(0, 450),
    ...lineItems,
  });

  const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${stripeKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form,
  });
  const session = await stripeRes.json();
  if (!stripeRes.ok || !session.url) {
    return json({ error: 'Stripe no pudo crear el pago. Inténtalo otra vez.' }, 502);
  }
  return json({ url: session.url, session_id: session.id });
});
