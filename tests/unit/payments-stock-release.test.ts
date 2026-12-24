import { describe, expect, it, vi } from "vitest";
import {
  applyGatewayResult,
  canRefund,
  canStartPayment,
  isOrderConfirmed,
} from "@/lib/payments/status";
import {
  findReleaseStock,
  findRetakeStock,
  scheduleStockRelease,
  type StockReleaseDeps,
} from "@/lib/payments/stock-release";

const order = { id: "ord_1", reference: "ORD-000001" };

/** An in-memory stand-in for the order row's stockReleasedAt and status. */
function fakeDeps(overrides: Partial<StockReleaseDeps> = {}) {
  const released = new Set<string>();
  let confirmed = false;
  const releaseStock = vi.fn(async () => {});
  const deps: StockReleaseDeps = {
    delayMs: 0,
    releaseStock,
    isConfirmed: async () => confirmed,
    claim: async (id) => {
      if (released.has(id)) return false;
      released.add(id);
      return true;
    },
    unclaim: async (id) => {
      released.delete(id);
    },
    ...overrides,
  };
  return { deps, releaseStock, released, confirm: () => (confirmed = true) };
}

describe("scheduleStockRelease", () => {
  it("does nothing until 2.6 adds releaseStock", async () => {
    const { deps } = fakeDeps({ releaseStock: undefined });
    expect(await scheduleStockRelease(order, deps)).toEqual({ status: "no-release-hook" });
  });

  it("puts stock back straight away when the delay is 0", async () => {
    const { deps, releaseStock } = fakeDeps();
    expect(await scheduleStockRelease(order, deps)).toEqual({ status: "released" });
    expect(releaseStock).toHaveBeenCalledWith(order);
  });

  it("puts stock back only once, however many times the payment fails", async () => {
    const { deps, releaseStock } = fakeDeps();
    await scheduleStockRelease(order, deps);
    expect(await scheduleStockRelease(order, deps)).toEqual({ status: "already-released" });
    expect(releaseStock).toHaveBeenCalledTimes(1);
  });

  it("keeps the stock taken for a confirmed order", async () => {
    const { deps, releaseStock, confirm } = fakeDeps();
    confirm();
    expect(await scheduleStockRelease(order, deps)).toEqual({ status: "confirmed" });
    expect(releaseStock).not.toHaveBeenCalled();
  });

  it("gives the claim back when releaseStock fails, so a later try can release", async () => {
    const { deps, released } = fakeDeps({
      releaseStock: vi.fn(async () => {
        throw new Error("stock store down");
      }),
    });
    await expect(scheduleStockRelease(order, deps)).rejects.toThrow("stock store down");
    expect(released.has(order.id)).toBe(false);
  });

  it("waits for the delay and checks the order again first", async () => {
    let fire: () => void = () => {};
    const { deps, releaseStock, confirm } = fakeDeps({
      delayMs: 30 * 60_000,
      setTimer: (run) => {
        fire = run;
      },
      now: () => new Date("2026-12-24T10:00:00Z"),
    });

    expect(await scheduleStockRelease(order, deps)).toEqual({
      status: "scheduled",
      releaseAt: new Date("2026-12-24T10:30:00Z"),
    });
    expect(releaseStock).not.toHaveBeenCalled();

    confirm(); // the shopper paid on a retry before the delay ran out
    fire();
    await vi.waitFor(() => expect(releaseStock).not.toHaveBeenCalled());
  });

  it("releases after the delay when the order is still unconfirmed", async () => {
    let fire: () => void = () => {};
    const { deps, releaseStock } = fakeDeps({ delayMs: 60_000, setTimer: (run) => (fire = run) });
    await scheduleStockRelease(order, deps);
    fire();
    await vi.waitFor(() => expect(releaseStock).toHaveBeenCalledWith(order));
  });
});

describe("finding the stock module's hooks", () => {
  it("uses releaseStock and retakeStock once the stock module exports them", () => {
    const releaseStock = async () => {};
    const retakeStock = async () => ({ ok: true });
    expect(findReleaseStock({ releaseStock })).toBe(releaseStock);
    expect(findRetakeStock({ retakeStock })).toBe(retakeStock);
  });

  it("finds nothing in a module without them", () => {
    expect(findReleaseStock({ releaseStock: "not a function" })).toBeUndefined();
    expect(findRetakeStock({})).toBeUndefined();
  });
});

describe("cod_pending", () => {
  it("counts as confirmed, like paid", () => {
    expect(isOrderConfirmed("paid")).toBe(true);
    expect(isOrderConfirmed("cod_pending")).toBe(true);
    expect(isOrderConfirmed("pending")).toBe(false);
    expect(isOrderConfirmed("failed")).toBe(false);
    expect(isOrderConfirmed("refunded")).toBe(false);
  });

  it("can't be paid online or refunded from the payments screen", () => {
    expect(canStartPayment("cod_pending")).toBe(false);
    expect(canRefund("cod_pending")).toBe(false);
  });

  it("isn't changed by a gateway result", () => {
    for (const status of ["captured", "failed", "refunded", "pending"] as const) {
      expect(
        applyGatewayResult({ order: "cod_pending", payment: "created" }, { status }),
      ).toEqual({ order: "cod_pending", payment: "created", becameFailed: false, becamePaid: false });
    }
  });
});
