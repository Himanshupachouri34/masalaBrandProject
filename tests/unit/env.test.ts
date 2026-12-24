import { describe, expect, it } from "vitest";
import { parseEnv } from "@/lib/env";

const base = { DATABASE_URL: "postgresql://u:p@localhost:5432/db" };

describe("parseEnv", () => {
  it("fills defaults", () => {
    const env = parseEnv(base);
    expect(env.QR_BASE_URL).toBe("http://localhost:3000");
    expect(env.COURIER_PROVIDER).toBe("mock");
    expect(env.SITE_URL).toBe("http://localhost:3000");
    expect(env.FAILED_PAYMENT_REMINDER_DELAY_MINUTES).toBe(0);
    expect(env.MOCK_COURIER_STEP_MINUTES).toBe(2);
  });

  it("accepts Razorpay test keys", () => {
    expect(parseEnv({ ...base, RAZORPAY_KEY_ID: "rzp_test_abc" }).RAZORPAY_KEY_ID).toBe(
      "rzp_test_abc",
    );
  });

  it("refuses Razorpay live keys", () => {
    expect(() => parseEnv({ ...base, RAZORPAY_KEY_ID: "rzp_live_abc" })).toThrow(/test keys/);
  });

  it("reads the mock courier step from text", () => {
    expect(parseEnv({ ...base, MOCK_COURIER_STEP_MINUTES: "0" }).MOCK_COURIER_STEP_MINUTES).toBe(0);
    expect(() => parseEnv({ ...base, MOCK_COURIER_STEP_MINUTES: "-1" })).toThrow(/MOCK_COURIER_STEP_MINUTES/);
  });

  it("uses the mock payment gateway by default", () => {
    expect(parseEnv(base).PAYMENT_PROVIDER).toBe("mock");
  });

  it("needs both Razorpay test keys for the razorpay gateway", () => {
    expect(() => parseEnv({ ...base, PAYMENT_PROVIDER: "razorpay" })).toThrow(/PAYMENT_PROVIDER/);
    expect(
      parseEnv({
        ...base,
        PAYMENT_PROVIDER: "razorpay",
        RAZORPAY_KEY_ID: "rzp_test_abc",
        RAZORPAY_KEY_SECRET: "secret",
      }).PAYMENT_PROVIDER,
    ).toBe("razorpay");
  });

  it("reads the failed-payment reminder delay in minutes", () => {
    expect(
      parseEnv({ ...base, FAILED_PAYMENT_REMINDER_DELAY_MINUTES: "30" })
        .FAILED_PAYMENT_REMINDER_DELAY_MINUTES,
    ).toBe(30);
  });

  it("refuses a negative or fractional reminder delay", () => {
    expect(() => parseEnv({ ...base, FAILED_PAYMENT_REMINDER_DELAY_MINUTES: "-1" })).toThrow(
      /FAILED_PAYMENT_REMINDER_DELAY_MINUTES/,
    );
    expect(() => parseEnv({ ...base, FAILED_PAYMENT_REMINDER_DELAY_MINUTES: "1.5" })).toThrow(
      /FAILED_PAYMENT_REMINDER_DELAY_MINUTES/,
    );
  });

  it("takes the invoice seller's GST state code, defaulting to Uttar Pradesh", () => {
    expect(parseEnv(base).INVOICE_SELLER_STATE_CODE).toBe("09");
    expect(parseEnv({ ...base, INVOICE_SELLER_STATE_CODE: "27" }).INVOICE_SELLER_STATE_CODE).toBe("27");
    expect(() => parseEnv({ ...base, INVOICE_SELLER_STATE_CODE: "UP" })).toThrow(/two-digit/);
  });

  it("explains a missing database URL", () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
  });
});
