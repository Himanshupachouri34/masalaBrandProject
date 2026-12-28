import { z } from "zod";

/**
 * The key shop events (task 10.1) and exactly what each one may carry.
 *
 * Every event has a fixed list of fields, and anything else is refused, so
 * a customer's email, phone, name or address can never end up in an event,
 * even by mistake. Money is in paise, like the rest of the shop.
 */

const slug = z.string().regex(/^[A-Za-z0-9-]{1,80}$/, "a product slug");
const paise = z.number().int().nonnegative();

export const eventSchemas = {
  /** A product page was shown (1.1). */
  product_viewed: z.strictObject({
    productSlug: slug,
  }),
  /** A pack was added to the cart (2.1). One event per add. */
  add_to_cart: z.strictObject({
    productSlug: slug,
    packSize: z.string().regex(/^[A-Za-z0-9 .-]{1,20}$/, "a pack size such as 100g"),
    quantity: z.number().int().positive().max(99),
    valuePaise: paise,
  }),
  /** The customer opened checkout with a full cart (2.4). */
  checkout_started: z.strictObject({
    itemCount: z.number().int().positive().max(999),
    valuePaise: paise,
  }),
  /** The gateway took the money and the order became paid (2.3). Sent by the server. */
  purchase: z.strictObject({
    orderReference: z.string().regex(/^ORD-\d{6,}$/, "an order reference such as ORD-000001"),
    valuePaise: paise,
    currency: z.literal("INR"),
  }),
  /** A batch's lab report page was shown (3.3). */
  lab_report_viewed: z.strictObject({
    batchCode: z.string().regex(/^[A-Za-z0-9-]{1,40}$/, "a batch code"),
  }),
  /** The WhatsApp button was tapped (5.1). */
  whatsapp_clicked: z.strictObject({
    pagePath: z.string().regex(/^\/[A-Za-z0-9/_:-]{0,199}$/, "a page path without query or hash"),
  }),
} as const;

export type EventName = keyof typeof eventSchemas;
export type EventProps<N extends EventName> = z.infer<(typeof eventSchemas)[N]>;

export const EVENT_NAMES = Object.keys(eventSchemas) as EventName[];

export interface TrackedEvent<N extends EventName = EventName> {
  name: N;
  props: EventProps<N>;
  /** "client" for events from the browser, "server" for purchase. */
  source: "client" | "server";
  /** When it happened, ISO 8601. */
  at: string;
}

const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;
// Ten or more digits in a row (spaces and dashes allowed between), like an
// Indian mobile number. Order references (ORD-000001) have six.
const PHONE = /(?:\d[\s-]?){10,}/;

/** True when a value looks like an email address or a phone number. */
export function looksPersonal(value: string): boolean {
  return EMAIL.test(value) || PHONE.test(value);
}

export type ValidationResult<N extends EventName> =
  | { ok: true; props: EventProps<N> }
  | { ok: false; reason: string };

/**
 * Checks an event's fields against its list, and refuses any text that
 * looks like an email or phone number as a second guard.
 */
export function validateEvent<N extends EventName>(name: N, props: unknown): ValidationResult<N> {
  const schema = eventSchemas[name];
  if (!schema) return { ok: false, reason: `unknown event "${String(name)}"` };
  const parsed = schema.safeParse(props);
  if (!parsed.success) {
    return {
      ok: false,
      reason: parsed.error.issues.map((i) => `${i.path.join(".") || "(event)"}: ${i.message}`).join("; "),
    };
  }
  for (const [key, value] of Object.entries(parsed.data)) {
    if (typeof value === "string" && looksPersonal(value)) {
      return { ok: false, reason: `${key}: looks like an email or phone number` };
    }
  }
  return { ok: true, props: parsed.data as EventProps<N> };
}

/**
 * The page's path for the WhatsApp event: no query, no hash, no locale
 * prefix change, and the pay page's order id replaced so links can't be
 * rebuilt from the event.
 */
export function eventPagePath(pathname: string): string {
  const path = (pathname.split(/[?#]/)[0] || "/").replace(/\/{2,}/g, "/");
  const masked = path.replace(/\/pay\/[^/]+/, "/pay/:orderId").replace(/\/track\/[^/]+/, "/track/:id");
  return /^\/[A-Za-z0-9/_:-]{0,199}$/.test(masked) ? masked : "/";
}
