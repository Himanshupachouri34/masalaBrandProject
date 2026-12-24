import { createTranslator } from "next-intl";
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
  | { status: "no-email" };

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
