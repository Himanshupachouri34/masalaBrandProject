import { randomBytes } from "node:crypto";

/**
 * Cart tokens reopen a saved cart from a link, such as the failed-payment
 * reminder (task 2.8): /en/cart?cart=<token>. Anyone holding the link can
 * open that cart, so the token is 32 random bytes from Node's crypto, never
 * an order id or anything else that could be guessed or counted up.
 *
 * A saved cart holds item ids and quantities only: no name, phone, email or
 * address, so a leaked link shows nothing personal.
 */
export const CART_TOKEN_BYTES = 32;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/; // 32 bytes in base64url

export function newCartToken(): string {
  return randomBytes(CART_TOKEN_BYTES).toString("base64url");
}

/** Cheap shape check before touching the database with a token from a link. */
export function looksLikeCartToken(value: unknown): value is string {
  return typeof value === "string" && TOKEN_PATTERN.test(value);
}

/** How long a saved cart can be reopened from its link. */
export const SAVED_CART_DAYS = 30;
