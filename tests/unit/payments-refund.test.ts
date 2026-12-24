import { beforeEach, describe, expect, it, vi } from "vitest";

// An in-memory stand-in for the two tables refundOrder() touches, with the
// same "update only where the status still matches" rule as Postgres.
type Row = { id: string; orderId: string; status: string; providerPaymentId: string; amountPaise: number; createdAt: Date; providerRefundId?: string; refundedAt?: Date };
const db = vi.hoisted(() => ({
  orders: new Map<string, { id: string; status: string }>(),
  payments: new Map<string, Row>(),
}));
const gateway = vi.hoisted(() => ({ refund: vi.fn() }));

vi.mock("@/lib/db/prisma", () => {
  const prisma = {
    order: {
      async findUnique({ where }: { where: { id: string } }) {
        const order = db.orders.get(where.id);
        if (!order) return null;
        const payments = [...db.payments.values()]
          .filter((p) => p.orderId === order.id && p.status === "captured")
          .map((p) => ({ ...p }));
        return { ...order, payments };
      },
      update({ where, data }: { where: { id: string }; data: { status: string } }) {
        return async () => Object.assign(db.orders.get(where.id)!, data);
      },
    },
    payment: {
      async updateMany({ where, data }: { where: { id: string; status: string }; data: Partial<Row> }) {
        // Let other racing calls run first, like a real database round trip.
        await new Promise((resolve) => setTimeout(resolve, 1));
        const row = db.payments.get(where.id);
        if (!row || row.status !== where.status) return { count: 0 };
        Object.assign(row, data);
        return { count: 1 };
      },
      update({ where, data }: { where: { id: string }; data: Partial<Row> }) {
        return async () => Object.assign(db.payments.get(where.id)!, data);
      },
    },
    async $transaction(steps: Array<() => Promise<unknown>>) {
      for (const step of steps) await step();
    },
  };
  return { getPrisma: () => prisma };
});
vi.mock("@/lib/payments/index", () => ({ getPaymentGateway: () => gateway }));

const { refundOrder, PaymentFlowError } = await import("@/lib/payments/service");

beforeEach(() => {
  db.orders.clear();
  db.payments.clear();
  db.orders.set("o1", { id: "o1", status: "paid" });
  db.payments.set("p1", {
    id: "p1",
    orderId: "o1",
    status: "captured",
    providerPaymentId: "pay_mock_1",
    amountPaise: 14900,
    createdAt: new Date(),
  });
  gateway.refund.mockReset();
  gateway.refund.mockImplementation(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
    return { providerRefundId: "rfnd_mock_1" };
  });
});

describe("refundOrder", () => {
  it("refunds once and records it", async () => {
    await expect(refundOrder("o1")).resolves.toEqual({ status: "refunded" });
    expect(gateway.refund).toHaveBeenCalledTimes(1);
    expect(db.payments.get("p1")).toMatchObject({ status: "refunded", providerRefundId: "rfnd_mock_1" });
    expect(db.orders.get("o1")!.status).toBe("refunded");
  });

  it("calls the gateway only once when Refund is pressed twice at the same time", async () => {
    const results = await Promise.allSettled([refundOrder("o1"), refundOrder("o1"), refundOrder("o1")]);
    expect(gateway.refund).toHaveBeenCalledTimes(1);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const refused = results.filter((r) => r.status === "rejected") as PromiseRejectedResult[];
    expect(refused).toHaveLength(2);
    for (const r of refused) expect(r.reason).toBeInstanceOf(PaymentFlowError);
  });

  it("refuses a second refund after the first has finished", async () => {
    await refundOrder("o1");
    await expect(refundOrder("o1")).rejects.toMatchObject({ code: "not_refundable" });
    expect(gateway.refund).toHaveBeenCalledTimes(1);
  });

  it("puts the payment back to captured when the gateway refuses, so it can be tried again", async () => {
    gateway.refund.mockRejectedValueOnce(new Error("gateway down"));
    await expect(refundOrder("o1")).rejects.toThrow("gateway down");
    expect(db.payments.get("p1")!.status).toBe("captured");
    expect(db.orders.get("o1")!.status).toBe("paid");
    await expect(refundOrder("o1")).resolves.toEqual({ status: "refunded" });
  });

  it("leaves a payment stuck in refunding alone", async () => {
    db.payments.get("p1")!.status = "refunding";
    await expect(refundOrder("o1")).rejects.toMatchObject({ code: "not_refundable" });
    expect(gateway.refund).not.toHaveBeenCalled();
  });
});
