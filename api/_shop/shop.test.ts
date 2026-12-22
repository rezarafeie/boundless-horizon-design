import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { test, vi } from 'vitest';
import { CatalogSource } from './catalog.js';
import { type MirzaClient, MirzaRejected, MirzaUnreachable } from './mirza.js';
import { Shop } from './shop.js';
import { type Files, FileStore } from './store.js';
import { readInitData } from './telegram.js';
import type { ZarinpalClient } from './zarinpal.js';

const BOT_ID = '777';
const telegramKeys = generateKeyPairSync('ed25519');
const telegramKey = telegramKeys.publicKey.export({ format: 'der', type: 'spki' }).subarray(-32).toString('hex');

/** What Telegram hands to the Mini App, signed with a test key. */
function initData(userId: number, startParam: string, botId = BOT_ID, at = Date.now()) {
  const fields = { auth_date: String(Math.floor(at / 1000)), start_param: startParam, user: JSON.stringify({ id: userId }) };
  const signed = `${botId}:WebAppData\n${Object.entries(fields).map(([name, value]) => `${name}=${value}`).join('\n')}`;
  const signature = sign(null, Buffer.from(signed), telegramKeys.privateKey).toString('base64url');
  return new URLSearchParams({ ...fields, hash: 'x', signature }).toString();
}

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
  created = 0;
  extensions = 0;
  addError: Error | null = null;
  extendError: Error | null = null;
  users = ['1111'];
  /** People the bot may write to, so that it can add them. */
  reachable = ['3333'];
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
    return Promise.resolve(this.users.includes(id) ? { user_id: Number(id), username: 'dana', User_Status: 'Active' } : null);
  }
  addUser(id: string) {
    if (!this.reachable.includes(id)) return Promise.reject(new MirzaRejected('chat not found'));
    this.users.push(id);
    return Promise.resolve();
  }
  forgetInvoice(id: string) {
    this.invoices = this.invoices.filter((invoice) => invoice.id !== id);
    return Promise.resolve();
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
    this.invoices.push({ id: `inv${this.created++}`, id_user: chatId, username, Status: 'active' });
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
    return Promise.resolve({ ...row, id_invoice: row.id, Service_location: 'Germany', name_product: 'Month', user_data: { status: 'active' } });
  }
}

function setup(guestChatId: string | null = '9999', adminChatId: string | null = null) {
  const mirza = new FakeMirza();
  const files = new MemoryFiles();
  const bank = { paid: false, requested: 0, down: false };
  const zarinpal = {
    request: (amount: number) => {
      if (bank.down) return Promise.reject(new Error('refused'));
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
    miniApp: { botId: BOT_ID, url: 'https://t.me/bot/connect', publicKey: telegramKey },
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

test('says so when the bank does not open a payment', async () => {
  const { files, bank, buy } = setup();
  bank.down = true;
  await assert.rejects(buy(), fails('payment_unavailable'));
  assert.equal(files.files.size, 0);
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

test('moves a service to the Telegram account that opens the Mini App', async () => {
  const { mirza, bank, call, buy } = setup();
  const { orderToken } = await buy();
  bank.paid = true;
  const before = await call({ action: 'order', orderToken });
  assert.deepEqual(before.telegram, { connected: false, connectUrl: `https://t.me/bot/connect?startapp=${orderToken}` });

  await call({ action: 'connect', initData: initData(3333, orderToken) });
  await call({ action: 'connect', initData: initData(3333, orderToken) });
  assert.deepEqual(mirza.invoices.map((invoice) => [invoice.id_user, invoice.username]), [['3333', before.service.username]]);
  assert.deepEqual(mirza.messages.map((sent) => sent.chatId), ['3333']);
  assert.equal((await call({ action: 'order', orderToken })).telegram.connected, true);
  await assert.rejects(call({ action: 'connect', initData: initData(1111, orderToken) }), fails('already_connected'));
});

test('still renews from the old order link after the move', async () => {
  const { mirza, bank, call, buy } = setup();
  const { orderToken } = await buy();
  bank.paid = true;
  await call({ action: 'order', orderToken });
  const started = await call({ action: 'renew', orderToken, productCode: 'month' });
  await call({ action: 'connect', initData: initData(3333, orderToken) });
  assert.equal((await call({ action: 'order', orderToken: started.orderToken })).status, 'done');
  const later = await call({ action: 'renew', orderToken, productCode: 'month' });
  assert.equal((await call({ action: 'order', orderToken: later.orderToken })).status, 'done');
  assert.equal(mirza.extensions, 2);
});

test('finishes a move that broke off halfway', async () => {
  const { mirza, files, bank, call, buy } = setup();
  const { orderToken } = await buy();
  bank.paid = true;
  await call({ action: 'order', orderToken });
  mirza.addError = new MirzaUnreachable('timeout');
  await assert.rejects(call({ action: 'connect', initData: initData(3333, orderToken) }));
  assert.equal(mirza.invoices.length, 0);
  mirza.addError = null;
  await assert.rejects(call({ action: 'connect', initData: initData(3333, orderToken) }), fails('upstream'));
  files.edit('new', { updated_at: 0 });
  assert.equal((await call({ action: 'order', orderToken })).telegram.connected, true);
  assert.equal(mirza.invoices[0].id_user, '3333');
});

test('connects with a login code, and asks unknown people to start the bot', async () => {
  const { mirza, bank, call, buy, login } = setup();
  const { orderToken } = await buy();
  bank.paid = true;
  await call({ action: 'order', orderToken });
  await assert.rejects(call({ action: 'connect', initData: initData(4444, orderToken) }), fails('bot_start_required'));
  const { session } = await call({ action: 'login_verify', ...(await login()) });
  await call({ action: 'connect', orderToken, session });
  assert.equal(mirza.invoices[0].id_user, '1111');
});

test('trusts only recent data that Telegram signed for this bot', async () => {
  const { call } = setup();
  const forged = initData(3333, 'x').replace('3333', '1111');
  for (const data of [forged, initData(3333, 'x', '778'), initData(3333, 'x', BOT_ID, Date.now() - 2 * 3600_000), 'user=1']) {
    await assert.rejects(call({ action: 'connect', initData: data }), fails('telegram_unverified'));
  }
});

test("accepts Telegram's real signature", () => {
  // The example from https://docs.telegram-mini-apps.com/platform/init-data
  const example = 'user=%7B%22id%22%3A279058397%2C%22first_name%22%3A%22Vladislav%20%2B%20-%20%3F%20%5C%2F%22%2C%22last_name%22%3A%22Kibenko%22%2C%22username%22%3A%22vdkfrost%22%2C%22language_code%22%3A%22ru%22%2C%22is_premium%22%3Atrue%2C%22allows_write_to_pm%22%3Atrue%2C%22photo_url%22%3A%22https%3A%5C%2F%5C%2Ft.me%5C%2Fi%5C%2Fuserpic%5C%2F320%5C%2F4FPEE4tmP3ATHa57u6MqTDih13LTOiMoKoLDRG4PnSA.svg%22%7D&chat_instance=8134722200314281151&chat_type=private&auth_date=1733584787&hash=2174df5b000556d044f3f020384e879c8efcab55ddea2ced4eb752e93e7080d6&signature=zL-ucjNyREiHDE8aihFwpfR9aggP2xiAo3NSpfe-p7IbCisNlDKlo7Kb6G4D0Ao2mBrSgEk4maLSdv6MLIlADQ';
  vi.useFakeTimers({ now: 1733584787_000 });
  assert.equal(readInitData(example, '7342037359')?.userId, '279058397');
  vi.useRealTimers();
});

test('logs a person in who opens the Mini App without an order', async () => {
  const { call } = setup();
  const known = await call({ action: 'connect', initData: initData(1111, '') });
  assert.equal(known.serviceName, null);
  assert.ok(Array.isArray((await call({ action: 'my_services', session: known.session })).services));
  await assert.rejects(call({ action: 'connect', initData: initData(4444, '') }), fails('bot_start_required'));
});
