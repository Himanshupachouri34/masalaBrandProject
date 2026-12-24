import { createTranslator } from "next-intl";
import { now as clockNow } from "@/lib/clock";
import type { Locale } from "@/i18n/routing";
import type { Mailer, MailMessage } from "@/lib/mail/types";
import { formatInr, type Paise } from "@/lib/money/gst";
import en from "../../../messages/en.json";
import hi from "../../../messages/hi.json";

/**
 * Task 2.8: one reminder email after a failed payment, with a link back to
 * the cart.
 *
 * The payment code (task 2.3) calls `remindAboutFailedPayment()` from
 * `@/lib/reminders` when a payment for an order fails. However many times
 * that happens for the same order, the customer gets at most one reminder.
 */

export interface FailedPaymentEvent {
  /** The order whose payment failed. One reminder per order, ever. */
  orderId: string;
  /**
   * The order number the customer sees, e.g. ORD-000001. Shown in the email
   * in place of the internal id. Falls back to `orderId` if not given.
   */
  orderNumber?: string | null;
  /** Where to send the reminder. Without one, no reminder is sent. */
  customerEmail: string | null;
  customerName?: string | null;
  /** Token that reopens this customer's cart (from the cart, task 2.1). */
  cartToken: string;
  /** Amount that failed, in paise. */
  amountPaise: Paise;
  /** Language the customer was shopping in. */
  locale: Locale;
}

/**
 * Remembers which orders already had a reminder. `claim` must be atomic:
 * when two calls race for the same order, exactly one gets `true`.
 */
export interface ReminderStore {
  /** Reserves the reminder for this order. False if it was already taken. */
  claim(orderId: string): Promise<boolean>;
  /** Records that the reminder went out. */
  markSent(orderId: string, messageId: string): Promise<void>;
  /** Gives the reservation back after a failed send, so a retry can send. */
  release(orderId: string): Promise<void>;
}

export type ReminderResult =
  | { status: "sent"; messageId: string; cartLink: string }
  | { status: "already-sent" }
  | { status: "no-email" }
  /** The order was paid (or refunded) before the reminder went out. */
  | { status: "order-paid" }
  /** Waiting for the delay to pass; the send happens later. */
  | { status: "scheduled"; sendAt: Date };

export interface ReminderDeps {
  store: ReminderStore;
  mailer: Mailer;
  /** Base address of the shop, e.g. http://localhost:3000 */
  siteUrl: string;
}

const MESSAGES = { en, hi } as const;

/** Link that takes the customer back to their cart, in their language. */
export function buildCartLink(siteUrl: string, locale: Locale, cartToken: string): string {
  const url = new URL(`/${locale}/cart`, siteUrl);
  url.searchParams.set("cart", cartToken);
  return url.toString();
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** Builds the reminder email (subject, plain text and HTML). */
export function renderFailedPaymentEmail(
  event: Pick<
    FailedPaymentEvent,
    "orderId" | "orderNumber" | "customerName" | "amountPaise" | "locale"
  >,
  cartLink: string,
): Omit<MailMessage, "to"> {
  const messages = MESSAGES[event.locale];
  const t = createTranslator({
    locale: event.locale,
    messages,
    namespace: "Emails.failedPayment",
  });
  const brand = messages.Home.title;
  const amount = formatInr(event.amountPaise, event.locale);
  const name = event.customerName?.trim();
  const orderNumber = event.orderNumber?.trim() || event.orderId;

  const greeting = name ? t("greeting", { name }) : t("greetingNoName");
  const body = t("body", { amount, orderNumber });
  const cartSaved = t("cartSaved");
  const cta = t("cta");
  const ignore = t("ignore");
  const signOff = t("signOff", { brand });
  const sampleNotice = t("sampleNotice");

  const text = [
    greeting,
    "",
    body,
    cartSaved,
    cartLink,
    "",
    ignore,
    "",
    signOff,
    "",
    `-- ${sampleNotice}`,
  ].join("\n");

  const html = `<!doctype html>
<html lang="${event.locale}">
<body style="font-family: sans-serif; line-height: 1.5; max-width: 32rem;">
<p>${escapeHtml(greeting)}</p>
<p>${escapeHtml(body)}<br>${escapeHtml(cartSaved)}</p>
<p><a href="${escapeHtml(cartLink)}">${escapeHtml(cta)}</a></p>
<p>${escapeHtml(ignore)}</p>
<p>${escapeHtml(signOff)}</p>
<p style="font-size: 0.85em; color: #666;">${escapeHtml(sampleNotice)}</p>
</body>
</html>`;

  return { subject: t("subject", { orderNumber }), text, html };
}

/**
 * Sends the one reminder for a failed payment. Safe to call every time a
 * payment fails: after the first successful send it does nothing.
 */
export async function sendFailedPaymentReminder(
  event: FailedPaymentEvent,
  deps: ReminderDeps,
): Promise<ReminderResult> {
  const to = event.customerEmail?.trim();
  if (!to) return { status: "no-email" };

  if (!(await deps.store.claim(event.orderId))) return { status: "already-sent" };

  const cartLink = buildCartLink(deps.siteUrl, event.locale, event.cartToken);
  try {
    const { messageId } = await deps.mailer.send({
      to,
      ...renderFailedPaymentEmail(event, cartLink),
    });
    await deps.store.markSent(event.orderId, messageId);
    return { status: "sent", messageId, cartLink };
  } catch (error) {
    await deps.store.release(event.orderId);
    throw error;
  }
}

export interface ScheduleDeps {
  /** How long to wait before sending, in milliseconds. 0 sends now. */
  delayMs: number;
  /** True while the order still has no successful payment. */
  isStillUnpaid(orderId: string): Promise<boolean>;
  /** Sends the reminder (once per order). */
  send(event: FailedPaymentEvent): Promise<ReminderResult>;
  /** Runs `run` after `ms`. Defaults to setTimeout; tests pass their own. */
  setTimer?(run: () => void, ms: number): void;
  /** Where errors from a delayed send go. Defaults to console.error. */
  onDelayedError?(error: unknown): void;
  now?(): Date;
}

/**
 * Sends the reminder now, or after the configured delay. Either way the
 * order is checked again just before sending, and nothing is sent if it has
 * been paid in the meantime.
 *
 * In the dummy build the delay is an in-process timer: restarting the site
 * drops a reminder that is still waiting. A real job queue replaces this
 * before production.
 */
export async function scheduleFailedPaymentReminder(
  event: FailedPaymentEvent,
  deps: ScheduleDeps,
): Promise<ReminderResult> {
  if (!event.customerEmail?.trim()) return { status: "no-email" };

  const sendIfUnpaid = async (): Promise<ReminderResult> => {
    if (!(await deps.isStillUnpaid(event.orderId))) return { status: "order-paid" };
    return deps.send(event);
  };

  if (deps.delayMs <= 0) return sendIfUnpaid();

  const setTimer =
    deps.setTimer ??
    ((run: () => void, ms: number) => {
      // unref: a waiting reminder must not keep the process alive on shutdown.
      setTimeout(run, ms).unref?.();
    });
  const onError =
    deps.onDelayedError ??
    ((error: unknown) =>
      console.error(`Failed-payment reminder for order ${event.orderId} could not be sent`, error));

  setTimer(() => {
    sendIfUnpaid().catch(onError);
  }, deps.delayMs);
  const now = deps.now?.() ?? clockNow();
  return { status: "scheduled", sendAt: new Date(now.getTime() + deps.delayMs) };
}
