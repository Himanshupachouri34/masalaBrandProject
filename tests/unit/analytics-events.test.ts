import { describe, expect, it } from "vitest";
import { EVENT_NAMES, eventPagePath, looksPersonal, validateEvent } from "@/lib/analytics/events";

describe("analytics events (10.1)", () => {
  it("covers the six key events from the plan", () => {
    expect(EVENT_NAMES.sort()).toEqual(
      ["add_to_cart", "checkout_started", "lab_report_viewed", "product_viewed", "purchase", "whatsapp_clicked"].sort(),
    );
  });

  it("accepts each event with its own fields", () => {
    expect(validateEvent("product_viewed", { productSlug: "SAMPLE-haldi" }).ok).toBe(true);
    expect(
      validateEvent("add_to_cart", { productSlug: "SAMPLE-haldi", packSize: "100g", quantity: 2, valuePaise: 29800 }).ok,
    ).toBe(true);
    expect(validateEvent("checkout_started", { itemCount: 3, valuePaise: 44700 }).ok).toBe(true);
    expect(validateEvent("purchase", { orderReference: "ORD-000001", valuePaise: 44700, currency: "INR" }).ok).toBe(true);
    expect(validateEvent("lab_report_viewed", { batchCode: "SAMPLE-HAL-2612-01" }).ok).toBe(true);
    expect(validateEvent("whatsapp_clicked", { pagePath: "/en/products/SAMPLE-haldi" }).ok).toBe(true);
  });

  it("refuses any field that is not on the event's list, so customer details can't be added", () => {
    const result = validateEvent("purchase", {
      orderReference: "ORD-000001",
      valuePaise: 100,
      currency: "INR",
      email: "SAMPLE-asha@sample.invalid",
    } as never);
    expect(result.ok).toBe(false);
  });

  it("refuses text that looks like an email or a phone number", () => {
    expect(validateEvent("whatsapp_clicked", { pagePath: "/en/9876543210" }).ok).toBe(false);
    expect(validateEvent("product_viewed", { productSlug: "98765-43210" }).ok).toBe(false);
    expect(looksPersonal("asha@example.com")).toBe(true);
    expect(looksPersonal("+91 98765 43210")).toBe(true);
    expect(looksPersonal("ORD-000001")).toBe(false);
    expect(looksPersonal("SAMPLE-haldi")).toBe(false);
  });

  it("refuses wrong types, a non-INR currency and negative money", () => {
    expect(validateEvent("purchase", { orderReference: "ORD-000001", valuePaise: 1, currency: "USD" } as never).ok).toBe(false);
    expect(validateEvent("checkout_started", { itemCount: 1, valuePaise: -5 }).ok).toBe(false);
    expect(validateEvent("add_to_cart", { productSlug: "x", packSize: "100g", quantity: 0, valuePaise: 1 }).ok).toBe(false);
  });

  it("keeps only the path of a page: no query, no hash, no order id", () => {
    expect(eventPagePath("/en/products/SAMPLE-haldi")).toBe("/en/products/SAMPLE-haldi");
    expect(eventPagePath("/en/pay/cmabc123/result")).toBe("/en/pay/:orderId/result");
    expect(eventPagePath("/hi/sample-whatsapp?text=hello")).toBe("/hi/sample-whatsapp");
    expect(eventPagePath("/en/a b#x")).toBe("/");
  });
});
