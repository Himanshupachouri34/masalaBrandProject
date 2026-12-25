import { describe, expect, it, vi } from "vitest";
import { localeOfPath, pathDecodesCleanly } from "@/lib/url/path";

describe("pathDecodesCleanly", () => {
  it("accepts ordinary and properly escaped paths", () => {
    expect(pathDecodesCleanly("/en/batch/SAMPLE-HALDI-2612-01")).toBe(true);
    expect(pathDecodesCleanly("/en/batch/sample%20haldi")).toBe(true);
    expect(pathDecodesCleanly("/hi/%E0%A4%B9%E0%A4%B2%E0%A5%8D%E0%A4%A6%E0%A5%80")).toBe(true);
    expect(pathDecodesCleanly("/")).toBe(true);
  });

  it("spots a malformed escape", () => {
    expect(pathDecodesCleanly("/en/batch/%E0%A4%A")).toBe(false);
    expect(pathDecodesCleanly("/en/pay/%")).toBe(false);
    expect(pathDecodesCleanly("/api/batches/%ZZ/report")).toBe(false);
  });
});

describe("localeOfPath", () => {
  const locales = ["en", "hi"] as const;
  it("keeps the page's language for the 404 page", () => {
    expect(localeOfPath("/hi/batch/%E0%A4", locales, "en")).toBe("hi");
    expect(localeOfPath("/en/batch/%E0", locales, "en")).toBe("en");
    expect(localeOfPath("/batch/%E0", locales, "en")).toBe("en");
  });
});

describe("pathDecodesCleanly only treats URIError as a bad address", () => {
  it("rethrows any other error", () => {
    const spy = vi.spyOn(globalThis, "decodeURIComponent").mockImplementation(() => {
      throw new TypeError("boom");
    });
    try {
      expect(() => pathDecodesCleanly("/en/batch/SAMPLE-B001")).toThrow(TypeError);
    } finally {
      spy.mockRestore();
    }
  });
});
