import assert from 'node:assert/strict';
import { test } from 'vitest';
import { CatalogSource } from './catalog.js';
import { type MirzaClient, MirzaRejected, MirzaUnreachable } from './mirza.js';
import { Shop } from './shop.js';
import { type Files, FileStore } from './store.js';
import type { ZarinpalClient } from './zarinpal.js';

class MemoryFiles implements Files {
  files = new Map<string, { body: string; etag: string }>();
  private writes = 0;

  read(path: string) {
    return Promise.resolve(this.files.get(path) ?? null);
  }
  write(path: string, body: string, etag: string | null) {
    if ((this.files.get(path)?.etag ?? null) !== etag) return Promise.resolve(null);
    const saved = { body, etag: `v${++this.writes}` };
    this.files.set(path, saved);
    return Promise.resolve(saved.etag);
  }
  edit(kind: string, patch: Record<string, unknown>) {
    for (const [path, file] of this.files) {
      const value = JSON.parse(file.body);
      if (value.kind === kind) this.files.set(path, { ...file, body: JSON.stringify({ ...value, ...patch }) });
    }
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
      { ...product, code_product: 'hours', name_product: 'Hours', price_product: 99000, agent: 'f', time_unit: 'hour' },
      { ...product, code_product: 'once', name_product: 'Once', price_product: 99000, agent: 'f', one_buy_status: 1 },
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

function setup(guestChatId: string | null = '9999', adminChatId: string | null = null) {
  const mirza = new FakeMirza();
  const files = new MemoryFiles();
  const bank = { paid: false, requested: 0 };
  const zarinpal = {
    request: (amount: number) => {
      bank.requested = amount;
      return Promise.resolve({ authority: crypto.randomUUID(), payUrl: 'https://bank' });
    },
    verify: () => Promise.resolve(bank.paid ? { refId: '42' } : null),
  };
  const client = mirza as unknown as MirzaClient;
  const shop = new Shop(client, zarinpal as unknown as ZarinpalClient, new FileStore(files), new CatalogSource(client), {
    siteUrl: 'https://site',
    guestChatId,
    adminChatId,
    secret: 'secret',
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const call = (input: Record<string, unknown>): Promise<any> => shop.handle(input, '1.2.3.4');
  const buy = () => call({ action: 'buy', productCode: 'month', locationCode: 'de', contact: 'a@example.com' });
  const login = async () => {
    const { challenge } = await call({ action: 'login_request', telegram: '1111' });
    const code = mirza.messages.at(-1)!.message.match(/\d{6}/)![0];
    return { challenge, code };
  };
  return { mirza, files, bank, call, buy, login };
}

const fails = (code: string) => (error: { code?: string }) => error.code === code;

test('lists only what a normal customer may buy, without panel secrets', async () => {
  const { call } = setup();
  const catalog = await call({ action: 'catalog' });
  assert.deepEqual(catalog.products.map((product: { code: string }) => product.code), ['month']);
  assert.deepEqual(catalog.locations, [{ code: 'de', name: 'Germany', renewable: true }]);
});

test('creates nothing until the bank confirms the payment', async () => {
  const { mirza, bank, call, buy } = setup();
  const { orderToken } = await buy();
  assert.equal(bank.requested, 99000);
  assert.equal((await call({ action: 'order', orderToken })).status, 'pending');
  assert.equal(mirza.invoices.length, 0);
});

test('creates one service when the order page is opened several times at once', async () => {
  const { mirza, bank, call, buy } = setup();
  const { orderToken } = await buy();
  bank.paid = true;
  await Promise.all([1, 2, 3].map(() => call({ action: 'order', orderToken })));
  assert.equal((await call({ action: 'order', orderToken })).status, 'done');
  assert.equal(mirza.invoices.length, 1);
});

test('finds the service again when the answer to its creation was lost', async () => {
  const { mirza, bank, call, buy } = setup();
  const { orderToken } = await buy();
  bank.paid = true;
  mirza.loseAnswer = true;
  assert.equal((await call({ action: 'order', orderToken })).status, 'paid');
  assert.equal((await call({ action: 'order', orderToken })).status, 'done');
  assert.equal(mirza.invoices.length, 1);
});

test('hands an order over to a person after repeated failures', async () => {
  const { mirza, bank, call, buy } = setup();
  const { orderToken } = await buy();
  bank.paid = true;
  mirza.addError = new MirzaRejected('panel down');
  for (let i = 0; i < 4; i++) assert.equal((await call({ action: 'order', orderToken })).status, 'paid');
  assert.equal((await call({ action: 'order', orderToken })).status, 'needs_review');
});

test('never extends twice after an unclear renewal', async () => {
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

test('hands an interrupted renewal over to a person', async () => {
  const { mirza, files, bank, call, buy } = setup();
  const first = await buy();
  bank.paid = true;
  await call({ action: 'order', orderToken: first.orderToken });
  const renewal = await call({ action: 'renew', orderToken: first.orderToken, productCode: 'month' });
  files.edit('renewal', { status: 'fulfilling', updated_at: 0 });
  assert.equal((await call({ action: 'order', orderToken: renewal.orderToken })).status, 'needs_review');
  assert.equal(mirza.extensions, 0);
});

test('asks for Telegram when guest sales are off, and for a contact when they are on', async () => {
  await assert.rejects(setup(null).buy(), fails('telegram_required'));
  const order = { action: 'buy', productCode: 'month', locationCode: 'de' };
  await assert.rejects(setup().call(order), fails('contact_required'));
  await assert.rejects(setup().call({ ...order, contact: 'a@example.com', productCode: 'agent' }), fails('not_available'));
});

test('sells without Telegram and gives the admin what support needs to find the order', async () => {
  const { mirza, bank, call } = setup('9999', '7777');
  const order = { action: 'buy', productCode: 'month', locationCode: 'de' };
  await assert.rejects(call({ ...order, contact: '۰۹۱۲' }), fails('contact_required'));
  const { orderToken } = await call({ ...order, contact: '۰۹۱۲ ۰۰۰-۰۰۰۰' });
  bank.paid = true;
  assert.equal((await call({ action: 'order', orderToken })).status, 'done');
  assert.equal(mirza.invoices[0].id_user, '9999');
  assert.deepEqual(mirza.messages.map((sent) => sent.chatId), ['7777']);
  assert.match(mirza.messages[0].message, /09120000000/);
  assert.ok(mirza.messages[0].message.includes(`https://site/shop/order/${orderToken}`));

  const other = await call({ ...order, contact: 'a<b@example.com' });
  await call({ action: 'order', orderToken: other.orderToken });
  assert.match(mirza.messages[1].message, /a&lt;b@example\.com/);
});

test('logs in with the code from the bot, once', async () => {
  const { call, login } = setup();
  const { challenge, code } = await login();
  const { session } = await call({ action: 'login_verify', challenge, code });
  assert.deepEqual(await call({ action: 'my_services', session }), { services: [] });
  await assert.rejects(call({ action: 'login_verify', challenge, code }), fails('login_failed'));
});

test('stops accepting a code after five wrong guesses', async () => {
  const { call, login } = setup();
  const { challenge, code } = await login();
  const wrong = code === '000000' ? '000001' : '000000';
  for (let i = 0; i < 5; i++) await assert.rejects(call({ action: 'login_verify', challenge, code: wrong }), fails('login_failed'));
  await assert.rejects(call({ action: 'login_verify', challenge, code }), fails('login_failed'));
});

test('answers the same for accounts the bot does not know', async () => {
  const { mirza, call } = setup();
  const request = { action: 'login_request', telegram: '2222' };
  assert.ok((await call(request)).challenge);
  await assert.rejects(call(request), fails('rate_limited'));
  assert.equal(mirza.messages.length, 0);
});

test("does not show or renew someone else's service", async () => {
  const { bank, call, buy, login } = setup();
  const { orderToken } = await buy();
  bank.paid = true;
  await call({ action: 'order', orderToken });
  const { session } = await call({ action: 'login_verify', ...(await login()) });
  await assert.rejects(call({ action: 'service', session, invoiceId: 'inv0' }), fails('not_found'));
  await assert.rejects(call({ action: 'renew', session, invoiceId: 'inv0', productCode: 'month' }), fails('not_found'));
});

test('does not accept a changed or made-up session', async () => {
  const { call, login } = setup();
  const { session } = await call({ action: 'login_verify', ...(await login()) });
  await assert.rejects(call({ action: 'my_services', session: session.replace('1111', '2222') }), fails('login_required'));
  await assert.rejects(call({ action: 'my_services', session: 'x' }), fails('login_required'));
});
