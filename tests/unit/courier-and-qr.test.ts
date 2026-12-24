import { describe, expect, it } from "vitest";
import { MockCourier } from "@/lib/courier/mock";
import { batchQrPng, batchQrSvg, batchUrl, isLaptopOnlyBase } from "@/lib/qr";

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

describe("batch QR files", () => {
  it("encodes the batch address as SVG", async () => {
    const svg = await batchQrSvg("SAMPLE-HALDI-2612-01", "http://192.168.1.20:3000");
    expect(svg).toMatch(/^<svg[\s\S]*<\/svg>\s*$/);
    // Same batch and base always give the same file, so a reprint matches.
    expect(await batchQrSvg("SAMPLE-HALDI-2612-01", "http://192.168.1.20:3000")).toBe(svg);
    expect(await batchQrSvg("SAMPLE-HING-2612-01", "http://192.168.1.20:3000")).not.toBe(svg);
  });

  it("makes a PNG", async () => {
    const png = await batchQrPng("SAMPLE-HALDI-2612-01", "http://localhost:3000");
    expect([...png.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
  });

  it("spots a base a phone can't open", () => {
    expect(isLaptopOnlyBase("http://localhost:3000")).toBe(true);
    expect(isLaptopOnlyBase("http://127.0.0.1:3000")).toBe(true);
    expect(isLaptopOnlyBase("http://192.168.1.20:3000")).toBe(false);
    expect(isLaptopOnlyBase("https://example.com")).toBe(false);
  });
});
