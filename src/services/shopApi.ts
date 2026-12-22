// api/shop.ts in this repository. It runs on Vercel and holds the bot's API token.
const API_URL = '/api/shop';

export interface ShopLocation {
  code: string;
  name: string;
  renewable: boolean;
}

export interface ShopProduct {
  code: string;
  name: string;
  category: string | null;
  note: string | null;
  priceToman: number;
  /** 0 means unlimited. */
  volumeGb: number;
  /** 0 means unlimited. */
  days: number;
  locations: string[];
}

export interface ShopCatalog {
  locations: ShopLocation[];
  products: ShopProduct[];
  guestAllowed: boolean;
}

export interface ShopServiceSummary {
  invoiceId: string;
  username: string;
  productName: string;
  location: string;
  ended: boolean;
}

export interface ShopServiceDetail {
  username: string;
  productName: string;
  location: string;
  /** Location whose products can renew this service; null when it can't be renewed. */
  renewalLocationCode: string | null;
  /** Null when the VPN server did not answer. */
  live: {
    status: string | null;
    limitBytes: number | null;
    usedBytes: number | null;
    expiresAt: string | null;
    subscriptionUrl: string | null;
    links: string[];
  } | null;
}

export interface ShopOrder {
  status: 'pending' | 'paid' | 'fulfilling' | 'done' | 'needs_review';
  kind: 'new' | 'renewal';
  productName: string;
  volumeGb: number;
  days: number;
  priceToman: number;
  location: string;
  reference: string | null;
  orderNumber: string;
  service: ShopServiceDetail | null;
  /** Null when the service could not be read. */
  telegram: { connected: boolean; connectUrl: string | null } | null;
}

export interface StartedPayment {
  payUrl: string;
  orderToken: string;
}

export class ShopApiError extends Error {}

async function call<T>(action: string, params: Record<string, unknown> = {}): Promise<T> {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...params }),
  });
  const body = await response.json().catch(() => null);
  if (response.ok && body) return body as T;
  const code = typeof body?.error === 'string' ? body.error : 'upstream';
  if (code === 'login_required') shopSession.clear();
  throw new ShopApiError(code);
}

const SESSION_KEY = 'shop_session';
const ORDERS_KEY = 'shop_orders';
const MAX_SAVED_ORDERS = 10;

export const shopSession = {
  get: () => localStorage.getItem(SESSION_KEY),
  set: (session: string) => localStorage.setItem(SESSION_KEY, session),
  clear: () => localStorage.removeItem(SESSION_KEY),
};

export interface SavedOrder {
  token: string;
  label: string;
  createdAt: string;
}

/** Orders made in this browser, so that customers without Telegram find them again. */
export const savedOrders = {
  list(): SavedOrder[] {
    try {
      const orders = JSON.parse(localStorage.getItem(ORDERS_KEY) ?? '[]');
      return Array.isArray(orders) ? orders : [];
    } catch {
      return [];
    }
  },
  add(token: string, label: string) {
    const orders = [{ token, label, createdAt: new Date().toISOString() }, ...savedOrders.list()];
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders.slice(0, MAX_SAVED_ORDERS)));
  },
};

export const shopApi = {
  catalog: () => call<ShopCatalog>('catalog'),
  requestLogin: (telegram: string) => call<{ challenge: string }>('login_request', { telegram }),
  verifyLogin: (challenge: string, code: string) => call<{ session: string }>('login_verify', { challenge, code }),
  myServices: (session: string) => call<{ services: ShopServiceSummary[] }>('my_services', { session }),
  service: (session: string, invoiceId: string) => call<ShopServiceDetail>('service', { session, invoiceId }),
  order: (orderToken: string) => call<ShopOrder>('order', { orderToken }),
  connect: (proof: { initData: string } | { orderToken: string; session: string }) =>
    call<{ serviceName: string | null; session: string | null }>('connect', proof),
  buy: (order: { productCode: string; locationCode: string; session?: string; contact?: string }) =>
    call<StartedPayment>('buy', order),
  renew: (order: { productCode: string } & ({ orderToken: string } | { session: string; invoiceId: string })) =>
    call<StartedPayment>('renew', order),
};
