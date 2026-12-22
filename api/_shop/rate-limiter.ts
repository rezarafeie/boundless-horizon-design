/**
 * Counts in this server instance's memory. Vercel can run several instances, so this
 * slows down abuse but doesn't stop it exactly at the limit.
 */
export class RateLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(private readonly max: number, private readonly windowMs: number) {}

  allow(key: string): boolean {
    const since = Date.now() - this.windowMs;
    for (const [other, times] of this.hits) if (times.at(-1)! <= since) this.hits.delete(other);
    const recent = (this.hits.get(key) ?? []).filter((at) => at > since);
    if (recent.length >= this.max) return false;
    this.hits.set(key, [...recent, Date.now()]);
    return true;
  }
}
