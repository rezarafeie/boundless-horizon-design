export type OrderStatus = 'pending' | 'paid' | 'fulfilling' | 'done' | 'needs_review';

export interface Order {
  id: string;
  token_hash: string;
  kind: 'new' | 'renewal';
  status: OrderStatus;
  attempts: number;
  chat_id: string;
  linked_telegram: boolean;
  contact: string | null;
  product_code: string;
  product_name: string;
  volume_gb: number;
  days: number;
  price_toman: number;
  panel_code: string;
  panel_name: string;
  service_username: string;
  invoice_id: string | null;
  /** The Telegram account the service is being moved to, until that is finished. */
  move_to?: string | null;
  authority: string;
  ref_id: string | null;
  last_error: string | null;
  created_at: number;
  updated_at: number;
  /** Changes on every write, so that two requests can't both act on one state. */
  etag: string;
}

export type NewOrder = Omit<Order, 'attempts' | 'ref_id' | 'last_error' | 'created_at' | 'updated_at' | 'etag'>;

/** The latest login code of one Telegram account. */
export interface Login {
  chat_id: string;
  /** Null once the code is used. */
  code_hash: string | null;
  attempts: number;
  expires_at: number;
  /** When codes were sent, for the hourly limit. */
  sent: number[];
  /** Null for an account without an earlier login. */
  etag: string | null;
}

export interface Store {
  insertOrder(order: NewOrder): Promise<void>;
  orderByToken(tokenHash: string): Promise<Order | null>;
  /** Applies the change only if nobody changed the order since it was read. */
  changeOrder(order: Order, patch: Partial<Order>): Promise<Order | null>;
  login(key: string): Promise<Login | null>;
  /** Returns false if someone else saved this login since it was read. */
  saveLogin(key: string, login: Login): Promise<boolean>;
}

/** A place for small JSON files that can refuse a write when the file has changed. */
export interface Files {
  read(path: string): Promise<{ body: string; etag: string } | null>;
  /** Writes only over the version `etag`, or only a new file when it is null. Returns the new etag, or null if refused. */
  write(path: string, body: string, etag: string | null): Promise<string | null>;
}

export class FileStore implements Store {
  constructor(private readonly files: Files) {}

  private async read<T extends { etag: string | null }>(path: string): Promise<T | null> {
    const file = await this.files.read(path);
    return file && { ...JSON.parse(file.body), etag: file.etag };
  }

  private write(path: string, { etag, ...value }: { etag: string | null }) {
    return this.files.write(path, JSON.stringify(value), etag);
  }

  private orderPath(tokenHash: string) {
    return `orders/${tokenHash}.json`;
  }

  private loginPath(key: string) {
    return `logins/${key}.json`;
  }

  async insertOrder(order: NewOrder) {
    const now = Date.now();
    const created = { ...order, attempts: 0, ref_id: null, last_error: null, created_at: now, updated_at: now, etag: null };
    if (!await this.write(this.orderPath(order.token_hash), created)) throw new Error('order already exists');
  }

  orderByToken(tokenHash: string) {
    return this.read<Order>(this.orderPath(tokenHash));
  }

  async changeOrder(order: Order, patch: Partial<Order>) {
    const changed = { ...order, ...patch, updated_at: Date.now() };
    const etag = await this.write(this.orderPath(order.token_hash), changed);
    return etag === null ? null : { ...changed, etag };
  }

  login(key: string) {
    return this.read<Login>(this.loginPath(key));
  }

  async saveLogin(key: string, login: Login) {
    return (await this.write(this.loginPath(key), login)) !== null;
  }
}
