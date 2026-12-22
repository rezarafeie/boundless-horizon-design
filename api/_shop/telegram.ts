import { createPublicKey, verify } from 'node:crypto';

// Telegram signs what it tells a Mini App with this key, so the bot's own token is not
// needed here: https://core.telegram.org/bots/webapps#validating-data-for-third-party-use
const TELEGRAM_KEY = 'e7bf03a2fa4602af4580703d88dda5bb59f32ed8b02a56c187fe7d34caed242d';
const ED25519_DER_PREFIX = '302a300506032b6570032100';
const MAX_AGE_MS = 60 * 60_000;

export interface MiniAppLaunch {
  userId: string;
  /** What followed ?startapp= in the link that opened the Mini App. */
  startParam: string;
}

/** Reads who opened the Mini App of the bot `botId`, or null when Telegram did not sign it recently. */
export function readInitData(initData: string, botId: string, key = TELEGRAM_KEY): MiniAppLaunch | null {
  const params = new URLSearchParams(initData);
  const signature = params.get('signature') ?? '';
  params.delete('signature');
  params.delete('hash');
  const signed = `${botId}:WebAppData\n${[...params].map(([name, value]) => `${name}=${value}`).sort().join('\n')}`;
  const publicKey = createPublicKey({ key: Buffer.from(ED25519_DER_PREFIX + key, 'hex'), format: 'der', type: 'spki' });
  if (!verify(null, Buffer.from(signed), publicKey, Buffer.from(signature, 'base64url'))) return null;
  if (Date.now() - Number(params.get('auth_date')) * 1000 > MAX_AGE_MS) return null;
  const user = JSON.parse(params.get('user') ?? '{}');
  return user.id ? { userId: String(user.id), startParam: params.get('start_param') ?? '' } : null;
}
