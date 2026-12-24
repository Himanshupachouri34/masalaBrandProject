import { describe, expect, it } from "vitest";
import { anySample, isSampleValue, withoutSamplePrefix } from "@/lib/sample";

describe("sample markers", () => {
  it("spots the SAMPLE- prefix", () => {
    expect(isSampleValue("SAMPLE-GSTIN-000")).toBe(true);
    expect(isSampleValue("  SAMPLE-x")).toBe(true);
    expect(isSampleValue("Sample text")).toBe(false);
    expect(isSampleValue("")).toBe(false);
    expect(isSampleValue(undefined)).toBe(false);
  });

  it("strips the prefix for display", () => {
    expect(withoutSamplePrefix("SAMPLE-Haldi (Turmeric)")).toBe("Haldi (Turmeric)");
    expect(withoutSamplePrefix("Haldi")).toBe("Haldi");
  });

  it("tells whether any value is a sample", () => {
    expect(anySample("real", "SAMPLE-x")).toBe(true);
    expect(anySample("real", undefined)).toBe(false);
  });
});
