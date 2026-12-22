// Run with: deno test --allow-net supabase/functions/shop
import assert from 'node:assert/strict';
import { CatalogSource } from './catalog.ts';
import { type MirzaClient, MirzaRejected, MirzaUnreachable } from './mirza.ts';
import { Shop } from './shop.ts';
import type { LoginCode, NewOrder, Order, Store } from './store.ts';
import type { ZarinpalClient } from './zarinpal.ts';

class MemoryStore implements Store {
  orders: Order[] = [];
  codes: (LoginCode & { used: boolean })[] = [];
  sessions: { token_hash: string; chat_id: string }[] = [];

  insertOrder(order: NewOrder) {
    const now = new Date().toISOString();
    this.orders.push({ ...order, version: 0, attempts: 0, ref_id: null, last_error: null, created_at: now, updated_at: now });
    return Promise.resolve();
  }
  orderByToken(hash: string) {
    const order = this.orders.find((item) => item.token_hash === hash);
    return Promise.resolve(order ? { ...order } : null);
  }
  changeOrder(order: Order, patch: Partial<Order>) {
    const stored = this.orders.find((item) => item.id === order.id && item.version === order.version);
    if (!stored) return Promise.resolve(null);
    Object.assign(stored, patch, { version: order.version + 1, updated_at: new Date().toISOString() });
    return Promise.resolve({ ...stored });
  }
  countOrdersFrom(ipHash: string) {
    return Promise.resolve(this.orders.filter((order) => order.ip_hash === ipHash).length);
  }
  insertLoginCode(code: Omit<LoginCode, 'attempts'>) {
    this.codes.push({ ...code, attempts: 0, used: false });
    return Promise.resolve();
  }
  countLoginCodes(chatId: string) {
    return Promise.resolve(this.codes.filter((code) => code.chat_id === chatId).length);
  }
  takeLoginAttempt(id: string, max: number) {
    const code = this.codes.find((item) => item.id === id && !item.used && item.attempts < max);
    if (code) code.attempts++;
    return Promise.resolve(code ?? null);
  }
  useLoginCode(id: string) {
    const code = this.codes.find((item) => item.id === id && !item.used);
    if (code) code.used = true;
    return Promise.resolve(code !== undefined);
  }
  insertSession(session: { token_hash: string; chat_id: string }) {
    this.sessions.push(session);
    return Promise.resolve();
  }
  sessionChatId(hash: string) {
    return Promise.resolve(this.sessions.find((session) => session.token_hash === hash)?.chat_id ?? null);
  }
}

class FakeMirza {
  invoices: { id: string; id_user: string; username: string; Status: string }[] = [];
  messages: { chatId: string; message: string }[] = [];
  extensions = 0;
  addError: Error | null = null;
  extendError: Error | null = null;
  /** The bot created the service but its answer got lost. */
  loseAnswer = false;

  products() {
    const product = { Volume_constraint: '30', Service_time: '30', Location: '/all', category: null, note: null, hide_panel: '{}', one_buy_status: '0', status_product: 'active' };
    return Promise.resolve([
      { ...product, code_product: 'month', name_product: 'Month', price_product: '99000', agent: 'f' },
      { ...product, code_product: 'agent', name_product: 'Agent', price_product: '50000', agent: 'n' },
      { ...product, code_product: 'free', name_product: 'Free', price_product: '0', agent: 'f' },
      { ...product, code_product: 'off', name_product: 'Off', price_product: '99000', agent: 'f', status_product: 'disable' },
      { ...product, code_product: 'hidden', name_product: 'Hidden', price_product: '99000', agent: 'f', hide_panel: '["Germany"]' },
    ]);
  }
  panels() {
    return Promise.resolve([
      { code_panel: 'de', name_panel: 'Germany', status: 'active', type: 'marzban', agent: 'all', password_panel: 'x' },
      { code_panel: 'xx', name_panel: 'Closed', status: 'disabled', type: 'marzban', agent: 'all' },
    ]);
  }
  userById(id: string) {
    return Promise.resolve(id === '1111' ? { user_id: 1111, username: 'dana', User_Status: 'Active' } : null);
  }
  userByUsername() {
    return Promise.resolve(null);
  }
  sendMessage(chatId: string, message: string) {
    this.messages.push({ chatId, message });
    return Promise.resolve();
  }
  addInvoice(chatId: string, username: string) {
    if (this.addError) return Promise.reject(this.addError);
    if (this.invoices.some((invoice) => invoice.username === username)) return Promise.reject(new MirzaRejected('exists'));
    this.invoices.push({ id: `inv${this.invoices.length}`, id_user: chatId, username, Status: 'active' });
    return this.loseAnswer ? Promise.reject(new MirzaUnreachable('timeout')) : Promise.resolve();
  }
  extendInvoice() {
    this.extensions++;
    return this.extendError ? Promise.reject(this.extendError) : Promise.resolve();
  }
  invoiceByServiceUsername(username: string) {
    return Promise.resolve(this.invoices.find((invoice) => invoice.username === username) ?? null);
  }
  invoicesOf(chatId: string) {
    return Promise.resolve(this.invoices.filter((invoice) => invoice.id_user === chatId));
  }
  invoice(id: string) {
    const row = this.invoices.find((invoice) => invoice.id === id);
    if (!row) return Promise.reject(new MirzaRejected('user not found'));
    return Promise.resolve({ ...row, id_invoice: row.id, Service_location: 'Germany', name_product: 'Month' });
  }
}

function setup(guestChatId: string | null = '9999') {
  const mirza = new FakeMirza();
  const store = new MemoryStore();
  const bank = { paid: false, requested: 0 };
  const zarinpal = {
    request: (amount: number) => {
      bank.requested = amount;
      return Promise.resolve({ authority: crypto.randomUUID(), payUrl: 'https://bank' });
    },
    verify: () => Promise.resolve(bank.paid ? { refId: '42' } : null),
  };
  const client = mirza as unknown as MirzaClient;
  const shop = new Shop(client, zarinpal as unknown as ZarinpalClient, store, new CatalogSource(client), {
    siteUrl: 'https://site',
    guestChatId,
    adminChatId: null,
  });
  // deno-lint-ignore no-explicit-any
  const call = (input: Record<string, unknown>): Promise<any> => shop.handle(input, '1.2.3.4');
  const buy = () => call({ action: 'buy', productCode: 'month', locationCode: 'de', contact: 'a@example.com' });
  const login = async () => {
    const { challenge } = await call({ action: 'login_request', telegram: '1111' });
    const code = mirza.messages.at(-1)!.message.match(/\d{6}/)![0];
    return { challenge, code };
  };
  return { mirza, store, bank, call, buy, login };
}

const fails = (code: string) => (error: { code?: string }) => error.code === code;

Deno.test('lists only what a normal customer may buy, without panel secrets', async () => {
  const { call } = setup();
  const catalog = await call({ action: 'catalog' });
  assert.deepEqual(catalog.products.map((product: { code: string }) => product.code), ['month']);
  assert.deepEqual(catalog.locations, [{ code: 'de', name: 'Germany', renewable: true }]);
});

Deno.test('creates nothing until the bank confirms the payment', async () => {
  const { mirza, bank, call, buy } = setup();
  const { orderToken } = await buy();
  assert.equal(bank.requested, 99000);
  assert.equal((await call({ action: 'order', orderToken })).status, 'pending');
  assert.equal(mirza.invoices.length, 0);
});

Deno.test('creates one service when the order page is opened several times at once', async () => {
  const { mirza, bank, call, buy } = setup();
  const { orderToken } = await buy();
  bank.paid = true;
  await Promise.all([1, 2, 3].map(() => call({ action: 'order', orderToken })));
  assert.equal((await call({ action: 'order', orderToken })).status, 'done');
  assert.equal(mirza.invoices.length, 1);
});

Deno.test('finds the service again when the answer to its creation was lost', async () => {
  const { mirza, bank, call, buy } = setup();
  const { orderToken } = await buy();
  bank.paid = true;
  mirza.loseAnswer = true;
  assert.equal((await call({ action: 'order', orderToken })).status, 'paid');
  assert.equal((await call({ action: 'order', orderToken })).status, 'done');
  assert.equal(mirza.invoices.length, 1);
});

Deno.test('hands an order over to a person after repeated failures', async () => {
  const { mirza, bank, call, buy } = setup();
  const { orderToken } = await buy();
  bank.paid = true;
  mirza.addError = new MirzaRejected('panel down');
  for (let i = 0; i < 4; i++) assert.equal((await call({ action: 'order', orderToken })).status, 'paid');
  assert.equal((await call({ action: 'order', orderToken })).status, 'needs_review');
});

Deno.test('never extends twice after an unclear renewal', async () => {
  const { mirza, bank, call, buy } = setup();
  const first = await buy();
  bank.paid = true;
  await call({ action: 'order', orderToken: first.orderToken });
  const renewal = await call({ action: 'renew', orderToken: first.orderToken, productCode: 'month' });
  mirza.extendError = new MirzaUnreachable('timeout');
  assert.equal((await call({ action: 'order', orderToken: renewal.orderToken })).status, 'needs_review');
  await call({ action: 'order', orderToken: renewal.orderToken });
  assert.equal(mirza.extensions, 1);
});

Deno.test('hands an interrupted renewal over to a person', async () => {
  const { mirza, store, bank, call, buy } = setup();
  const first = await buy();
  bank.paid = true;
  await call({ action: 'order', orderToken: first.orderToken });
  const renewal = await call({ action: 'renew', orderToken: first.orderToken, productCode: 'month' });
  Object.assign(store.orders[1], { status: 'fulfilling', updated_at: new Date(0).toISOString() });
  assert.equal((await call({ action: 'order', orderToken: renewal.orderToken })).status, 'needs_review');
  assert.equal(mirza.extensions, 0);
});

Deno.test('asks for Telegram when guest sales are off, and for a contact when they are on', async () => {
  await assert.rejects(setup(null).buy(), fails('telegram_required'));
  const order = { action: 'buy', productCode: 'month', locationCode: 'de' };
  await assert.rejects(setup().call(order), fails('contact_required'));
  await assert.rejects(setup().call({ ...order, contact: 'a@example.com', productCode: 'agent' }), fails('not_available'));
});

Deno.test('logs in with the code from the bot, once', async () => {
  const { call, login } = setup();
  const { challenge, code } = await login();
  const { session } = await call({ action: 'login_verify', challenge, code });
  assert.deepEqual(await call({ action: 'my_services', session }), { services: [] });
  await assert.rejects(call({ action: 'login_verify', challenge, code }), fails('login_failed'));
});

Deno.test('stops accepting a code after five wrong guesses', async () => {
  const { call, login } = setup();
  const { challenge, code } = await login();
  const wrong = code === '000000' ? '000001' : '000000';
  for (let i = 0; i < 5; i++) await assert.rejects(call({ action: 'login_verify', challenge, code: wrong }), fails('login_failed'));
  await assert.rejects(call({ action: 'login_verify', challenge, code }), fails('login_failed'));
});

Deno.test('answers the same for accounts the bot does not know', async () => {
  const { mirza, call } = setup();
  const request = { action: 'login_request', telegram: '2222' };
  assert.ok((await call(request)).challenge);
  await assert.rejects(call(request), fails('rate_limited'));
  assert.equal(mirza.messages.length, 0);
});

Deno.test("does not show or renew someone else's service", async () => {
  const { bank, call, buy, login } = setup();
  const { orderToken } = await buy();
  bank.paid = true;
  await call({ action: 'order', orderToken });
  const { session } = await call({ action: 'login_verify', ...(await login()) });
  await assert.rejects(call({ action: 'service', session, invoiceId: 'inv0' }), fails('not_found'));
  await assert.rejects(call({ action: 'renew', session, invoiceId: 'inv0', productCode: 'month' }), fails('not_found'));
});
