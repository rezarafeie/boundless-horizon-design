// Client for the admin API of the Mirza bot (https://<bot-domain>/api).
// Runs only on the server: the token gives full control over the bot.
import { request as httpsRequest } from 'node:https';
import { request as httpRequest } from 'node:http';
import { Buffer } from 'node:buffer';

/** The bot answered and refused the request. */
export class MirzaRejected extends Error {}
/** No usable answer: the request may or may not have taken effect. */
export class MirzaUnreachable extends Error {}

export interface MirzaProduct {
  code_product: string;
  name_product: string;
  // Numbers in newer bots, strings in older ones.
  price_product: string | number;
  Volume_constraint: string | number;
  Service_time: string | number;
  time_unit?: string;
  Location: string;
  agent: string;
  category: string | null;
  note: string | null;
  hide_panel: string | null;
  one_buy_status: string | number;
  status_product?: string;
}

export interface MirzaPanel {
  code_panel: string;
  name_panel: string;
  status: string;
  type: string;
  agent: string;
  status_extend?: string;
}

export interface MirzaUser {
  user_id: string | number;
  username: string | null;
  User_Status: string;
}

export interface MirzaInvoiceRow {
  id: string;
  id_user: string | number;
  username: string;
  Service_location: string;
  name_product: string;
  Status: string;
}

export interface MirzaInvoice {
  id_invoice: string;
  id_user: string | number;
  username: string;
  Service_location: string;
  name_product: string;
  Status: string;
  user_data?: {
    status?: string;
    data_limit?: number | null;
    used_traffic?: number | null;
    expire?: number | null;
    subscription_url?: string;
    links?: string[];
  };
}

interface Envelope<T> {
  status: boolean;
  msg: string;
  obj: T;
}

export class MirzaClient {
  constructor(
    private readonly baseUrl: string,
    private readonly token: string,
    private readonly timeoutMs = 30_000,
  ) {}

  // The bot reads its parameters from a JSON body even on GET, which fetch()
  // forbids, so this uses node's HTTP client.
  private send(method: 'GET' | 'POST', path: string, body: string): Promise<string> {
    const url = new URL(`${this.baseUrl.replace(/\/+$/, '')}/${path}`);
    const request = url.protocol === 'http:' ? httpRequest : httpsRequest;
    return new Promise((resolve, reject) => {
      const req = request(url, {
        method,
        headers: {
          Token: this.token,
          'Content-Type': 'application/json',
          'Content-Length': String(Buffer.byteLength(body)),
        },
      }, (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(Buffer.from(chunk)));
        res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
        res.on('error', reject);
      });
      const timer = setTimeout(() => req.destroy(new Error('timeout')), this.timeoutMs);
      req.on('close', () => clearTimeout(timer));
      req.on('error', reject);
      req.end(body);
    });
  }

  private async call<T>(
    method: 'GET' | 'POST',
    path: string,
    actions: string,
    params: Record<string, unknown> = {},
  ): Promise<T> {
    let reply: Envelope<T>;
    try {
      reply = JSON.parse(await this.send(method, path, JSON.stringify({ actions, ...params })));
    } catch (error) {
      throw new MirzaUnreachable(`${path}/${actions}: ${(error as Error).message}`);
    }
    if (reply?.status !== true) {
      throw new MirzaRejected(`${path}/${actions}: ${reply?.msg ?? 'no message'}`);
    }
    return reply.obj;
  }

  async products(): Promise<MirzaProduct[]> {
    return (await this.call<{ products: MirzaProduct[] }>('GET', 'product.php', 'products', { limit: 1000 })).products;
  }

  async panels(): Promise<MirzaPanel[]> {
    return (await this.call<{ panels: MirzaPanel[] }>('GET', 'panels.php', 'panels', { limit: 1000 })).panels;
  }

  async userById(chatId: string): Promise<MirzaUser | null> {
    const { users } = await this.call<{ users: MirzaUser[] }>('GET', 'users.php', 'user', { chat_id: chatId });
    return users[0] ?? null;
  }

  async userByUsername(username: string): Promise<MirzaUser | null> {
    const { users } = await this.call<{ users: MirzaUser[] }>('GET', 'users.php', 'users', { q: username, limit: 1000 });
    return users.find((user) => user.username?.toLowerCase() === username.toLowerCase()) ?? null;
  }

  /** Works only for people who have started the bot or allowed it to write to them. */
  async addUser(chatId: string): Promise<void> {
    await this.call('POST', 'users.php', 'user_add', { chat_id: chatId });
  }

  async sendMessage(chatId: string, text: string): Promise<void> {
    await this.call('POST', 'users.php', 'send_message', { chat_id: chatId, text });
  }

  // `q` is a substring search in the bot, so exact matches are picked here.
  private async searchInvoices(q: string): Promise<MirzaInvoiceRow[]> {
    return (await this.call<{ invoices: MirzaInvoiceRow[] }>('GET', 'invoice.php', 'invoices', { q, limit: 1000 })).invoices;
  }

  async invoicesOf(chatId: string): Promise<MirzaInvoiceRow[]> {
    return (await this.searchInvoices(chatId)).filter((row) => String(row.id_user) === chatId);
  }

  async invoiceByServiceUsername(username: string): Promise<MirzaInvoiceRow | null> {
    return (await this.searchInvoices(username)).find((row) => row.username === username) ?? null;
  }

  invoice(id: string): Promise<MirzaInvoice> {
    return this.call('GET', 'invoice.php', 'invoice', { id_invoice: id });
  }

  /**
   * Creates the VPN account and its invoice. An account that is already on the VPN panel
   * is kept as it is and only gets the invoice. Does not touch the customer's wallet.
   */
  async addInvoice(chatId: string, username: string, productCode: string, panelCode: string): Promise<void> {
    await this.call('POST', 'invoice.php', 'invoice_add', {
      chat_id: chatId,
      username,
      code_product: productCode,
      location_code: panelCode,
    });
  }

  /** Deletes only the bot's record. The VPN account keeps working. */
  async forgetInvoice(id: string): Promise<void> {
    await this.call('POST', 'invoice.php', 'remove_service', { id_invoice: id, type: 'three' });
  }

  /** Not idempotent: calling it twice extends the service twice. */
  async extendInvoice(id: string, volumeGb: number, days: number): Promise<void> {
    await this.call('POST', 'invoice.php', 'extend_service_admin', {
      id_invoice: id,
      volume_service: volumeGb,
      time_service: days,
    });
  }
}
