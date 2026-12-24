import { describe, expect, it } from "vitest";
import { batchUrl } from "@/lib/qr";

// The mock courier's own tests are in mock-courier.test.ts.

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
