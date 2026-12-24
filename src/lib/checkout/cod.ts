import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import type { Paise } from "@/lib/money/gst";
import { readBoolean, readPaise } from "@/lib/settings/values";

/**
 * Cash on delivery (task 2.7). Off unless an admin switches it on. When on:
 * an order cap, a fee shown before the pay button, a pincode block list, and
 * a confirmation code the shopper must enter before the order is dispatched.
 */

export const COD_SETTING_KEYS = {
  enabled: "codEnabled",
  feePaise: "codFeePaise",
  maxOrderPaise: "codMaxOrderPaise",
  blockedPincodes: "codBlockedPincodes",
} as const;

export interface CodSettings {
  enabled: boolean;
  feePaise: Paise;
  /** Largest order value (before the COD fee) allowed on COD. 0 means no COD. */
  maxOrderPaise: Paise;
  blockedPincodes: ReadonlySet<string>;
  sample: boolean;
}

/** Reads COD settings. Anything missing or broken leaves COD off. */
export function parseCodSettings(rows: Readonly<Record<string, string>>): CodSettings {
  const enabled = readBoolean(rows[COD_SETTING_KEYS.enabled]);
  const fee = readPaise(rows[COD_SETTING_KEYS.feePaise]);
  const cap = readPaise(rows[COD_SETTING_KEYS.maxOrderPaise]);
  const blocked = (rows[COD_SETTING_KEYS.blockedPincodes] ?? "")
    .replace(/^SAMPLE-/, "")
    .split(/[\s,]+/)
    .filter((code) => /^[1-9]\d{5}$/.test(code));
  return {
    enabled: enabled?.value === true && fee !== null && cap !== null,
    feePaise: fee?.value ?? 0,
    maxOrderPaise: cap?.value ?? 0,
    blockedPincodes: new Set(blocked),
    sample: Boolean(enabled?.sample || fee?.sample || cap?.sample),
  };
}

export type CodRefusal = "off" | "courier" | "blocked_pincode" | "over_cap";

export type CodOption =
  | { offered: true; feePaise: Paise; capPaise: Paise }
  | { offered: false; reason: "off" | "courier" | "blocked_pincode" }
  /** Over the cap: shown, but not selectable, with the cap and fee up front. */
  | { offered: false; reason: "over_cap"; capPaise: Paise; feePaise: Paise };

/**
 * The COD rules, in the order they are checked. The first one that matches
 * is the only reason given, so the shopper (and QA) always see one reason:
 *
 * 1. off: COD is switched off in admin.
 * 2. courier: delivery first; the courier can't collect cash at this pincode.
 * 3. blocked_pincode: then our own pincode block list.
 * 4. over_cap: then the order value cap (order total before the COD fee).
 */
export const COD_RULE_ORDER: readonly CodRefusal[] = ["off", "courier", "blocked_pincode", "over_cap"];

export function codOption(
  settings: CodSettings,
  order: { pincode: string; courierCodAvailable: boolean; orderValuePaise: Paise },
): CodOption {
  const fails: Record<CodRefusal, () => boolean> = {
    off: () => !settings.enabled,
    courier: () => !order.courierCodAvailable,
    blocked_pincode: () => settings.blockedPincodes.has(order.pincode.trim()),
    over_cap: () => order.orderValuePaise > settings.maxOrderPaise,
  };
  const reason = COD_RULE_ORDER.find((rule) => fails[rule]());
  if (reason === "over_cap") {
    return { offered: false, reason, capPaise: settings.maxOrderPaise, feePaise: settings.feePaise };
  }
  if (reason) return { offered: false, reason };
  return { offered: true, feePaise: settings.feePaise, capPaise: settings.maxOrderPaise };
}

// --- Confirmation before dispatch -------------------------------------------

export const COD_CODE_DIGITS = 6;
export const COD_MAX_ATTEMPTS = 5;

/** A random 6-digit code from Node's crypto, sent to the shopper's email (the local mail catcher). */
export function newCodCode(): string {
  return String(randomInt(0, 10 ** COD_CODE_DIGITS)).padStart(COD_CODE_DIGITS, "0");
}

function hashCode(orderId: string, code: string): Buffer {
  return createHash("sha256").update(`${orderId}:${code}`).digest();
}

/** What is stored per COD order. The code itself is never stored. */
export interface CodConfirmation {
  orderId: string;
  codeHash: string;
  attempts: number;
  confirmedAt: string | null;
}

export function startCodConfirmation(orderId: string, code: string): CodConfirmation {
  return { orderId, codeHash: hashCode(orderId, code).toString("hex"), attempts: 0, confirmedAt: null };
}

/** True if the typed code is the one whose hash is stored. Compared in constant time. */
export function codCodeMatches(orderId: string, codeHash: string, typed: string): boolean {
  const code = typed.trim();
  if (!/^\d{6}$/.test(code)) return false;
  const expected = Buffer.from(codeHash, "hex");
  const actual = hashCode(orderId, code);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export type CodCheck =
  | { ok: true; state: CodConfirmation }
  | { ok: false; reason: "wrong_code" | "too_many_attempts"; state: CodConfirmation };

/** Checks a code the shopper typed. After 5 wrong tries the order can't be confirmed this way. */
export function confirmCodCode(state: CodConfirmation, typed: string, now = new Date()): CodCheck {
  if (state.confirmedAt) return { ok: true, state };
  if (state.attempts >= COD_MAX_ATTEMPTS) return { ok: false, reason: "too_many_attempts", state };
  const expected = Buffer.from(state.codeHash, "hex");
  const actual = hashCode(state.orderId, typed.trim());
  if (/^\d{6}$/.test(typed.trim()) && timingSafeEqual(expected, actual)) {
    return { ok: true, state: { ...state, confirmedAt: now.toISOString() } };
  }
  const next = { ...state, attempts: state.attempts + 1 };
  return {
    ok: false,
    reason: next.attempts >= COD_MAX_ATTEMPTS ? "too_many_attempts" : "wrong_code",
    state: next,
  };
}

/** Dispatch (5.x) must call this: a COD order ships only once confirmed. */
export function canDispatch(order: { paymentMethod: "online" | "cod"; codConfirmedAt: string | null }): boolean {
  return order.paymentMethod === "online" || order.codConfirmedAt !== null;
}

/** Sends the confirmation code. The app's sender is in cod-mail.ts and uses getMailer(). */
export interface CodCodeSender {
  send(to: { email: string; name: string; locale: "en" | "hi" }, orderReference: string, code: string): Promise<void>;
}
