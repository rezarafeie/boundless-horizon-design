import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.50.0';

export type OrderStatus = 'pending' | 'paid' | 'fulfilling' | 'done' | 'needs_review';

export interface Order {
  id: string;
  token_hash: string;
  kind: 'new' | 'renewal';
  status: OrderStatus;
  /** Bumped on every change, so that two requests can't both act on one state. */
  version: number;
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
  authority: string | null;
  ref_id: string | null;
  last_error: string | null;
  ip_hash: string;
  created_at: string;
  updated_at: string;
}

export type NewOrder = Omit<Order, 'version' | 'attempts' | 'ref_id' | 'last_error' | 'created_at' | 'updated_at'>;

export interface LoginCode {
  id: string;
  chat_id: string;
  code_hash: string;
  attempts: number;
  expires_at: string;
}

export interface Store {
  insertOrder(order: NewOrder): Promise<void>;
  orderByToken(tokenHash: string): Promise<Order | null>;
  /** Applies the change only if nobody changed the order since it was read. */
  changeOrder(order: Order, patch: Partial<Order>): Promise<Order | null>;
  countOrdersFrom(ipHash: string, since: Date): Promise<number>;
  insertLoginCode(code: Omit<LoginCode, 'attempts'>): Promise<void>;
  countLoginCodes(chatId: string, since: Date): Promise<number>;
  /** Uses up one try of the code and returns it, or null when none is left. */
  takeLoginAttempt(id: string, maxAttempts: number): Promise<LoginCode | null>;
  /** Returns false when the code was already used. */
  useLoginCode(id: string): Promise<boolean>;
  insertSession(session: { token_hash: string; chat_id: string; expires_at: string }): Promise<void>;
  sessionChatId(tokenHash: string): Promise<string | null>;
}

export class SupabaseStore implements Store {
  constructor(private readonly db: SupabaseClient) {}

  // deno-lint-ignore no-explicit-any
  private async run<T>(query: PromiseLike<{ data: T; error: any }>): Promise<T> {
    const { data, error } = await query;
    if (error) throw new Error(`database: ${error.message}`);
    return data;
  }

  private async count(table: string, column: string, value: string, since: Date): Promise<number> {
    const { count, error } = await this.db.from(table)
      .select('*', { count: 'exact', head: true })
      .eq(column, value)
      .gte('created_at', since.toISOString());
    if (error) throw new Error(`database: ${error.message}`);
    return count ?? 0;
  }

  async insertOrder(order: NewOrder) {
    await this.run(this.db.from('shop_orders').insert(order));
  }

  orderByToken(tokenHash: string) {
    return this.run<Order | null>(this.db.from('shop_orders').select('*').eq('token_hash', tokenHash).maybeSingle());
  }

  changeOrder(order: Order, patch: Partial<Order>) {
    return this.run<Order | null>(
      this.db.from('shop_orders')
        .update({ ...patch, version: order.version + 1, updated_at: new Date().toISOString() })
        .eq('id', order.id)
        .eq('version', order.version)
        .select('*')
        .maybeSingle(),
    );
  }

  countOrdersFrom(ipHash: string, since: Date) {
    return this.count('shop_orders', 'ip_hash', ipHash, since);
  }

  async insertLoginCode(code: Omit<LoginCode, 'attempts'>) {
    await this.run(this.db.from('shop_login_codes').insert(code));
  }

  countLoginCodes(chatId: string, since: Date) {
    return this.count('shop_login_codes', 'chat_id', chatId, since);
  }

  async takeLoginAttempt(id: string, maxAttempts: number) {
    const code = await this.run<LoginCode | null>(
      this.db.from('shop_login_codes').select('*').eq('id', id).is('used_at', null).maybeSingle(),
    );
    if (!code || code.attempts >= maxAttempts || new Date(code.expires_at) < new Date()) return null;
    // Matching on the old count keeps parallel guesses from sharing one try.
    return this.run<LoginCode | null>(
      this.db.from('shop_login_codes').update({ attempts: code.attempts + 1 })
        .eq('id', id).eq('attempts', code.attempts).select('*').maybeSingle(),
    );
  }

  async useLoginCode(id: string) {
    // Kept as used, not removed, so that it still counts towards the hourly limit.
    const used = await this.run<{ id: string } | null>(
      this.db.from('shop_login_codes').update({ used_at: new Date().toISOString() })
        .eq('id', id).is('used_at', null).select('id').maybeSingle(),
    );
    return used !== null;
  }

  async insertSession(session: { token_hash: string; chat_id: string; expires_at: string }) {
    await this.run(this.db.from('shop_sessions').insert(session));
  }

  async sessionChatId(tokenHash: string) {
    const session = await this.run<{ chat_id: string } | null>(
      this.db.from('shop_sessions').select('chat_id').eq('token_hash', tokenHash)
        .gt('expires_at', new Date().toISOString()).maybeSingle(),
    );
    return session?.chat_id ?? null;
  }
}
