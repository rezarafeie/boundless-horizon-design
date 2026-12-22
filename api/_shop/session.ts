import { createHmac, timingSafeEqual } from 'node:crypto';

export function tag(secret: string, value: string): string {
  return createHmac('sha256', secret).update(value).digest('hex');
}

/** A session is a signed Telegram ID, so logins need no storage. */
export function signSession(secret: string, chatId: string, expiresAt: number): string {
  const body = `${chatId}.${expiresAt}`;
  return `${body}.${tag(secret, `session:${body}`)}`;
}

export function readSession(secret: string, session: string): string | null {
  const match = /^((\d+)\.(\d+))\.([0-9a-f]{64})$/.exec(session);
  if (!match) return null;
  const [, body, chatId, expiresAt, signature] = match;
  const expected = tag(secret, `session:${body}`);
  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  return Number(expiresAt) > Date.now() ? chatId : null;
}
