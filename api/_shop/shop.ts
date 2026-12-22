import { type CatalogSource, type Location, type Product } from './catalog.js';
import { type MirzaClient, type MirzaInvoice, MirzaRejected } from './mirza.js';
import { RateLimiter } from './rate-limiter.js';
import { readSession, signSession, tag } from './session.js';
import type { Order, Store } from './store.js';
import { readInitData } from './telegram.js';
import type { ZarinpalClient } from './zarinpal.js';

const MINUTE = 60_000;
// Per IP address. Iranian mobile networks put many customers behind one address.
const MAX_ORDERS_PER_10_MINUTES = 30;
const MAX_LOGINS_PER_10_MINUTES = 30;
const MAX_CODES_PER_HOUR = 5;
const MAX_CODE_ATTEMPTS = 5;
const CODE_LIFETIME = 10 * MINUTE;
const SESSION_LIFETIME = 30 * 24 * 60 * MINUTE;
/** After this long, a request that was creating a service is taken for dead. */
const FULFILMENT_TIMEOUT = 3 * MINUTE;
const MAX_FULFILMENT_ATTEMPTS = 5;
/** After this long, a request that was moving a service to another account is taken for dead. */
const MOVE_TIMEOUT = MINUTE;
const RENEWABLE = ['active', 'end_of_time', 'end_of_volume', 'sendedwarn', 'send_on_hold'];

export type ErrorCode =
  | 'bad_request'
  | 'not_found'
  | 'login_required'
  | 'login_failed'
  | 'rate_limited'
  | 'contact_required'
  | 'telegram_required'
  | 'not_available'
  | 'payment_unavailable'
  | 'not_renewable'
  | 'bot_start_required'
  | 'telegram_unverified'
  | 'already_connected'
  | 'preview_only'
  | 'upstream';

export class ShopError extends Error {
  constructor(readonly code: ErrorCode, readonly status = 400) {
    super(code);
  }
}

export interface ShopConfig {
  siteUrl: string;
  /** Telegram id of the bot account that holds services bought without Telegram. */
  guestChatId: string | null;
  /** Telegram id that is told about sales and problems. */
  adminChatId: string | null;
  /** The Mini App that connects a service to the Telegram account that opens it. */
  miniApp: { botId: string; url: string; publicKey?: string } | null;
  /** Signs customer sessions. */
  secret: string;
}

type Input = Record<string, unknown>;

function text(input: Input, key: string, max = 200): string {
  const value = input[key];
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw new ShopError('bad_request');
  return value.trim();
}

export async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Mobile number or email as customers type it, with Persian digits and spaces, in one form. */
function readContact(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 100) return null;
  const contact = value.trim()
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) return contact;
  const phone = contact.replace(/[\s()-]/g, '');
  return /^\+?\d{10,15}$/.test(phone) ? phone : null;
}

function randomToken(): string {
  return [...crypto.getRandomValues(new Uint8Array(32))].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function randomCode(): string {
  // 4_294_000_000 is a multiple of a million, so every code is equally likely.
  const buffer = new Uint32Array(1);
  do crypto.getRandomValues(buffer); while (buffer[0] >= 4_294_000_000);
  return String(buffer[0] % 1_000_000).padStart(6, '0');
}

function renewalLocation(invoice: MirzaInvoice, locations: Location[]): Location | null {
  if (!RENEWABLE.includes(invoice.Status)) return null;
  return locations.find((location) => location.name === invoice.Service_location && location.renewable) ?? null;
}

function serviceView(invoice: MirzaInvoice, locations: Location[]) {
  const data = invoice.user_data;
  // The bot answers "Unsuccessful" here when it can't reach the VPN panel.
  const live = data && data.status !== 'Unsuccessful' ? data : null;
  return {
    username: invoice.username,
    productName: invoice.name_product,
    location: invoice.Service_location,
    /** Where to pick renewal products from, or null when it can't be renewed here. */
    renewalLocationCode: renewalLocation(invoice, locations)?.code ?? null,
    live: live && {
      status: live.status ?? null,
      limitBytes: live.data_limit ?? null,
      usedBytes: live.used_traffic ?? null,
      expiresAt: live.expire ? new Date(live.expire * 1000).toISOString() : null,
      subscriptionUrl: live.subscription_url || null,
      links: live.links ?? [],
    },
  };
}

export class Shop {
  private readonly orderLimit = new RateLimiter(MAX_ORDERS_PER_10_MINUTES, 10 * MINUTE);
  private readonly loginLimit = new RateLimiter(MAX_LOGINS_PER_10_MINUTES, 10 * MINUTE);

  constructor(
    private readonly mirza: MirzaClient,
    private readonly zarinpal: ZarinpalClient,
    private readonly store: Store,
    private readonly catalog: CatalogSource,
    private readonly config: ShopConfig,
  ) {}

  async handle(input: Input, ip: string): Promise<unknown> {
    switch (input.action) {
      case 'catalog':
        return { ...(await this.catalog.get()), guestAllowed: this.config.guestChatId !== null };
      case 'login_request':
        return await this.requestLogin(text(input, 'telegram', 64), ip);
      case 'login_verify':
        return await this.verifyLogin(text(input, 'challenge'), text(input, 'code', 10));
      case 'my_services':
        return await this.myServices(this.chatIdOf(input));
      case 'service':
        return serviceView(
          await this.ownInvoice(this.chatIdOf(input), text(input, 'invoiceId')),
          (await this.catalog.get()).locations,
        );
      case 'buy':
        return await this.buy(input, ip);
      case 'renew':
        return await this.renew(input, ip);
      case 'connect':
        return await this.connect(input);
      case 'order':
        return await this.orderStatus(text(input, 'orderToken'));
      default:
        throw new ShopError('bad_request');
    }
  }

  // ---- Telegram login: the bot sends a code to the customer's chat ----

  private async requestLogin(telegram: string, ip: string) {
    if (!this.loginLimit.allow(ip)) throw new ShopError('rate_limited', 429);
    const name = telegram.replace(/^(https?:\/\/)?t\.me\//i, '').replace(/^@/, '');
    let user;
    if (/^\d{4,15}$/.test(name)) user = await this.mirza.userById(name);
    else if (/^[a-z]\w{3,31}$/i.test(name)) user = await this.mirza.userByUsername(name);
    else throw new ShopError('bad_request');

    // Unknown accounts get the same answers and limits, so that this can't be used
    // to find out who is a customer.
    const known = user !== null && user.User_Status !== 'block';
    const chatId = known ? String(user!.user_id) : `unknown:${name.toLowerCase()}`;
    const key = tag(this.config.secret, `login:${chatId}`);
    const now = Date.now();
    const previous = await this.store.login(key);
    const sent = (previous?.sent ?? []).filter((at) => at > now - 60 * MINUTE);
    if (sent.some((at) => at > now - MINUTE) || sent.length >= MAX_CODES_PER_HOUR) {
      throw new ShopError('rate_limited', 429);
    }

    const challenge = `${key}.${randomToken()}`;
    const code = randomCode();
    const saved = await this.store.saveLogin(key, {
      chat_id: chatId,
      code_hash: await sha256(`${challenge}:${code}`),
      attempts: 0,
      expires_at: now + CODE_LIFETIME,
      sent: [...sent, now],
      etag: previous?.etag ?? null,
    });
    // Another request for the same account was faster.
    if (!saved) throw new ShopError('rate_limited', 429);
    if (!known) return { challenge };
    await this.mirza.sendMessage(
      chatId,
      `کد ورود شما به سایت شبکه بدون مرز: ${code}\nاین کد ۱۰ دقیقه اعتبار دارد. اگر شما آن را نخواسته‌اید، این پیام را نادیده بگیرید و کد را به کسی ندهید.`,
    );
    return { challenge };
  }

  private async verifyLogin(challenge: string, code: string) {
    const key = /^([0-9a-f]{64})\.[0-9a-f]{64}$/.exec(challenge)?.[1];
    const login = key ? await this.store.login(key) : null;
    if (!key || !login?.code_hash || login.attempts >= MAX_CODE_ATTEMPTS || login.expires_at < Date.now()) {
      throw new ShopError('login_failed');
    }
    const correct = login.code_hash === await sha256(`${challenge}:${code}`);
    // Counted before answering, and only once per read, so parallel guesses can't share a try.
    const saved = await this.store.saveLogin(key, {
      ...login,
      attempts: login.attempts + 1,
      code_hash: correct ? null : login.code_hash,
    });
    if (!correct || !saved) throw new ShopError('login_failed');
    return { session: signSession(this.config.secret, login.chat_id, Date.now() + SESSION_LIFETIME) };
  }

  private chatIdOf(input: Input): string {
    const chatId = readSession(this.config.secret, text(input, 'session'));
    if (!chatId) throw new ShopError('login_required', 401);
    return chatId;
  }

  // ---- Services ----

  private async myServices(chatId: string) {
    const invoices = await this.mirza.invoicesOf(chatId);
    return {
      services: invoices.filter((row) => RENEWABLE.includes(row.Status)).map((row) => ({
        invoiceId: row.id,
        username: row.username,
        productName: row.name_product,
        location: row.Service_location,
        ended: ['end_of_time', 'end_of_volume'].includes(row.Status),
      })),
    };
  }

  private async ownInvoice(chatId: string, invoiceId: string): Promise<MirzaInvoice> {
    let invoice;
    try {
      invoice = await this.mirza.invoice(invoiceId);
    } catch (error) {
      if (error instanceof MirzaRejected) throw new ShopError('not_found', 404);
      throw error;
    }
    if (String(invoice.id_user) !== chatId) throw new ShopError('not_found', 404);
    return invoice;
  }

  // ---- Orders ----

  private async buy(input: Input, ip: string) {
    const linked = Boolean(input.session);
    const chatId = linked ? this.chatIdOf(input) : this.config.guestChatId;
    if (!chatId) throw new ShopError('telegram_required');
    const contact = readContact(input.contact);
    if (!linked && !contact) throw new ShopError('contact_required');

    const { product, location } = await this.choose(input, text(input, 'locationCode'));
    const id = crypto.randomUUID();
    return await this.startPayment({
      id,
      kind: 'new',
      chat_id: chatId,
      linked_telegram: linked,
      contact,
      // Derived from the order, so that a retry finds the service instead of making a second one.
      service_username: `bn${id.replaceAll('-', '').slice(0, 14)}`,
      invoice_id: null,
    }, product, location, ip);
  }

  private async renew(input: Input, ip: string) {
    let chatId: string;
    let invoice: MirzaInvoice;
    let linked = true;
    let contact: string | null = null;
    if (input.orderToken) {
      // Whoever holds the private order link may renew the service it created.
      const previous = await this.findOrder(text(input, 'orderToken'));
      const current = previous.status === 'done' ? await this.invoiceOf(previous) : null;
      if (!current) throw new ShopError('not_renewable');
      invoice = current;
      chatId = String(invoice.id_user);
      linked = chatId !== this.config.guestChatId;
      contact = previous.contact;
    } else {
      chatId = this.chatIdOf(input);
      invoice = await this.ownInvoice(chatId, text(input, 'invoiceId'));
    }
    const panel = renewalLocation(invoice, (await this.catalog.get()).locations);
    if (!panel) throw new ShopError('not_renewable');
    const { product, location } = await this.choose(input, panel.code);
    return await this.startPayment({
      id: crypto.randomUUID(),
      kind: 'renewal',
      chat_id: chatId,
      linked_telegram: linked,
      contact,
      service_username: invoice.username,
      invoice_id: invoice.id_invoice,
    }, product, location, ip);
  }

  private async choose(input: Input, locationCode: string) {
    const code = text(input, 'productCode');
    const { products, locations } = await this.catalog.get();
    const product = products.find((item) => item.code === code && item.locations.includes(locationCode));
    const location = locations.find((item) => item.code === locationCode);
    if (!product || !location) throw new ShopError('not_available');
    return { product, location };
  }

  private async startPayment(
    base: Pick<Order, 'id' | 'kind' | 'chat_id' | 'linked_telegram' | 'contact' | 'service_username' | 'invoice_id'>,
    product: Product,
    location: Location,
    ip: string,
  ) {
    if (!this.orderLimit.allow(ip)) throw new ShopError('rate_limited', 429);

    const orderToken = randomToken();
    let payment;
    try {
      payment = await this.zarinpal.request(
        product.priceToman,
        base.kind === 'new' ? `خرید ${product.name}` : `تمدید ${base.service_username}`,
        `${this.config.siteUrl}/shop/order/${orderToken}`,
      );
    } catch (error) {
      console.error('payment not started:', (error as Error).message);
      throw new ShopError('payment_unavailable', 503);
    }
    await this.store.insertOrder({
      ...base,
      token_hash: await sha256(orderToken),
      status: 'pending',
      product_code: product.code,
      product_name: product.name,
      volume_gb: product.volumeGb,
      days: product.days,
      price_toman: product.priceToman,
      panel_code: location.code,
      panel_name: location.name,
      authority: payment.authority,
    });
    return { payUrl: payment.payUrl, orderToken };
  }

  private async findOrder(orderToken: string): Promise<Order> {
    const order = await this.store.orderByToken(await sha256(orderToken));
    if (!order) throw new ShopError('not_found', 404);
    return order;
  }

  /** Moves the order as far as it can go, then reports where it stands. */
  private async orderStatus(orderToken: string) {
    let order = await this.findOrder(orderToken);
    if (order.status === 'pending') order = await this.confirmPayment(order);
    if (order.status === 'fulfilling') order = await this.recover(order, orderToken);
    if (order.status === 'paid') order = await this.fulfil(order, orderToken);

    let service = null;
    let telegram = null;
    if (order.status === 'done') {
      try {
        if (order.move_to && Date.now() - order.updated_at > MOVE_TIMEOUT) order = await this.moveService(order, order.move_to);
        const invoice = await this.invoiceOf(order);
        if (invoice) {
          service = serviceView(invoice, (await this.catalog.get()).locations);
          telegram = {
            connected: String(invoice.id_user) !== this.config.guestChatId,
            connectUrl: this.config.miniApp && `${this.config.miniApp.url}?startapp=${orderToken}`,
          };
        }
      } catch (error) {
        console.error('order view:', (error as Error).message);
      }
    }
    return {
      status: order.status,
      kind: order.kind,
      productName: order.product_name,
      volumeGb: order.volume_gb,
      days: order.days,
      priceToman: order.price_toman,
      location: order.panel_name,
      reference: order.ref_id,
      orderNumber: order.id.slice(0, 8),
      service,
      telegram,
    };
  }

  /** The result is saved together with the claim in fulfil(), which spares a write. */
  private async confirmPayment(order: Order): Promise<Order> {
    const payment = await this.zarinpal.verify(order.authority, order.price_toman);
    return payment ? { ...order, status: 'paid', ref_id: payment.refId } : order;
  }

  private async recover(order: Order, orderToken: string): Promise<Order> {
    if (Date.now() - order.updated_at < FULFILMENT_TIMEOUT) return order;
    if (order.kind === 'new') return await this.change(order, { status: 'paid' });
    // Extending twice would give away a second period, so a person has to look.
    const changed = await this.change(order, { status: 'needs_review', last_error: 'renewal was interrupted' });
    if (changed.status === 'needs_review') await this.tellAdmin(changed, orderToken);
    return changed;
  }

  private async fulfil(order: Order, orderToken: string): Promise<Order> {
    const claimed = await this.store.changeOrder(order, { status: 'fulfilling', attempts: order.attempts + 1 });
    // Another request is already on it.
    if (!claimed) return await this.reload(order);

    let invoiceId: string;
    try {
      invoiceId = claimed.kind === 'new' ? await this.createService(claimed) : await this.extendService(claimed);
    } catch (error) {
      const message = (error as Error).message;
      console.error(`order ${claimed.id}:`, message);
      const retry = claimed.kind === 'new' && claimed.attempts < MAX_FULFILMENT_ATTEMPTS;
      const failed = await this.change(claimed, { status: retry ? 'paid' : 'needs_review', last_error: message });
      if (claimed.attempts === 1 || !retry) await this.tellAdmin(failed, orderToken);
      return failed;
    }
    const done = await this.change(claimed, { status: 'done', invoice_id: invoiceId, last_error: null });
    await this.tellAdmin(done, orderToken);
    if (done.linked_telegram) {
      const what = done.kind === 'new' ? 'خرید' : 'تمدید';
      await this.tell(
        done.chat_id,
        `✅ ${what} شما از سایت انجام شد.\nسرویس: ${done.service_username}\nجزئیات و لینک اتصال:\n${this.config.siteUrl}/shop/order/${orderToken}`,
      );
    }
    return done;
  }

  private async createService(order: Order): Promise<string> {
    let rejected: MirzaRejected | null = null;
    try {
      await this.mirza.addInvoice(order.chat_id, order.service_username, order.product_code, order.panel_code);
    } catch (error) {
      // Refused also when an earlier try did create it; the lookup below tells.
      if (!(error instanceof MirzaRejected)) throw error;
      rejected = error;
    }
    const invoice = await this.mirza.invoiceByServiceUsername(order.service_username);
    if (!invoice) throw rejected ?? new Error('service not found after creation');
    return invoice.id;
  }

  private async extendService(order: Order): Promise<string> {
    const invoice = await this.invoiceOf(order);
    if (!invoice) throw new Error('service not found');
    await this.mirza.extendInvoice(invoice.id_invoice, order.volume_gb, order.days);
    return invoice.id_invoice;
  }

  /** The order's service. Moving it to another Telegram account gives it a new invoice. */
  private async invoiceOf(order: Order): Promise<MirzaInvoice | null> {
    try {
      if (order.invoice_id) return await this.mirza.invoice(order.invoice_id);
    } catch (error) {
      if (!(error instanceof MirzaRejected)) throw error;
    }
    const row = await this.mirza.invoiceByServiceUsername(order.service_username);
    return row && await this.mirza.invoice(row.id);
  }

  // ---- Connecting a service bought without Telegram to the customer's account ----

  /**
   * Takes either what Telegram gave the Mini App, or an order link and a login.
   * The Mini App also gets a session; opened without an order it only logs the person in.
   */
  private async connect(input: Input) {
    let orderToken: string;
    let chatId: string;
    let session: string | null = null;
    if (input.initData) {
      const { miniApp } = this.config;
      const launch = miniApp && readInitData(text(input, 'initData', 8192), miniApp.botId, miniApp.publicKey);
      if (!launch) throw new ShopError('telegram_unverified');
      orderToken = launch.startParam;
      chatId = launch.userId;
      session = signSession(this.config.secret, chatId, Date.now() + SESSION_LIFETIME);
    } else {
      orderToken = text(input, 'orderToken');
      chatId = this.chatIdOf(input);
    }
    const order = orderToken ? await this.findOrder(orderToken) : null;
    if (order && order.status !== 'done') throw new ShopError('not_found', 404);

    const user = await this.mirza.userById(chatId);
    if (user?.User_Status === 'block') throw new ShopError('not_found', 404);
    if (!user) {
      try {
        await this.mirza.addUser(chatId);
      } catch (error) {
        if (error instanceof MirzaRejected) throw new ShopError('bot_start_required');
        throw error;
      }
    }
    if (!order) return { serviceName: null, session };
    if (order.move_to && Date.now() - order.updated_at < MOVE_TIMEOUT) throw new ShopError('upstream', 503);
    const before = order.invoice_id;
    const moved = await this.moveService(order, order.move_to ?? chatId);
    if (moved.chat_id !== chatId) throw new ShopError('already_connected');
    if (moved.invoice_id !== before) {
      await this.tell(
        chatId,
        `✅ سرویس ${moved.service_username} به حساب شما وصل شد.\nاز این به بعد هشدارهای پایان حجم و زمان همین‌جا می‌آید و می‌توانید سرویس را از بخش سرویس‌های من در ربات مدیریت کنید.`,
      );
    }
    return { serviceName: moved.service_username, session };
  }

  /**
   * The bot's API can't change who owns a service. So the bot forgets the service and is
   * told to add it again for the new owner, which keeps the VPN account and its usage.
   * `move_to` stays on the order in between, so that a later request can finish the job.
   */
  private async moveService(order: Order, chatId: string): Promise<Order> {
    const row = await this.mirza.invoiceByServiceUsername(order.service_username);
    const owner = row && String(row.id_user);
    if (row && owner !== this.config.guestChatId) {
      return await this.change(order, { chat_id: owner!, linked_telegram: true, invoice_id: row.id, move_to: null });
    }
    if (!row && !order.move_to) throw new ShopError('not_found', 404);
    if (row) {
      // Adding a service that is gone from the panel would create a fresh one for free.
      const { user_data: data } = await this.mirza.invoice(row.id);
      if (!data?.status || data.status === 'Unsuccessful') throw new ShopError('upstream', 503);
      if (!(await this.mirza.products()).some((product) => product.code_product === order.product_code)) {
        throw new Error(`product ${order.product_code} is gone, so ${order.service_username} can't be moved`);
      }
    }
    const claimed = await this.store.changeOrder(order, { move_to: chatId });
    if (!claimed) throw new ShopError('upstream', 503);
    let moved;
    try {
      if (row) await this.mirza.forgetInvoice(row.id);
      moved = await this.createService({ ...claimed, chat_id: chatId });
    } catch (error) {
      await this.tellAdminText(
        `⚠️ انتقال سرویس به تلگرام مشتری نیمه‌کاره ماند. با باز شدن دوباره‌ی صفحه‌ی سفارش ادامه پیدا می‌کند.\nسرویس: ${claimed.service_username}\nآیدی تلگرام: ${chatId}\nخطا: ${(error as Error).message}`,
      );
      throw error;
    }
    return await this.change(claimed, { chat_id: chatId, linked_telegram: true, invoice_id: moved, move_to: null });
  }

  /** Applies a change; if someone else was faster, returns what they made of the order. */
  private async change(order: Order, patch: Partial<Order>): Promise<Order> {
    return (await this.store.changeOrder(order, patch)) ?? (await this.reload(order));
  }

  private async reload(order: Order): Promise<Order> {
    return (await this.store.orderByToken(order.token_hash)) ?? order;
  }

  private async tellAdmin(order: Order, orderToken: string) {
    const title = order.status === 'done'
      ? (order.kind === 'new' ? '🛒 فروش از سایت' : '🔄 تمدید از سایت')
      : '⚠️ پول این سفارش سایت پرداخت شده ولی سرویس تحویل نشده است';
    await this.tellAdminText(
      [
        title,
        `سفارش: ${order.id.slice(0, 8)}`,
        `سرویس: ${order.service_username}`,
        `محصول: ${order.product_name} (${order.panel_name})`,
        `مبلغ: ${order.price_toman} تومان`,
        `کد پیگیری: ${order.ref_id}`,
        order.contact ? `تماس: ${order.contact}` : '',
        // Without Telegram this link is the customer's only way in, so support must be able to resend it.
        order.linked_telegram
          ? `آیدی تلگرام: ${order.chat_id}`
          : `صفحه سفارش مشتری: ${this.config.siteUrl}/shop/order/${orderToken}`,
        order.status === 'done' ? '' : `خطا: ${order.last_error}`,
      ].filter(Boolean).join('\n'),
    );
  }

  private async tellAdminText(message: string) {
    if (!this.config.adminChatId) return;
    // The bot sends messages as HTML, and Telegram drops one with a stray "<".
    const escaped = message.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    await this.tell(this.config.adminChatId, escaped);
  }

  /** Messages are a courtesy: a failed one must not fail the order. */
  private async tell(chatId: string, message: string) {
    try {
      await this.mirza.sendMessage(chatId, message);
    } catch (error) {
      console.error('message not sent:', (error as Error).message);
    }
  }
}
