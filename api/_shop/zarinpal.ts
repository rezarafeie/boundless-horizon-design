// Zarinpal takes rials unless told otherwise; the shop keeps prices in toman.
const RIALS_PER_TOMAN = 10;

interface Reply {
  data?: { code?: number; authority?: string; ref_id?: number | string };
  errors?: unknown;
}

export class ZarinpalClient {
  constructor(
    /** Read when needed, so that the plans still show while it is not set. */
    private readonly merchantId: () => string,
    private readonly baseUrl = 'https://payment.zarinpal.com',
  ) {}

  private async post(path: string, body: Record<string, unknown>): Promise<Reply> {
    const response = await fetch(`${this.baseUrl}/pg/v4/payment/${path}.json`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ merchant_id: this.merchantId(), ...body }),
      signal: AbortSignal.timeout(20_000),
    });
    return await response.json();
  }

  async request(amountToman: number, description: string, callbackUrl: string) {
    const reply = await this.post('request', {
      amount: amountToman * RIALS_PER_TOMAN,
      description,
      callback_url: callbackUrl,
    });
    const authority = reply?.data?.authority;
    if (reply?.data?.code !== 100 || typeof authority !== 'string') {
      throw new Error(`Zarinpal request failed: ${JSON.stringify(reply?.errors)}`);
    }
    return { authority, payUrl: `${this.baseUrl}/pg/StartPay/${authority}` };
  }

  /** Returns the bank reference when the payment went through, or null when it did not. */
  async verify(authority: string, amountToman: number): Promise<{ refId: string } | null> {
    const reply = await this.post('verify', { authority, amount: amountToman * RIALS_PER_TOMAN });
    // 101 means this payment was already verified, for example when an earlier
    // answer was lost on the way back.
    if (reply?.data?.code === 100 || reply?.data?.code === 101) {
      return { refId: String(reply.data.ref_id ?? '') };
    }
    return null;
  }
}
