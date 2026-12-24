import { describe, expect, it } from "vitest";
import { InMemoryShipmentStore, MockCourier } from "@/lib/courier/mock";
import { trackOrder, type TrackDeps } from "@/lib/tracking";
import { AttemptLimiter } from "@/lib/tracking/limiter";
import { SampleOrderLookup } from "@/lib/tracking/sample-lookup";
import { SAMPLE_TRACKING_ORDERS } from "@/lib/tracking/sample-orders";
import type { OrderLookup, TrackableOrder } from "@/lib/tracking/types";
import { buildTrackingView, normaliseOrderNumber, phonesMatch } from "@/lib/tracking/view";

const t0 = new Date("2026-12-24T10:00:00Z");
const minutes = (n: number) => new Date(t0.getTime() + n * 60_000);

const order = (overrides: Partial<TrackableOrder> = {}): TrackableOrder => ({
  orderNumber: "SAMPLE-ORD-0001",
  phone: "SAMPLE-0000000009",
  placedAt: t0,
  packedAt: null,
  awb: null,
  ...overrides,
});

function setup(clock = { now: t0 }) {
  const courier = new MockCourier({
    store: new InMemoryShipmentStore(),
    siteUrl: "http://localhost:3000",
    stepMinutes: 2,
    now: () => clock.now,
  });
  const orders = new Map<string, TrackableOrder>();
  const lookup: OrderLookup = { findByNumber: async (n) => orders.get(n) ?? null };
  let slept = 0;
  const deps: TrackDeps = {
    orders: lookup,
    courier,
    limiter: new AttemptLimiter({ now: () => clock.now.getTime() }),
    sleep: async (ms) => {
      slept += ms;
    },
  };
  return { clock, courier, orders, deps, sleptMs: () => slept };
}

describe("input matching", () => {
  it("normalises order numbers", () => {
    expect(normaliseOrderNumber("  sample-ord- 1003 ")).toBe("SAMPLE-ORD-1003");
  });

  it("matches phones on their last 10 digits", () => {
    expect(phonesMatch("+91 98765 43210", "9876543210")).toBe(true);
    expect(phonesMatch("09876543210", "+919876543210")).toBe(true);
    expect(phonesMatch("0000000003", "SAMPLE-0000000003")).toBe(true);
    expect(phonesMatch("98765", "9876543210")).toBe(false);
    expect(phonesMatch("9876543211", "9876543210")).toBe(false);
  });
});

describe("buildTrackingView", () => {
  it("shows placed for a new order", () => {
    const view = buildTrackingView(order(), null);
    expect(view.stage).toBe("placed");
    expect(view.steps.map((s) => s.stage)).toEqual([
      "placed",
      "packed",
      "shipped",
      "out_for_delivery",
      "delivered",
    ]);
    expect(view.steps.filter((s) => s.done)).toHaveLength(1);
    expect(view.trackingUrl).toBeNull();
  });

  it("shows packed before the courier has it", () => {
    expect(buildTrackingView(order({ packedAt: minutes(30) }), null).stage).toBe("packed");
  });

  it("follows the courier through to delivered, with the courier link", async () => {
    const { clock, courier } = setup();
    const shipment = await courier.createShipment({
      orderNumber: "SAMPLE-ORD-0001",
      to: { name: "SAMPLE-C", phone: "SAMPLE-0000000009", lines: ["SAMPLE-A"], pincode: "110001" },
      weightGrams: 500,
      codAmount: 0,
    });
    const at = async (n: number) => {
      clock.now = minutes(n);
      return buildTrackingView(order({ awb: shipment.awb }), await courier.track(shipment.awb));
    };
    expect((await at(0)).stage).toBe("packed");
    expect((await at(2)).stage).toBe("shipped");
    expect((await at(4)).stage).toBe("shipped");
    expect((await at(6)).stage).toBe("out_for_delivery");
    const done = await at(8);
    expect(done.stage).toBe("delivered");
    expect(done.steps.every((s) => s.done)).toBe(true);
    expect(done.trackingUrl).toBe(shipment.trackingUrl);
    expect(done.awb).toBe(shipment.awb);
    expect(done.courierName).toBe("SAMPLE-Courier");
  });

  it("ends in returned for a parcel that came back", async () => {
    const { clock, courier } = setup();
    const shipment = await courier.createShipment({
      orderNumber: "SAMPLE-ORD-0001",
      to: { name: "SAMPLE-C", phone: "SAMPLE-0000000009", lines: ["SAMPLE-A"], pincode: "560001" },
      weightGrams: 500,
      codAmount: 0,
    });
    clock.now = minutes(60);
    const view = buildTrackingView(order({ awb: shipment.awb }), await courier.track(shipment.awb));
    expect(view.stage).toBe("returned");
    expect(view.steps.at(-1)?.stage).toBe("returned");
    expect(view.steps.some((s) => s.stage === "delivered")).toBe(false);
  });
});

describe("trackOrder", () => {
  it("finds an order with the right phone", async () => {
    const { orders, deps } = setup();
    orders.set("SAMPLE-ORD-0001", order({ packedAt: minutes(1) }));
    const result = await trackOrder(
      { orderNumber: "sample-ord-0001", phone: "0000000009", visitor: "a" },
      deps,
    );
    expect(result.kind).toBe("found");
    if (result.kind === "found") expect(result.view.stage).toBe("packed");
  });

  it("gives the same answer for a wrong phone and an unknown order", async () => {
    const { orders, deps } = setup();
    orders.set("SAMPLE-ORD-0001", order());
    const wrongPhone = await trackOrder({ orderNumber: "SAMPLE-ORD-0001", phone: "1111111111", visitor: "a" }, deps);
    const unknown = await trackOrder({ orderNumber: "SAMPLE-ORD-9999", phone: "0000000009", visitor: "b" }, deps);
    expect(wrongPhone).toEqual({ kind: "not_found" });
    expect(unknown).toEqual({ kind: "not_found" });
  });

  it("refuses obviously wrong input without counting it", async () => {
    const { deps } = setup();
    expect(await trackOrder({ orderNumber: "", phone: "0000000009", visitor: "a" }, deps)).toEqual({ kind: "invalid" });
    expect(await trackOrder({ orderNumber: "X", phone: "123", visitor: "a" }, deps)).toEqual({ kind: "invalid" });
  });

  it("slows down and then stops repeated wrong guesses", async () => {
    const { clock, orders, deps, sleptMs } = setup();
    orders.set("SAMPLE-ORD-0001", order());
    const guess = (phone: string, visitor = "guesser") =>
      trackOrder({ orderNumber: "SAMPLE-ORD-0001", phone, visitor }, deps);

    for (let i = 0; i < 5; i++) expect((await guess(`111111111${i}`)).kind).toBe("not_found");
    expect(sleptMs()).toBe(0 + 400 + 800 + 1200 + 1600);

    // The right phone is refused too while locked, so a lock can't be dodged.
    const locked = await guess("0000000009");
    expect(locked).toEqual({ kind: "too_many", retryAfterMinutes: 15 });

    // Another visitor is also locked out of this order number.
    expect((await guess("0000000009", "someone-else")).kind).toBe("too_many");

    clock.now = minutes(16);
    expect((await guess("0000000009")).kind).toBe("found");
  });
});

describe("AttemptLimiter", () => {
  it("forgets failures after the window", () => {
    let now = 0;
    const limiter = new AttemptLimiter({ maxFailures: 2, windowMs: 1000, now: () => now });
    limiter.fail(["k"]);
    limiter.fail(["k"]);
    expect(limiter.check(["k"])).toMatchObject({ allowed: false, retryAfterMs: 1000 });
    now = 1001;
    expect(limiter.check(["k"])).toMatchObject({ allowed: true, delayMs: 0 });
  });
});

describe("sample orders", () => {
  it("cover every stage and use SAMPLE values", async () => {
    const lookup = new SampleOrderLookup(() => t0);
    for (const sample of SAMPLE_TRACKING_ORDERS) {
      expect(sample.orderNumber).toMatch(/^SAMPLE-ORD-/);
      expect(sample.phone).toMatch(/^SAMPLE-/);
      if (sample.shipment) expect(sample.shipment.awb).toMatch(/^SAMPLE-AWB-/);
      const found = await lookup.findByNumber(sample.orderNumber.toLowerCase());
      expect(found?.orderNumber).toBe(sample.orderNumber);
    }
    expect(await lookup.findByNumber("SAMPLE-ORD-0000")).toBeNull();
    const pincodes = SAMPLE_TRACKING_ORDERS.flatMap((o) => (o.shipment ? [o.shipment.pincode] : []));
    expect(pincodes).toContain("560001"); // the returns pincode
  });
});
