import { BlobFiles } from './_shop/blob-files.js';
import { CatalogSource } from './_shop/catalog.js';
import { MirzaClient } from './_shop/mirza.js';
import { tag } from './_shop/session.js';
import { Shop, ShopError } from './_shop/shop.js';
import { FileStore } from './_shop/store.js';
import { ZarinpalClient } from './_shop/zarinpal.js';

function setting(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

function createShop(): Shop {
  const token = setting('MIRZA_API_TOKEN');
  const mirza = new MirzaClient(setting('MIRZA_API_URL'), token);
  const siteUrl = process.env.SHOP_SITE_URL || `https://${setting('VERCEL_PROJECT_PRODUCTION_URL')}`;
  return new Shop(
    mirza,
    new ZarinpalClient(() => setting('ZARINPAL_MERCHANT_ID'), process.env.ZARINPAL_BASE_URL || undefined),
    new FileStore(new BlobFiles()),
    new CatalogSource(mirza),
    {
      siteUrl: siteUrl.replace(/\/+$/, ''),
      guestChatId: process.env.SHOP_GUEST_CHAT_ID || null,
      adminChatId: process.env.SHOP_ADMIN_CHAT_ID || null,
      miniApp: process.env.TELEGRAM_BOT_ID
        ? { botId: process.env.TELEGRAM_BOT_ID, url: process.env.TELEGRAM_MINI_APP_URL || 'https://t.me/getbnbot/bnets' }
        : null,
      // Derived, so there is one secret less to set. A new bot token logs customers out.
      secret: tag(token, 'shop'),
    },
  );
}

let shop: Shop | null = null;

/** Preview deployments don't get the bot's token, so they show the live site's plans and sell nothing. */
// The project's own address, which works whatever bnets.co points at.
const LIVE_API = 'https://bnets-zeta.vercel.app/api/shop';
const isPreview = process.env.VERCEL_ENV === 'preview' && !process.env.MIRZA_API_TOKEN;

async function handlePreview(input: { action?: unknown }): Promise<Response> {
  if (input.action !== 'catalog') throw new ShopError('preview_only');
  const live = await fetch(LIVE_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'catalog' }),
  });
  return reply(await live.json(), live.status);
}

function reply(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request): Promise<Response> {
  const input = await request.json().catch(() => null);
  try {
    if (!input || typeof input !== 'object') throw new ShopError('bad_request');
    if (isPreview) return await handlePreview(input);
    shop ??= createShop();
    return reply(await shop.handle(input, request.headers.get('x-real-ip') ?? 'unknown'));
  } catch (error) {
    if (error instanceof ShopError) {
      // The Mini App only runs inside Telegram, so this is the one trace of why it failed.
      if (input?.action === 'connect') console.warn('connect refused:', error.code);
      return reply({ error: error.code }, error.status);
    }
    console.error('shop:', error);
    return reply({ error: 'upstream' }, 502);
  }
}
