import { describe, expect, it, vi } from "vitest";
import { payPagePath, startPaymentForCheckout, type HandoffDeps } from "@/lib/payments/checkout-handoff";

const details = { name: "SAMPLE-Asha", phone: "9876543210", email: "SAMPLE-asha@sample.invalid" };

function fakeDeps(id = "ord_1") {
  const createOrder = vi.fn<HandoffDeps["createOrder"]>(async () => ({ id }));
  return { createOrder };
}

describe("startPaymentForCheckout", () => {
  it("creates the order with the locked total and sends the shopper to the pay page", async () => {
    const deps = fakeDeps("ord_42");
    const result = await startPaymentForCheckout(
      { details, amountPaise: 29800, cartToken: "SAMPLE-cart-1", locale: "hi" },
      deps,
    );
    expect(result).toEqual({ status: "redirect", url: "/hi/pay/ord_42" });
    expect(deps.createOrder).toHaveBeenCalledWith({
      amountPaise: 29800,
      customerName: "SAMPLE-Asha",
      customerPhone: "9876543210",
      customerEmail: "SAMPLE-asha@sample.invalid",
      cartToken: "SAMPLE-cart-1",
      locale: "hi",
    });
  });

  it.each([0, 99, 149.5, -100, 10_000_001])("refuses a total of %s paise", async (amountPaise) => {
    const deps = fakeDeps();
    await expect(
      startPaymentForCheckout({ details, amountPaise, cartToken: "t", locale: "en" }, deps),
    ).rejects.toThrow(RangeError);
    expect(deps.createOrder).not.toHaveBeenCalled();
  });

  it("needs the cart token for the reminder link", async () => {
    const deps = fakeDeps();
    await expect(
      startPaymentForCheckout({ details, amountPaise: 500, cartToken: "", locale: "en" }, deps),
    ).rejects.toThrow(/cart token/);
  });
});

describe("payPagePath", () => {
  it("keeps the language and encodes the id", () => {
    expect(payPagePath("en", "abc")).toBe("/en/pay/abc");
    expect(payPagePath("hi", "a/b")).toBe("/hi/pay/a%2Fb");
  });
});
