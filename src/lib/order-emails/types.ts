import type { Locale } from "@/i18n/routing";
import type { MailAttachment, Mailer } from "@/lib/mail/types";
import type { Paise } from "@/lib/money/gst";

/** The two order emails of task 5.4. */
export type OrderEmailKind = "confirmation" | "dispatch";

/** What both emails need to know about the order. */
export interface OrderEmailOrder {
  orderId: string;
  /** Shown to the customer, e.g. ORD-000001. */
  reference: string;
  customerEmail: string | null;
  customerName?: string | null;
  amountPaise: Paise;
  locale: Locale;
}

/** The courier booking, for the dispatch email. */
export interface OrderEmailShipment {
  courierName: string;
  awb: string;
  /** The courier's own tracking page. */
  trackingUrl: string;
}

/**
 * The invoice to attach to the confirmation. Task 2.5 provides the real
 * GST invoice PDF; until it merges a SAMPLE placeholder is attached.
 */
export interface InvoiceSource {
  forOrder(order: OrderEmailOrder): Promise<MailAttachment | null>;
}

/**
 * Remembers which emails each order already got, so a retried payment
 * confirmation or a second dispatch never sends twice. `claim` must be
 * atomic: of two racing calls for the same order and kind, one gets true.
 */
export interface OrderEmailStore {
  claim(orderId: string, kind: OrderEmailKind): Promise<boolean>;
  markSent(orderId: string, kind: OrderEmailKind, messageId: string): Promise<void>;
  release(orderId: string, kind: OrderEmailKind): Promise<void>;
}

export interface OrderEmailDeps {
  store: OrderEmailStore;
  mailer: Mailer;
  invoices: InvoiceSource;
  /** Base address of the shop, e.g. http://localhost:3000 */
  siteUrl: string;
}

export type OrderEmailResult =
  | { status: "sent"; messageId: string }
  | { status: "already-sent" }
  | { status: "no-email" };
