import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.0';
import { CatalogSource } from './catalog.ts';
import { MirzaClient } from './mirza.ts';
import { Shop, ShopError } from './shop.ts';
import { SupabaseStore } from './store.ts';
import { ZarinpalClient } from './zarinpal.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function secret(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

function createShop(): Shop {
  const mirza = new MirzaClient(secret('MIRZA_API_URL'), secret('MIRZA_API_TOKEN'));
  return new Shop(
    mirza,
    new ZarinpalClient(secret('ZARINPAL_MERCHANT_ID'), Deno.env.get('ZARINPAL_BASE_URL') || undefined),
    new SupabaseStore(createClient(secret('SUPABASE_URL'), secret('SUPABASE_SERVICE_ROLE_KEY'))),
    new CatalogSource(mirza),
    {
      siteUrl: secret('SHOP_SITE_URL').replace(/\/+$/, ''),
      guestChatId: Deno.env.get('SHOP_GUEST_CHAT_ID') || null,
      adminChatId: Deno.env.get('SHOP_ADMIN_CHAT_ID') || null,
    },
  );
}

let shop: Shop | null = null;

function reply(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return reply({ error: 'bad_request' }, 405);
  try {
    const input = await req.json().catch(() => null);
    if (!input || typeof input !== 'object') throw new ShopError('bad_request');
    shop ??= createShop();
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
    return reply(await shop.handle(input, ip));
  } catch (error) {
    if (error instanceof ShopError) return reply({ error: error.code }, error.status);
    console.error('shop:', error);
    return reply({ error: 'upstream' }, 502);
  }
});
