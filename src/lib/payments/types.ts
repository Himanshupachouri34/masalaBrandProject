/**
 * Every payment gateway implements this interface. The dummy build has two:
 * MockGateway (a local stand-in, no keys) and RazorpayGateway (test mode
 * only). Checkout and order code only ever talk to `getPaymentGateway()`, so
 * a gateway can be swapped without touching them.
 *
 * Money is always whole paise (see src/lib/money/gst.ts).
 */
import type { Paise } from "@/lib/money/gst";
import type { ExpectedAmount } from "./amount-check";

export type { ExpectedAmount } from "./amount-check";

export type PaymentProvider = "mock" | "razorpay";

/** Matches the PaymentMethod enum in prisma/schema.prisma. */
export type PaymentMethod =
  | "upi_intent"
  | "upi_qr"
  | "upi_collect"
  | "upi"
  | "card"
  | "netbanking"
  | "wallet"
  | "unknown";

export interface GatewayOrder {
  /** The gateway's own order id (Razorpay: order_...). */
  providerOrderId: string;
  amountPaise: Paise;
  currency: "INR";
}

/** What the gateway itself says about an order's payment. */
export interface GatewayPaymentResult {
  /** "pending" means the customer has not finished paying yet. */
  status: "captured" | "failed" | "refunded" | "pending";
  providerPaymentId: string | null;
  method: PaymentMethod | null;
  failureReason: string | null;
}

export interface GatewayRefund {
  providerRefundId: string;
}

export interface PaymentGateway {
  readonly provider: PaymentProvider;

  /** Creates the gateway order the customer pays against. */
  createOrder(input: { amountPaise: Paise; receipt: string }): Promise<GatewayOrder>;

  /**
   * Asks the gateway how the order's payment went. Checkout always calls this
   * on the server instead of trusting what the browser reports. A payment
   * whose amount or currency differs from `expected` is reported as failed
   * (and never captured).
   */
  getOrderPayment(providerOrderId: string, expected: ExpectedAmount): Promise<GatewayPaymentResult>;

  /** Refunds a captured payment in full. */
  refund(providerPaymentId: string, amountPaise: Paise): Promise<GatewayRefund>;
}
