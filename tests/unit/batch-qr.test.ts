import { describe, expect, it } from "vitest";
import { batchQrPng, batchQrSvg, batchUrl, isLaptopOnlyBase } from "@/lib/qr";

describe("batch QR files (3.2)", () => {
  it("encodes the batch address as SVG", async () => {
    expect(batchUrl("SAMPLE-HALDI-2612-01", "http://192.168.1.20:3000")).toBe(
      "http://192.168.1.20:3000/batch/SAMPLE-HALDI-2612-01",
    );
    const svg = await batchQrSvg("SAMPLE-HALDI-2612-01", "http://192.168.1.20:3000");
    expect(svg).toMatch(/^<svg[\s\S]*<\/svg>\s*$/);
    // Same batch and base always give the same file, so a reprint matches.
    expect(await batchQrSvg("SAMPLE-HALDI-2612-01", "http://192.168.1.20:3000")).toBe(svg);
    expect(await batchQrSvg("SAMPLE-HING-2612-01", "http://192.168.1.20:3000")).not.toBe(svg);
    // Only the base changes for production.
    expect(await batchQrSvg("SAMPLE-HALDI-2612-01", "https://example.com")).not.toBe(svg);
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
