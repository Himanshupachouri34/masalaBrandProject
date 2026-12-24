import { describe, expect, it } from "vitest";
import { InMemoryShipmentStore, MockCourier, sampleRate, simulateEvents } from "@/lib/courier/mock";
import { escapeHtml, renderLabelPage, renderTrackingPage } from "@/lib/courier/mock-pages";
import { currentStatus, type CreateShipmentInput } from "@/lib/courier/types";

const booked = new Date("2026-12-24T10:00:00Z");
const minutes = (n: number) => new Date(booked.getTime() + n * 60_000);

function courierAt(clock: { now: Date }) {
  return new MockCourier({
    store: new InMemoryShipmentStore(),
    siteUrl: "http://localhost:3000/",
    stepMinutes: 2,
    now: () => clock.now,
  });
}

const order = (pincode: string, codAmount = 0): CreateShipmentInput => ({
  orderNumber: "SAMPLE-ORD-0001",
  to: { name: "SAMPLE-Customer", phone: "SAMPLE-9999999999", lines: ["SAMPLE-House 1"], pincode },
  weightGrams: 750,
  codAmount,
});

describe("MockCourier pincodes and rates", () => {
  const courier = courierAt({ now: booked });

  it("knows the sample pincodes", async () => {
    expect(await courier.checkPincode("204101")).toEqual({
      pincode: "204101",
      serviceable: true,
      codAvailable: true,
      estimatedDays: 2,
    });
    expect((await courier.checkPincode("400001")).codAvailable).toBe(false);
    expect((await courier.checkPincode("999999")).serviceable).toBe(false);
  });

  it("prices by weight and distance, in paise", () => {
    expect(sampleRate(500, 2, false).price).toBe(4000);
    expect(sampleRate(501, 2, false).price).toBe(7000);
    expect(sampleRate(1000, 3, false).price).toBe(7500);
    expect(sampleRate(500, 2, true).codFee).toBe(3000);
    expect(() => sampleRate(0, 2, false)).toThrow(RangeError);
  });

  it("offers no rate where it can't deliver or can't collect cash", async () => {
    expect(await courier.getRates({ pincode: "999999", weightGrams: 500, cod: false })).toEqual([]);
    expect(await courier.getRates({ pincode: "400001", weightGrams: 500, cod: true })).toEqual([]);
    const [rate] = await courier.getRates({ pincode: "110001", weightGrams: 500, cod: true });
    expect(rate).toMatchObject({ serviceName: "SAMPLE-Surface", price: 4500, codFee: 3000, estimatedDays: 3 });
  });
});

describe("MockCourier shipments", () => {
  it("books a shipment with tracking and label links", async () => {
    const courier = courierAt({ now: booked });
    const shipment = await courier.createShipment(order("110001"));
    expect(shipment.awb).toMatch(/^SAMPLE-AWB-\d{10}$/);
    expect(shipment.trackingUrl).toBe(`http://localhost:3000/api/mock-courier/track/${shipment.awb}`);
    expect(shipment.labelUrl).toBe(`http://localhost:3000/api/mock-courier/label/${shipment.awb}`);
    expect(currentStatus(shipment)).toBe("created");
    expect(await courier.track(shipment.awb)).toEqual(shipment);
    expect(await courier.track("SAMPLE-AWB-0000000000")).toBeNull();
  });

  it("refuses unserved pincodes and COD where it isn't offered", async () => {
    const courier = courierAt({ now: booked });
    await expect(courier.createShipment(order("999999"))).rejects.toThrow(/not serviceable/);
    await expect(courier.createShipment(order("400001", 29900))).rejects.toThrow(/Cash on delivery/);
    await expect(courier.createShipment({ ...order("110001"), weightGrams: 0 })).rejects.toThrow(RangeError);
  });

  it("moves the parcel along one status per step", async () => {
    const clock = { now: booked };
    const courier = courierAt(clock);
    const { awb } = await courier.createShipment(order("204101"));

    const statusAt = async (n: number) => {
      clock.now = minutes(n);
      return currentStatus((await courier.track(awb))!);
    };
    expect(await statusAt(1)).toBe("created");
    expect(await statusAt(2)).toBe("picked_up");
    expect(await statusAt(4)).toBe("in_transit");
    expect(await statusAt(6)).toBe("out_for_delivery");
    expect(await statusAt(8)).toBe("delivered");
    expect(await statusAt(600)).toBe("delivered");
  });

  it("sends parcels to the returns pincode back", () => {
    const events = simulateEvents({ ...order("560001"), createdAt: booked }, minutes(60), 2);
    expect(events.map((e) => e.status)).toEqual([
      "created",
      "picked_up",
      "in_transit",
      "out_for_delivery",
      "returned",
    ]);
    expect(events[4].at).toEqual(minutes(8));
  });

  it("jumps to the last status when the step is 0", () => {
    const events = simulateEvents({ ...order("110001"), createdAt: booked }, booked, 0);
    expect(events.at(-1)?.status).toBe("delivered");
  });

  it("gives the packer a label with the COD amount", async () => {
    const courier = courierAt({ now: booked });
    const { awb } = await courier.createShipment(order("204101", 29900));
    const label = await courier.getLabel(awb);
    expect(label).toMatchObject({ awb, orderNumber: "SAMPLE-ORD-0001", codAmount: 29900, weightGrams: 750 });
    expect(label?.from.name).toMatch(/^SAMPLE-/);
    expect(renderLabelPage(label!)).toContain("COLLECT ₹299.00");
    expect(await courier.getLabel("nope")).toBeNull();
  });
});

describe("mock courier pages", () => {
  it("escapes what customers typed", async () => {
    expect(escapeHtml(`<script>"x"&'y'</script>`)).toBe("&lt;script&gt;&quot;x&quot;&amp;&#39;y&#39;&lt;/script&gt;");
    const courier = courierAt({ now: booked });
    const { awb } = await courier.createShipment({
      ...order("110001"),
      to: { ...order("110001").to, name: "<img src=x onerror=alert(1)>" },
    });
    const html = renderLabelPage((await courier.getLabel(awb))!);
    expect(html).not.toContain("<img");
  });

  it("shows the newest tracking event first", async () => {
    const clock = { now: booked };
    const courier = courierAt(clock);
    const { awb } = await courier.createShipment(order("110001"));
    clock.now = minutes(4);
    const html = renderTrackingPage((await courier.track(awb))!);
    expect(html.indexOf("In transit")).toBeLessThan(html.indexOf("Shipment booked"));
    expect(html).toContain("SAMPLE: mock courier");
  });
});
