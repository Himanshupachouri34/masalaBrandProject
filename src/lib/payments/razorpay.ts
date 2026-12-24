import { createHmac, timingSafeEqual } from "node:crypto";
import type { Paise } from "@/lib/money/gst";
import { amountMismatchReason, type ExpectedAmount } from "./amount-check";
import type {
  GatewayOrder,
  GatewayPaymentResult,
  GatewayRefund,
  PaymentGateway,
  PaymentMethod,
} from "./types";

/**
 * Razorpay, TEST MODE ONLY. Talks to Razorpay's REST API directly with
 * fetch, so there is no SDK dependency. Test-mode keys move no real money;
 * live keys are refused here and in src/lib/env.ts.
 *
 * API reference: https://razorpay.com/docs/api/
 */
const API_BASE = "https://api.razorpay.com/v1";

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

/** The parts of Razorpay's payment entity this app reads. */
interface RazorpayPayment {
  id: string;
  status: "created" | "authorized" | "captured" | "refunded" | "failed";
  method?: string;
  amount: number;
  currency: string;
  created_at?: number;
  error_description?: string | null;
  upi?: { flow?: string | null } | null;
}

export class RazorpayError extends Error {
  constructor(
    message: string,
    readonly httpStatus: number,
  ) {
    super(message);
    this.name = "RazorpayError";
  }
}

/**
 * Checks the signature Razorpay Checkout hands the browser after a successful
 * payment: HMAC-SHA256 of "order_id|payment_id" with the key secret.
 */
export function verifyCheckoutSignature(input: {
  providerOrderId: string;
  providerPaymentId: string;
  signature: string;
  keySecret: string;
}): boolean {
  const expected = createHmac("sha256", input.keySecret)
    .update(`${input.providerOrderId}|${input.providerPaymentId}`)
    .digest("hex");
  const given = input.signature.trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(given)) {
    return false;
  }
  return timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(given, "hex"));
}

/** Maps Razorpay's method (and UPI flow) to this app's PaymentMethod. */
export function mapRazorpayMethod(payment: Pick<RazorpayPayment, "method" | "upi">): PaymentMethod {
  switch (payment.method) {
    case "upi":
      switch (payment.upi?.flow) {
        case "intent":
        case "in_app":
          return "upi_intent";
        case "qr":
          return "upi_qr";
        case "collect":
          return "upi_collect";
        default:
          return "upi";
      }
    case "card":
      return "card";
    case "netbanking":
      return "netbanking";
    case "wallet":
      return "wallet";
    default:
      return "unknown";
  }
}

export class RazorpayGateway implements PaymentGateway {
  readonly provider = "razorpay" as const;
  private readonly fetchImpl: FetchLike;

  constructor(
    private readonly keyId: string,
    private readonly keySecret: string,
    fetchImpl?: FetchLike,
  ) {
    if (!keyId.startsWith("rzp_test_")) {
      throw new Error("Only Razorpay test keys (rzp_test_...) are allowed in the dummy build");
    }
    if (!keySecret) {
      throw new Error("RAZORPAY_KEY_SECRET is empty");
    }
    this.fetchImpl = fetchImpl ?? ((input, init) => fetch(input, init));
  }

  /** The public key id, which Razorpay Checkout needs in the browser. */
  get publicKeyId(): string {
    return this.keyId;
  }

  private async call<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
    const auth = Buffer.from(`${this.keyId}:${this.keySecret}`).toString("base64");
    const response = await this.fetchImpl(`${API_BASE}${path}`, {
      method,
      headers: {
        Authorization: `Basic ${auth}`,
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
    const data = (await response.json().catch(() => ({}))) as {
      error?: { description?: string };
    };
    if (!response.ok) {
      throw new RazorpayError(
        data.error?.description ?? `Razorpay request failed (${response.status})`,
        response.status,
      );
    }
    return data as T;
  }

  async createOrder(input: { amountPaise: Paise; receipt: string }): Promise<GatewayOrder> {
    const order = await this.call<{ id: string; amount: number; currency: string }>(
      "POST",
      "/orders",
      { amount: input.amountPaise, currency: "INR", receipt: input.receipt },
    );
    return { providerOrderId: order.id, amountPaise: order.amount, currency: "INR" };
  }

  async getOrderPayment(providerOrderId: string, expected: ExpectedAmount): Promise<GatewayPaymentResult> {
    const { items } = await this.call<{ items: RazorpayPayment[] }>(
      "GET",
      `/orders/${encodeURIComponent(providerOrderId)}/payments`,
    );

    // A good payment wins over earlier failed tries on the same order.
    const done =
      items.find((p) => p.status === "captured") ??
      items.find((p) => p.status === "refunded") ??
      items.find((p) => p.status === "authorized");
    if (done) {
      const mismatch = amountMismatchReason(
        { amountPaise: done.amount, currency: done.currency },
        expected,
      );
      if (mismatch) {
        // Never mark an order paid (or capture) for the wrong amount.
        console.error(
          `Razorpay payment ${done.id} on ${providerOrderId} does not match the order: ${mismatch}`,
        );
        return {
          status: "failed",
          providerPaymentId: done.id,
          method: mapRazorpayMethod(done),
          failureReason: mismatch,
        };
      }
      if (done.status === "authorized") {
        // Accounts without auto-capture leave payments authorized; capture
        // them so the money (test money) is actually taken.
        await this.call("POST", `/payments/${encodeURIComponent(done.id)}/capture`, {
          amount: done.amount,
          currency: done.currency,
        });
      }
      return {
        status: done.status === "refunded" ? "refunded" : "captured",
        providerPaymentId: done.id,
        method: mapRazorpayMethod(done),
        failureReason: null,
      };
    }

    const latestFailed = items
      .filter((p) => p.status === "failed")
      .sort((a, b) => (b.created_at ?? 0) - (a.created_at ?? 0))[0];
    if (latestFailed) {
      return {
        status: "failed",
        providerPaymentId: latestFailed.id,
        method: mapRazorpayMethod(latestFailed),
        failureReason: latestFailed.error_description ?? "Payment failed",
      };
    }

    return { status: "pending", providerPaymentId: null, method: null, failureReason: null };
  }

  async refund(providerPaymentId: string, amountPaise: Paise): Promise<GatewayRefund> {
    const refund = await this.call<{ id: string }>(
      "POST",
      `/payments/${encodeURIComponent(providerPaymentId)}/refund`,
      { amount: amountPaise },
    );
    return { providerRefundId: refund.id };
  }
}
