import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Admin session tokens: "<expiresAtMs>.<hmac>", signed with
 * ADMIN_SESSION_SECRET. Pure functions so they can be unit tested without
 * Next.js. The cookie handling lives in ./session.ts.
 */

export const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createSessionToken(secret: string, now: number = Date.now()): string {
  const expiresAt = String(now + SESSION_TTL_MS);
  return `${expiresAt}.${sign(expiresAt, secret)}`;
}

export function verifySessionToken(
  token: string | undefined,
  secret: string,
  now: number = Date.now(),
): boolean {
  if (!token) return false;
  const [expiresAt, signature, extra] = token.split(".");
  if (!expiresAt || !signature || extra !== undefined) return false;
  if (!/^\d+$/.test(expiresAt) || Number(expiresAt) <= now) return false;

  const expected = Buffer.from(sign(expiresAt, secret));
  const actual = Buffer.from(signature);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** Compares a typed password with the configured one in constant time. */
export function passwordMatches(typed: string, configured: string): boolean {
  const a = createHmac("sha256", "pw").update(typed).digest();
  const b = createHmac("sha256", "pw").update(configured).digest();
  return timingSafeEqual(a, b);
}
