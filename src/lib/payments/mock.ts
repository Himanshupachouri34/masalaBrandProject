import { randomBytes } from "node:crypto";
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
 * Local stand-in for a payment gateway, so checkout runs with no account and
 * no keys. No money moves and nothing leaves the laptop. The mock checkout
 * panel (src/app/[locale]/pay) lets a tester pick a method and whether it
 * succeeds or fails, the same way Razorpay's test mode does.
 *
 * State lives in memory on globalThis, so it survives Next.js dev reloads but
 * not a server restart (an unfinished mock payment then reads as pending).
 */

/** Methods a tester can pick on the mock checkout, UPI first. */
export const MOCK_METHODS = ["upi_intent", "upi_qr", "card", "netbanking"] as const;
export type MockMethod = (typeof MOCK_METHODS)[number];

export function isMockMethod(value: unknown): value is MockMethod {
  return typeof value === "string" && (MOCK_METHODS as readonly string[]).includes(value);
}

/** Failure text per method, like the ones a real gateway reports. */
const MOCK_FAILURE_REASONS: Record<MockMethod, string> = {
  upi_intent: "SAMPLE-Payment declined in the UPI app",
  upi_qr: "SAMPLE-UPI QR payment timed out",
  card: "SAMPLE-Card declined by the bank",
  netbanking: "SAMPLE-Net banking payment cancelled at the bank",
};

interface MockOrderState {
  amountPaise: Paise;
  payment: {
    id: string;
    method: PaymentMethod;
    status: "captured" | "failed" | "refunded";
    failureReason: string | null;
  } | null;
}

const store = globalThis as unknown as { mockGatewayOrders?: Map<string, MockOrderState> };

function orders(): Map<string, MockOrderState> {
  store.mockGatewayOrders ??= new Map();
  return store.mockGatewayOrders;
}

function mockId(prefix: string): string {
  return `${prefix}_mock_${randomBytes(7).toString("hex")}`;
}

export class MockGateway implements PaymentGateway {
  readonly provider = "mock" as const;

  async createOrder(input: { amountPaise: Paise; receipt: string }): Promise<GatewayOrder> {
    const providerOrderId = mockId("order");
    orders().set(providerOrderId, { amountPaise: input.amountPaise, payment: null });
    return { providerOrderId, amountPaise: input.amountPaise, currency: "INR" };
  }

  /**
   * Called by the mock checkout panel: records the outcome the tester chose,
   * the way the real gateway records what happened in its own checkout.
   */
  async simulate(
    providerOrderId: string,
    method: MockMethod,
    outcome: "success" | "failure",
  ): Promise<void> {
    const order = orders().get(providerOrderId);
    if (!order) {
      throw new Error(`Unknown mock order ${providerOrderId}`);
    }
    if (order.payment?.status === "captured" || order.payment?.status === "refunded") {
      return; // already paid; a second click changes nothing
    }
    order.payment = {
      id: mockId("pay"),
      method,
      status: outcome === "success" ? "captured" : "failed",
      failureReason: outcome === "success" ? null : MOCK_FAILURE_REASONS[method],
    };
  }

  async getOrderPayment(providerOrderId: string, expected: ExpectedAmount): Promise<GatewayPaymentResult> {
    const order = orders().get(providerOrderId);
    const payment = order?.payment;
    if (!order || !payment) {
      return { status: "pending", providerPaymentId: null, method: null, failureReason: null };
    }
    if (payment.status !== "failed") {
      const mismatch = amountMismatchReason({ amountPaise: order.amountPaise, currency: "INR" }, expected);
      if (mismatch) {
        console.error(`Mock payment ${payment.id} on ${providerOrderId} does not match the order: ${mismatch}`);
        return {
          status: "failed",
          providerPaymentId: payment.id,
          method: payment.method,
          failureReason: mismatch,
        };
      }
    }
    return {
      status: payment.status,
      providerPaymentId: payment.id,
      method: payment.method,
      failureReason: payment.failureReason,
    };
  }

  async refund(providerPaymentId: string, amountPaise: Paise): Promise<GatewayRefund> {
    for (const order of orders().values()) {
      if (order.payment?.id === providerPaymentId) {
        if (order.payment.status !== "captured") {
          throw new Error(`Mock payment ${providerPaymentId} is not captured`);
        }
        if (amountPaise !== order.amountPaise) {
          throw new Error("The mock gateway only does full refunds");
        }
        order.payment.status = "refunded";
        return { providerRefundId: mockId("rfnd") };
      }
    }
    // After a server restart the mock forgets its payments (and the seeded
    // sample orders were never in it). Refunding is still safe: it is a mock.
    return { providerRefundId: mockId("rfnd") };
  }
}
