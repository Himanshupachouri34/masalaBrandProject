import { beforeEach, describe, expect, it, vi } from "vitest";

// confirmPayment (2.3) with the database, gateway, reminder and invoice
// replaced, to check when the purchase event (10.1) fires.
const db = vi.hoisted(() => ({
  payment: {
    status: "created" as string,
    order: { status: "pending" as string },
  },
}));
const gateway = vi.hoisted(() => ({ result: { status: "captured" as string } }));
const trackServer = vi.hoisted(() => vi.fn());

vi.mock("@/lib/analytics/server", () => ({ trackServer }));
vi.mock("@/lib/env", () => ({ getEnv: () => ({ RAZORPAY_KEY_SECRET: "" }) }));
vi.mock("@/lib/invoice", () => ({ invoicePaidOrder: vi.fn() }));
vi.mock("@/lib/invoice/from-order", () => ({ invoiceIfPaid: vi.fn(async () => null) }));
vi.mock("@/lib/reminders", () => ({ remindAboutFailedPayment: vi.fn(async () => ({ status: "sent" })) }));
vi.mock("@/lib/payments/index", () => ({
  getPaymentGateway: () => ({
    getOrderPayment: async () => ({
      status: gateway.result.status,
      providerPaymentId: "pay_mock_1",
      method: "upi_intent",
      failureReason: gateway.result.status === "failed" ? "SAMPLE-declined" : null,
    }),
  }),
}));
vi.mock("@/lib/db/prisma", () => ({
  getPrisma: () => ({
    payment: {
      findUnique: async () => ({
        id: "pay_1",
        orderId: "order_1",
        provider: "mock",
        providerOrderId: "order_mock_1",
        providerPaymentId: null,
        method: null,
        amountPaise: 44700,
        status: db.payment.status,
        order: {
          id: "order_1",
          number: 7,
          amountPaise: 44700,
          status: db.payment.order.status,
          customerEmail: "SAMPLE-asha@sample.invalid",
          customerName: "SAMPLE-Asha",
          customerPhone: "9876543210",
          cartToken: null,
          locale: "en",
        },
      }),
      update: (args: { data: { status: string } }) => args,
    },
    order: { update: (args: { data: { status: string } }) => args },
    $transaction: async (ops: Array<{ data: { status: string } }>) => {
      db.payment.status = ops[0].data.status;
      db.payment.order.status = ops[1].data.status;
    },
  }),
}));

const { confirmPayment } = await import("@/lib/payments/service");
const input = { orderId: "order_1", providerOrderId: "order_mock_1" };

describe("purchase event (10.1)", () => {
  beforeEach(() => {
    trackServer.mockClear();
    db.payment.status = "created";
    db.payment.order.status = "pending";
  });

  it("fires once when the payment makes the order paid, with no customer details", async () => {
    gateway.result.status = "captured";
    await confirmPayment(input);
    expect(trackServer).toHaveBeenCalledTimes(1);
    expect(trackServer).toHaveBeenCalledWith("purchase", {
      orderReference: "ORD-000007",
      valuePaise: 44700,
      currency: "INR",
    });
    const sent = JSON.stringify(trackServer.mock.calls);
    expect(sent).not.toContain("sample.invalid");
    expect(sent).not.toContain("9876543210");
    expect(sent).not.toContain("Asha");
  });

  it("does not fire again when the same payment is confirmed a second time", async () => {
    gateway.result.status = "captured";
    await confirmPayment(input);
    await confirmPayment(input);
    expect(trackServer).toHaveBeenCalledTimes(1);
  });

  it("does not fire for a failed payment", async () => {
    gateway.result.status = "failed";
    await confirmPayment(input);
    expect(trackServer).not.toHaveBeenCalled();
  });
});
