import { describe, expect, it, vi } from "vitest";
import {
  mapRazorpayMethod,
  RazorpayError,
  RazorpayGateway,
  verifyCheckoutSignature,
} from "@/lib/payments/razorpay";

const KEY_ID = "rzp_test_SAMPLEKEY";
const KEY_SECRET = "test_secret_123";

// HMAC-SHA256("order_ABC123|pay_XYZ789", "test_secret_123"), worked out separately.
const GOOD_SIGNATURE = "90511c59f2aa7699da2a34ba3a75734d33a8a58fb5d02eedd9bda84fe5f42f99";

const inr = (amountPaise: number) => ({ amountPaise, currency: "INR" as const });

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("verifyCheckoutSignature", () => {
  const base = { providerOrderId: "order_ABC123", providerPaymentId: "pay_XYZ789", keySecret: KEY_SECRET };

  it("accepts Razorpay's signature", () => {
    expect(verifyCheckoutSignature({ ...base, signature: GOOD_SIGNATURE })).toBe(true);
  });

  it("refuses a signature for another payment", () => {
    expect(
      verifyCheckoutSignature({ ...base, providerPaymentId: "pay_OTHER", signature: GOOD_SIGNATURE }),
    ).toBe(false);
  });

  it("refuses junk without throwing", () => {
    expect(verifyCheckoutSignature({ ...base, signature: "not-a-signature" })).toBe(false);
    expect(verifyCheckoutSignature({ ...base, signature: "" })).toBe(false);
  });
});

describe("mapRazorpayMethod", () => {
  it("tells UPI intent, QR and collect apart", () => {
    expect(mapRazorpayMethod({ method: "upi", upi: { flow: "intent" } })).toBe("upi_intent");
    expect(mapRazorpayMethod({ method: "upi", upi: { flow: "qr" } })).toBe("upi_qr");
    expect(mapRazorpayMethod({ method: "upi", upi: { flow: "collect" } })).toBe("upi_collect");
    expect(mapRazorpayMethod({ method: "upi" })).toBe("upi");
  });

  it("maps cards and net banking", () => {
    expect(mapRazorpayMethod({ method: "card" })).toBe("card");
    expect(mapRazorpayMethod({ method: "netbanking" })).toBe("netbanking");
    expect(mapRazorpayMethod({ method: "emi" })).toBe("unknown");
  });
});

describe("RazorpayGateway", () => {
  it("refuses live keys", () => {
    expect(() => new RazorpayGateway("rzp_live_abc", KEY_SECRET)).toThrow(/test keys/);
    expect(() => new RazorpayGateway(KEY_ID, "")).toThrow(/SECRET/);
  });

  it("creates an order in paise with basic auth", async () => {
    const fetch = vi.fn(async () => json({ id: "order_1", amount: 14900, currency: "INR" }));
    const gateway = new RazorpayGateway(KEY_ID, KEY_SECRET, fetch);

    const order = await gateway.createOrder({ amountPaise: 14900, receipt: "ORD-000001" });

    expect(order).toEqual({ providerOrderId: "order_1", amountPaise: 14900, currency: "INR" });
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.razorpay.com/v1/orders");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toEqual({
      amount: 14900,
      currency: "INR",
      receipt: "ORD-000001",
    });
    const auth = (init.headers as Record<string, string>).Authorization;
    expect(Buffer.from(auth.replace("Basic ", ""), "base64").toString()).toBe(`${KEY_ID}:${KEY_SECRET}`);
  });

  it("reports a captured UPI payment even after an earlier failed try", async () => {
    const fetch = vi.fn(async () =>
      json({
        items: [
          { id: "pay_fail", status: "failed", method: "card", amount: 14900, currency: "INR", created_at: 1, error_description: "Card declined" },
          { id: "pay_ok", status: "captured", method: "upi", upi: { flow: "intent" }, amount: 14900, currency: "INR", created_at: 2 },
        ],
      }),
    );
    const gateway = new RazorpayGateway(KEY_ID, KEY_SECRET, fetch);

    expect(await gateway.getOrderPayment("order_1", inr(14900))).toEqual({
      status: "captured",
      providerPaymentId: "pay_ok",
      method: "upi_intent",
      failureReason: null,
    });
    expect((fetch.mock.calls[0] as unknown as [string])[0]).toBe(
      "https://api.razorpay.com/v1/orders/order_1/payments",
    );
  });

  it("captures an authorized payment", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        json({ items: [{ id: "pay_auth", status: "authorized", method: "netbanking", amount: 500, currency: "INR" }] }),
      )
      .mockResolvedValueOnce(json({ id: "pay_auth", status: "captured" }));
    const gateway = new RazorpayGateway(KEY_ID, KEY_SECRET, fetch);

    const result = await gateway.getOrderPayment("order_2", inr(500));

    expect(result.status).toBe("captured");
    expect(result.method).toBe("netbanking");
    const [url, init] = fetch.mock.calls[1] as [string, RequestInit];
    expect(url).toBe("https://api.razorpay.com/v1/payments/pay_auth/capture");
    expect(JSON.parse(init.body as string)).toEqual({ amount: 500, currency: "INR" });
  });

  it("treats a captured payment for the wrong amount as failed", async () => {
    const fetch = vi.fn(async () =>
      json({ items: [{ id: "pay_less", status: "captured", method: "upi", amount: 100, currency: "INR" }] }),
    );
    const result = await new RazorpayGateway(KEY_ID, KEY_SECRET, fetch).getOrderPayment(
      "order_5",
      inr(14900),
    );
    expect(result).toEqual({
      status: "failed",
      providerPaymentId: "pay_less",
      method: "upi",
      failureReason: "Paid ₹1.00, but the order is for ₹149.00",
    });
  });

  it("treats a payment in another currency as failed", async () => {
    const fetch = vi.fn(async () =>
      json({ items: [{ id: "pay_usd", status: "captured", method: "card", amount: 14900, currency: "USD" }] }),
    );
    const result = await new RazorpayGateway(KEY_ID, KEY_SECRET, fetch).getOrderPayment(
      "order_6",
      inr(14900),
    );
    expect(result.status).toBe("failed");
    expect(result.failureReason).toBe("Paid in USD, but the order is in INR");
  });

  it("never captures an authorized payment for the wrong amount", async () => {
    const fetch = vi.fn(async () =>
      json({ items: [{ id: "pay_auth", status: "authorized", method: "card", amount: 999, currency: "INR" }] }),
    );
    const result = await new RazorpayGateway(KEY_ID, KEY_SECRET, fetch).getOrderPayment(
      "order_7",
      inr(500),
    );
    expect(result.status).toBe("failed");
    expect(fetch).toHaveBeenCalledTimes(1); // no capture call
  });

  it("reports the latest failure with its reason", async () => {
    const fetch = vi.fn(async () =>
      json({
        items: [
          { id: "pay_a", status: "failed", method: "card", amount: 1, currency: "INR", created_at: 1, error_description: "Old" },
          { id: "pay_b", status: "failed", method: "upi", amount: 1, currency: "INR", created_at: 5, error_description: "UPI declined" },
        ],
      }),
    );
    const result = await new RazorpayGateway(KEY_ID, KEY_SECRET, fetch).getOrderPayment("order_3", inr(1));
    expect(result).toEqual({
      status: "failed",
      providerPaymentId: "pay_b",
      method: "upi",
      failureReason: "UPI declined",
    });
  });

  it("reports pending when nothing was tried", async () => {
    const fetch = vi.fn(async () => json({ items: [] }));
    const result = await new RazorpayGateway(KEY_ID, KEY_SECRET, fetch).getOrderPayment("order_4", inr(1));
    expect(result.status).toBe("pending");
  });

  it("refunds the full amount", async () => {
    const fetch = vi.fn(async () => json({ id: "rfnd_1" }));
    const gateway = new RazorpayGateway(KEY_ID, KEY_SECRET, fetch);
    expect(await gateway.refund("pay_ok", 14900)).toEqual({ providerRefundId: "rfnd_1" });
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.razorpay.com/v1/payments/pay_ok/refund");
    expect(JSON.parse(init.body as string)).toEqual({ amount: 14900 });
  });

  it("passes on Razorpay's error message", async () => {
    const fetch = vi.fn(async () => json({ error: { description: "Authentication failed" } }, 401));
    const gateway = new RazorpayGateway(KEY_ID, KEY_SECRET, fetch);
    await expect(gateway.createOrder({ amountPaise: 100, receipt: "x" })).rejects.toEqual(
      new RazorpayError("Authentication failed", 401),
    );
  });
});
