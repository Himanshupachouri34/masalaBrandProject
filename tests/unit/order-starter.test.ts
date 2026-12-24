import { describe, expect, it } from "vitest";
import { buildOrderData } from "@/lib/checkout/order-starter";

describe("checkout hands the order to payment (2.3)", () => {
  it("stores the guest's details, address, cart and the locked total", () => {
    const data = buildOrderData({
      lines: [{ skuId: "TEST-HALDI-100G", quantity: 2 }],
      details: {
        name: "Test Shopper",
        phone: "9876543210",
        email: "shopper@example.test",
        addressLine1: "12 Test Lane",
        addressLine2: "",
        city: "Hathras",
        state: "Uttar Pradesh",
        pincode: "204101",
      },
      amountPaise: 34700,
      shippingPaise: 4900,
      codFeePaise: 0,
      cartToken: "x".repeat(43),
      locale: "hi",
      marketingOptIn: false,
      paymentMethod: "online",
    });
    expect(data).toEqual({
      amountPaise: 34700,
      shippingPaise: 4900,
      codFeePaise: 0,
      customerName: "Test Shopper",
      customerPhone: "9876543210",
      customerEmail: "shopper@example.test",
      shippingAddress: "12 Test Lane",
      shippingCity: "Hathras",
      shippingState: "Uttar Pradesh",
      shippingPincode: "204101",
      cartLines: '[{"skuId":"TEST-HALDI-100G","quantity":2}]',
      cartToken: "x".repeat(43),
      locale: "hi",
      marketingOptIn: false,
      paymentMethod: "online",
    });
  });

  it("places a COD order as cod_pending in the create, with its fee and shipping", () => {
    const data = buildOrderData({
      lines: [{ skuId: "TEST-HALDI-100G", quantity: 1 }],
      details: {
        name: "Test Shopper",
        phone: "9876543210",
        email: "shopper@example.test",
        addressLine1: "12 Test Lane",
        addressLine2: "",
        city: "Hathras",
        state: "Uttar Pradesh",
        pincode: "204101",
      },
      amountPaise: 22800,
      shippingPaise: 4900,
      codFeePaise: 3000,
      cartToken: "x".repeat(43),
      locale: "en",
      marketingOptIn: false,
      paymentMethod: "cod",
    });
    expect(data).toMatchObject({ status: "cod_pending", paymentMethod: "cod", codFeePaise: 3000, shippingPaise: 4900 });
  });
});
