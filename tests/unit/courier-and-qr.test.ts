import { describe, expect, it } from "vitest";
import { MockCourier } from "@/lib/courier/mock";
import { batchUrl } from "@/lib/qr";

describe("MockCourier", () => {
  it("knows the sample pincodes", async () => {
    const courier = new MockCourier();
    expect((await courier.checkPincode("204101")).serviceable).toBe(true);
    expect((await courier.checkPincode("999999")).serviceable).toBe(false);
  });

  it("creates and tracks a shipment", async () => {
    const courier = new MockCourier();
    const shipment = await courier.createShipment("SAMPLE-ORDER-1", "110001");
    expect(shipment.awb).toMatch(/^SAMPLE-AWB-/);
    expect(await courier.track(shipment.awb)).toEqual(shipment);
  });
});

describe("batchUrl", () => {
  it("builds the batch page link from the base URL", () => {
    expect(batchUrl("SAMPLE-B001", "http://localhost:3000")).toBe(
      "http://localhost:3000/batch/SAMPLE-B001",
    );
    expect(batchUrl("SAMPLE-B001", "http://192.168.1.20:3000/")).toBe(
      "http://192.168.1.20:3000/batch/SAMPLE-B001",
    );
  });
});
