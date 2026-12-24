import { describe, expect, it } from "vitest";
import { MockGateway } from "@/lib/payments/mock";
import {
  applyGatewayResult,
  canRefund,
  canStartPayment,
  orderReference,
} from "@/lib/payments/status";

const inr = (amountPaise: number) => ({ amountPaise, currency: "INR" as const });

describe("MockGateway", () => {
  it("is pending until the tester picks an outcome", async () => {
    const gateway = new MockGateway();
    const order = await gateway.createOrder({ amountPaise: 14900, receipt: "ORD-000001" });
    expect(order.providerOrderId).toMatch(/^order_mock_/);
    expect((await gateway.getOrderPayment(order.providerOrderId, inr(14900))).status).toBe("pending");
  });

  it.each(["upi_intent", "upi_qr", "card", "netbanking"] as const)(
    "completes a %s payment and refunds it",
    async (method) => {
      const gateway = new MockGateway();
      const { providerOrderId } = await gateway.createOrder({ amountPaise: 14900, receipt: "r" });
      await gateway.simulate(providerOrderId, method, "success");

      const paid = await gateway.getOrderPayment(providerOrderId, inr(14900));
      expect(paid).toMatchObject({ status: "captured", method, failureReason: null });

      const refund = await gateway.refund(paid.providerPaymentId!, 14900);
      expect(refund.providerRefundId).toMatch(/^rfnd_mock_/);
      expect((await gateway.getOrderPayment(providerOrderId, inr(14900))).status).toBe("refunded");
    },
  );

  it("records a failure with a reason", async () => {
    const gateway = new MockGateway();
    const { providerOrderId } = await gateway.createOrder({ amountPaise: 500, receipt: "r" });
    await gateway.simulate(providerOrderId, "card", "failure");
    const result = await gateway.getOrderPayment(providerOrderId, inr(500));
    expect(result.status).toBe("failed");
    expect(result.failureReason).toMatch(/^SAMPLE-/);
  });

  it("does not let a later click undo a success", async () => {
    const gateway = new MockGateway();
    const { providerOrderId } = await gateway.createOrder({ amountPaise: 500, receipt: "r" });
    await gateway.simulate(providerOrderId, "upi_qr", "success");
    await gateway.simulate(providerOrderId, "upi_qr", "failure");
    expect((await gateway.getOrderPayment(providerOrderId, inr(500))).status).toBe("captured");
  });

  it("does not count a payment for a different amount", async () => {
    const gateway = new MockGateway();
    const { providerOrderId } = await gateway.createOrder({ amountPaise: 500, receipt: "r" });
    await gateway.simulate(providerOrderId, "upi_intent", "success");
    const result = await gateway.getOrderPayment(providerOrderId, inr(14900));
    expect(result.status).toBe("failed");
    expect(result.failureReason).toBe("Paid ₹5.00, but the order is for ₹149.00");
  });

  it("refuses part refunds", async () => {
    const gateway = new MockGateway();
    const { providerOrderId } = await gateway.createOrder({ amountPaise: 500, receipt: "r" });
    await gateway.simulate(providerOrderId, "card", "success");
    const { providerPaymentId } = await gateway.getOrderPayment(providerOrderId, inr(500));
    await expect(gateway.refund(providerPaymentId!, 100)).rejects.toThrow(/full refunds/);
  });
});

describe("applyGatewayResult", () => {
  it("marks a pending order paid", () => {
    expect(applyGatewayResult({ order: "pending", payment: "created" }, { status: "captured" })).toEqual({
      order: "paid",
      payment: "captured",
      becameFailed: false,
      becamePaid: true,
    });
  });

  it("marks a pending order failed, once", () => {
    const first = applyGatewayResult({ order: "pending", payment: "created" }, { status: "failed" });
    expect(first).toMatchObject({ order: "failed", payment: "failed", becameFailed: true });
    const retry = applyGatewayResult({ order: "failed", payment: "created" }, { status: "failed" });
    expect(retry).toMatchObject({ order: "failed", becameFailed: false });
  });

  it("lets a failed order be paid on retry", () => {
    expect(
      applyGatewayResult({ order: "failed", payment: "created" }, { status: "captured" }),
    ).toMatchObject({ order: "paid", becamePaid: true });
  });

  it("never turns a paid order into a failed one", () => {
    expect(
      applyGatewayResult({ order: "paid", payment: "captured" }, { status: "failed" }),
    ).toMatchObject({ order: "paid", payment: "captured" });
    expect(
      applyGatewayResult({ order: "paid", payment: "created" }, { status: "failed" }),
    ).toMatchObject({ order: "paid", payment: "failed" });
  });

  it("keeps refunded orders refunded", () => {
    expect(
      applyGatewayResult({ order: "refunded", payment: "refunded" }, { status: "captured" }),
    ).toMatchObject({ order: "refunded", payment: "refunded" });
    expect(
      applyGatewayResult({ order: "paid", payment: "captured" }, { status: "refunded" }),
    ).toMatchObject({ order: "refunded", payment: "refunded" });
  });

  it("lets nothing but the gateway's refunded move a payment that is being refunded", () => {
    expect(
      applyGatewayResult({ order: "paid", payment: "refunding" }, { status: "captured" }),
    ).toMatchObject({ order: "paid", payment: "refunding", becamePaid: false });
    expect(
      applyGatewayResult({ order: "paid", payment: "refunding" }, { status: "failed" }),
    ).toMatchObject({ order: "paid", payment: "refunding", becameFailed: false });
    expect(
      applyGatewayResult({ order: "paid", payment: "refunding" }, { status: "refunded" }),
    ).toMatchObject({ order: "refunded", payment: "refunded" });
  });

  it("changes nothing while pending", () => {
    expect(
      applyGatewayResult({ order: "pending", payment: "created" }, { status: "pending" }),
    ).toMatchObject({ order: "pending", payment: "created", becamePaid: false, becameFailed: false });
  });
});

describe("order helpers", () => {
  it("allows paying only pending or failed orders", () => {
    expect(canStartPayment("pending")).toBe(true);
    expect(canStartPayment("failed")).toBe(true);
    expect(canStartPayment("paid")).toBe(false);
    expect(canStartPayment("refunded")).toBe(false);
  });

  it("allows refunding only paid orders", () => {
    expect(canRefund("paid")).toBe(true);
    expect(canRefund("failed")).toBe(false);
  });

  it("formats order numbers", () => {
    expect(orderReference(42)).toBe("ORD-000042");
  });
});
