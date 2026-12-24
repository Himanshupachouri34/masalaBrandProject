import { describe, expect, it } from "vitest";
import {
  canDispatch,
  COD_MAX_ATTEMPTS,
  codOption,
  type CodSettings,
  confirmCodCode,
  newCodCode,
  parseCodSettings,
  startCodConfirmation,
} from "@/lib/checkout/cod";

const on: CodSettings = {
  enabled: true,
  feePaise: 3000,
  maxOrderPaise: 200000,
  blockedPincodes: new Set(["110001"]),
  sample: false,
};
const order = { pincode: "204101", courierCodAvailable: true, orderValuePaise: 50000 };

describe("COD is off by default", () => {
  it("is off with no settings at all", () => {
    expect(parseCodSettings({}).enabled).toBe(false);
    expect(codOption(parseCodSettings({}), order)).toEqual({ offered: false, reason: "off" });
  });

  it("stays off when switched on without a fee or cap", () => {
    expect(parseCodSettings({ codEnabled: "true" }).enabled).toBe(false);
  });

  it("is off with the seeded sample settings", () => {
    const seeded = parseCodSettings({
      codEnabled: "SAMPLE-false",
      codFeePaise: "SAMPLE-3000",
      codMaxOrderPaise: "SAMPLE-200000",
      codBlockedPincodes: "SAMPLE-110001",
    });
    expect(seeded.enabled).toBe(false);
    expect(seeded.sample).toBe(true);
    expect([...seeded.blockedPincodes]).toEqual(["110001"]);
  });

  it("turns on only when admin switches it on", () => {
    const settings = parseCodSettings({ codEnabled: "true", codFeePaise: "3000", codMaxOrderPaise: "200000" });
    expect(codOption(settings, order)).toEqual({ offered: true, feePaise: 3000, capPaise: 200000 });
  });
});

describe("COD controls when on", () => {
  it("shows the fee up front so it can go into the total before the pay button", () => {
    expect(codOption(on, order)).toEqual({ offered: true, feePaise: 3000, capPaise: 200000 });
  });

  it("hides COD for blocked pincodes", () => {
    expect(codOption(on, { ...order, pincode: "110001" })).toEqual({ offered: false, reason: "blocked_pincode" });
  });

  it("hides COD where the courier can't collect cash", () => {
    expect(codOption(on, { ...order, courierCodAvailable: false })).toEqual({ offered: false, reason: "courier" });
  });

  it("hides COD above the order cap", () => {
    expect(codOption(on, { ...order, orderValuePaise: 200000 }).offered).toBe(true);
    // Shown with the cap and fee up front, not hidden.
    expect(codOption(on, { ...order, orderValuePaise: 200001 })).toEqual({
      offered: false,
      reason: "over_cap",
      capPaise: 200000,
      feePaise: 3000,
    });
  });
});

describe("confirmation before dispatch", () => {
  it("makes 6-digit codes", () => {
    for (let i = 0; i < 200; i++) expect(newCodCode()).toMatch(/^\d{6}$/);
  });

  it("confirms with the right code and allows dispatch", () => {
    const state = startCodConfirmation("TEST-ORDER-1", "123456");
    expect(state.codeHash).not.toContain("123456");
    const result = confirmCodCode(state, "123456", new Date("2026-12-24T10:00:00Z"));
    expect(result.ok).toBe(true);
    expect(canDispatch({ paymentMethod: "cod", codConfirmedAt: result.state.confirmedAt })).toBe(true);
  });

  it("does not dispatch an unconfirmed COD order", () => {
    expect(canDispatch({ paymentMethod: "cod", codConfirmedAt: null })).toBe(false);
    expect(canDispatch({ paymentMethod: "online", codConfirmedAt: null })).toBe(true);
  });

  it("a code for one order doesn't confirm another", () => {
    const other = startCodConfirmation("TEST-ORDER-2", "123456");
    expect(confirmCodCode({ ...other, orderId: "TEST-ORDER-3" }, "123456").ok).toBe(false);
  });

  it("locks after too many wrong codes", () => {
    let state = startCodConfirmation("TEST-ORDER-1", "123456");
    for (let i = 0; i < COD_MAX_ATTEMPTS; i++) {
      const result = confirmCodCode(state, "000000");
      expect(result.ok).toBe(false);
      state = result.state;
    }
    expect(confirmCodCode(state, "123456")).toMatchObject({ ok: false, reason: "too_many_attempts" });
  });
});

describe("COD confirmation email", () => {
  it("goes through the mailer with the code, in the shopper's language", async () => {
    const { createCodCodeSender, renderCodCodeEmail } = await import("@/lib/checkout/cod-mail");
    const sent: { to: string; subject: string; text: string }[] = [];
    const sender = createCodCodeSender({
      async send(message) {
        sent.push(message);
        return { messageId: "test-1" };
      },
    });
    await sender.send({ email: "shopper@example.test", name: "Test", locale: "en" }, "ORD-000007", "042917");
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe("shopper@example.test");
    expect(sent[0].subject).toContain("ORD-000007");
    expect(sent[0].text).toContain("042917");
    expect(sent[0].text).toContain("SAMPLE");
    expect(renderCodCodeEmail({ email: "a@example.test", name: "<b>", locale: "hi" }, "ORD-1", "111111").html).not.toContain(
      "<b>",
    );
  });
});

describe("COD rules apply in a fixed order, first match only", () => {
  it("checks delivery first, then the block list, then the value cap", async () => {
    const { COD_RULE_ORDER } = await import("@/lib/checkout/cod");
    expect(COD_RULE_ORDER).toEqual(["off", "courier", "blocked_pincode", "over_cap"]);
    const everythingFails = { pincode: "110001", courierCodAvailable: false, orderValuePaise: 999999 };
    expect(codOption({ ...on, enabled: false }, everythingFails)).toEqual({ offered: false, reason: "off" });
    expect(codOption(on, everythingFails)).toEqual({ offered: false, reason: "courier" });
    expect(codOption(on, { ...everythingFails, courierCodAvailable: true })).toEqual({
      offered: false,
      reason: "blocked_pincode",
    });
    expect(codOption(on, { ...everythingFails, courierCodAvailable: true, pincode: "204101" })).toEqual({
      offered: false,
      reason: "over_cap",
      capPaise: 200000,
      feePaise: 3000,
    });
  });

  it("each seeded mock-courier pincode triggers exactly one rule", async () => {
    const { InMemoryShipmentStore, MockCourier } = await import("@/lib/courier/mock");
    const courier = new MockCourier({ store: new InMemoryShipmentStore(), siteUrl: "http://localhost:3000", stepMinutes: 2 });
    const seeded = parseCodSettings({
      codEnabled: "true", // as if admin switched COD on
      codFeePaise: "SAMPLE-3000",
      codMaxOrderPaise: "SAMPLE-200000",
      codBlockedPincodes: "SAMPLE-110001",
    });
    const result = async (pincode: string) => {
      const check = await courier.checkPincode(pincode);
      return codOption(seeded, { pincode, courierCodAvailable: check.codAvailable, orderValuePaise: 50000 });
    };
    expect(await result("204101")).toEqual({ offered: true, feePaise: 3000, capPaise: 200000 });
    expect(await result("400001")).toEqual({ offered: false, reason: "courier" });
    expect(await result("110001")).toEqual({ offered: false, reason: "blocked_pincode" });
    expect(await result("560001")).toEqual({ offered: true, feePaise: 3000, capPaise: 200000 });
    // And 400001 is NOT on the block list, so it can't hit two rules.
    expect(seeded.blockedPincodes.has("400001")).toBe(false);
  });
});
