import { describe, expect, it } from "vitest";
import type { SellableItem } from "@/lib/catalog/port";
import {
  freeShippingProgress,
  lockTotal,
  parseCartLines,
  parseShippingSettings,
  priceCart,
  type ShippingSettings,
  withAdded,
  withQuantity,
} from "@/lib/cart";
import { formatInr } from "@/lib/money/gst";
import { paiseToRupeesInput, rupeesToPaise } from "@/lib/settings/rupees";
import en from "../../messages/en.json";

// Made-up items for tests only (not shop data). Prices in paise.
function item(skuId: string, unitPricePaise: number, available = 10): SellableItem {
  return { skuId, productName: { en: skuId, hi: skuId }, packLabel: "100 g", unitPricePaise, available };
}
const HALDI = item("TEST-HALDI-100G", 14900);
const HING = item("TEST-HING-10G", 19900, 1);
const items = new Map([HALDI, HING].map((i) => [i.skuId, i]));
const shipping: ShippingSettings = {
  freeShippingThresholdPaise: 49900,
  shippingFeePaise: 4900,
  gstRatePercent: 5,
  sample: false,
};

describe("free-shipping progress bar", () => {
  it('shows "add ₹X more" with the amount still needed', () => {
    const totals = priceCart([{ skuId: HALDI.skuId, quantity: 2 }], items, shipping); // ₹298
    expect(totals.freeShipping).toEqual({ thresholdPaise: 49900, remainingPaise: 20100, reached: false, percent: 59 });
    const text = en.Cart.freeShippingRemaining.replace("{amount}", formatInr(totals.freeShipping!.remainingPaise));
    expect(text).toBe("Add ₹201.00 more for free shipping");
  });

  it("is reached exactly at the threshold, and shipping becomes free", () => {
    expect(freeShippingProgress(49900, 49900)).toMatchObject({ reached: true, remainingPaise: 0, percent: 100 });
    const totals = priceCart([{ skuId: HALDI.skuId, quantity: 4 }], items, shipping); // ₹596
    expect(totals.shippingPaise).toBe(0);
    expect(totals.freeShipping?.reached).toBe(true);
  });

  it("is hidden when free shipping is turned off", () => {
    expect(freeShippingProgress(10000, null)).toBeNull();
    const off = { ...shipping, freeShippingThresholdPaise: null };
    expect(priceCart([{ skuId: HALDI.skuId, quantity: 9 }], items, off).shippingPaise).toBe(4900);
  });
});

describe("full total before the pay button", () => {
  it("adds items, shipping and every fee", () => {
    const totals = priceCart([{ skuId: HALDI.skuId, quantity: 1 }], items, shipping, [
      { code: "cod", amountPaise: 3000 },
    ]);
    expect(totals.subtotalPaise).toBe(14900);
    expect(totals.shippingPaise).toBe(4900);
    expect(totals.totalPaise).toBe(14900 + 4900 + 3000);
    expect(totals.canCheckout).toBe(true);
  });

  it("charges no shipping on an empty cart", () => {
    const totals = priceCart([], items, shipping);
    expect(totals.totalPaise).toBe(0);
    expect(totals.canCheckout).toBe(false);
  });
});

describe("total never changes after the pay button", () => {
  it("charges exactly the total that was shown", () => {
    const totals = priceCart([{ skuId: HALDI.skuId, quantity: 1 }], items, shipping);
    expect(lockTotal(totals.totalPaise, totals)).toEqual({ ok: true, chargePaise: 19800 });
  });

  it("charges nothing and shows the new total if a price changed meanwhile", () => {
    const shown = priceCart([{ skuId: HALDI.skuId, quantity: 1 }], items, shipping).totalPaise;
    const repriced = new Map(items).set(HALDI.skuId, { ...HALDI, unitPricePaise: 15900 });
    const fresh = priceCart([{ skuId: HALDI.skuId, quantity: 1 }], repriced, shipping);
    expect(lockTotal(shown, fresh)).toEqual({
      ok: false,
      reason: "changed",
      shownPaise: 19800,
      newTotalPaise: 20800,
    });
  });

  it("charges nothing if the cart can no longer be bought", () => {
    const soldOut = new Map(items).set(HALDI.skuId, { ...HALDI, available: 0 });
    const fresh = priceCart([{ skuId: HALDI.skuId, quantity: 1 }], soldOut, shipping);
    expect(lockTotal(19800, fresh)).toEqual({ ok: false, reason: "cannot_checkout" });
  });
});

describe("no pre-ticked add-ons", () => {
  it("prices only what the shopper added, with no extra lines or fees", () => {
    const totals = priceCart([{ skuId: HALDI.skuId, quantity: 1 }], items, shipping);
    expect(totals.lines.map((l) => l.skuId)).toEqual([HALDI.skuId]);
    expect(totals.fees).toEqual([]);
  });
});

describe("cart lines that can't be bought", () => {
  it("blocks checkout for sold-out, unknown and over-stock lines", () => {
    const totals = priceCart(
      [
        { skuId: HING.skuId, quantity: 2 },
        { skuId: "TEST-GONE", quantity: 1 },
      ],
      items,
      shipping,
    );
    expect(totals.problems).toEqual([
      { kind: "not_enough", skuId: HING.skuId, available: 1 },
      { kind: "unavailable", skuId: "TEST-GONE" },
    ]);
    expect(totals.canCheckout).toBe(false);
  });

  it("rejects bad quantities", () => {
    expect(() => priceCart([{ skuId: HALDI.skuId, quantity: 0 }], items, shipping)).toThrow(RangeError);
  });
});

describe("threshold editable in admin", () => {
  it("reads seeded sample values and admin-saved values", () => {
    expect(parseShippingSettings({ freeShippingThresholdPaise: "SAMPLE-49900", shippingFeePaise: "SAMPLE-4900" })).toEqual(
      { freeShippingThresholdPaise: 49900, shippingFeePaise: 4900, gstRatePercent: 5, sample: true },
    );
    expect(parseShippingSettings({ freeShippingThresholdPaise: "59900", shippingFeePaise: "0" })).toEqual({
      freeShippingThresholdPaise: 59900,
      shippingFeePaise: 0,
      gstRatePercent: 5,
      sample: false,
    });
  });

  it("never invents a price for a missing or broken value", () => {
    expect(parseShippingSettings({ freeShippingThresholdPaise: "abc" })).toEqual({
      freeShippingThresholdPaise: null,
      shippingFeePaise: 0,
      gstRatePercent: 5,
      sample: false,
    });
    expect(parseShippingSettings({ freeShippingThresholdPaise: "0" }).freeShippingThresholdPaise).toBeNull();
  });

  it("reads rupee amounts typed in admin as paise", () => {
    expect(rupeesToPaise("499")).toBe(49900);
    expect(rupeesToPaise("₹ 1,499.5")).toBe(149950);
    expect(rupeesToPaise("49.05")).toBe(4905);
    expect(rupeesToPaise("-5")).toBeNull();
    expect(rupeesToPaise("4.999")).toBeNull();
    expect(paiseToRupeesInput(49950)).toBe("499.50");
    expect(paiseToRupeesInput(49900)).toBe("499");
  });
});

describe("cart stored in the browser", () => {
  it("drops malformed entries and duplicates", () => {
    expect(parseCartLines("not json")).toEqual([]);
    expect(
      parseCartLines(
        JSON.stringify([
          { skuId: "A", quantity: 2 },
          { skuId: "A", quantity: 1 },
          { skuId: "B", quantity: 0 },
          { skuId: "C", quantity: 1.5 },
          { skuId: 7, quantity: 1 },
          { skuId: "D", quantity: 999 },
        ]),
      ),
    ).toEqual([
      { skuId: "A", quantity: 2 },
      { skuId: "D", quantity: 20 },
    ]);
  });

  it("adds, changes and removes lines", () => {
    let lines = withAdded([], "A");
    lines = withAdded(lines, "A", 2);
    expect(lines).toEqual([{ skuId: "A", quantity: 3 }]);
    expect(withQuantity(lines, "A", 0)).toEqual([]);
  });
});

describe("cart token for links back to the cart", () => {
  it("is 32 random bytes, URL-safe, and different every time", async () => {
    const { newCartToken, looksLikeCartToken } = await import("@/lib/cart");
    const tokens = new Set(Array.from({ length: 1000 }, () => newCartToken()));
    expect(tokens.size).toBe(1000);
    for (const token of tokens) {
      expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
      expect(looksLikeCartToken(token)).toBe(true);
    }
  });

  it("rejects anything that isn't a token before any database lookup", async () => {
    const { looksLikeCartToken } = await import("@/lib/cart");
    for (const bad of ["SAMPLE-ORDER-1", "42", "", "a".repeat(44), "../../etc", null, 7]) {
      expect(looksLikeCartToken(bad)).toBe(false);
    }
  });
});

describe("GST on items, shipping and fees, shown before Pay", () => {
  it("uses the one GST rate for items, shipping and the COD fee", () => {
    const totals = priceCart([{ skuId: HALDI.skuId, quantity: 1 }], items, shipping, [
      { code: "cod", amountPaise: 3000 },
    ]);
    // All GST-inclusive: ₹149 items, ₹49 shipping, ₹30 COD fee, at 5%.
    expect(totals.gst).toEqual({
      ratePercent: 5,
      onItemsPaise: 710, // 14900 × 5/105
      onShippingPaise: 233, // 4900 × 5/105
      onFeesPaise: 143, // 3000 × 5/105
      totalPaise: 1086,
    });
    expect(totals.totalPaise).toBe(14900 + 4900 + 3000); // the total itself doesn't change
  });

  it("reads the rate from its setting, and only accepts real GST slabs", () => {
    expect(parseShippingSettings({ invoiceChargesGstRate: "5" })).toMatchObject({ gstRatePercent: 5 });
    expect(parseShippingSettings({ invoiceChargesGstRate: "SAMPLE-5" })).toMatchObject({ gstRatePercent: 5, sample: true });
    expect(parseShippingSettings({ invoiceChargesGstRate: "18" }).gstRatePercent).toBe(18);
    expect(parseShippingSettings({ invoiceChargesGstRate: "7" }).gstRatePercent).toBe(5);
  });
});

describe("cart GST matches the GST invoice", () => {
  it("rounds per line like the invoice, not once on the subtotal", () => {
    // ₹149 and ₹170 at 5%: once on ₹319 would be 1519 paise; per line it is 710 + 810 = 1520.
    const twoLines = new Map(items).set("TEST-MIRCH-100G", item("TEST-MIRCH-100G", 17000));
    const totals = priceCart(
      [
        { skuId: HALDI.skuId, quantity: 1 },
        { skuId: "TEST-MIRCH-100G", quantity: 1 },
      ],
      twoLines,
      shipping,
    );
    expect(totals.gst.onItemsPaise).toBe(1520);
  });

  it("gives the same GST as buildInvoice for 2+ lines, shipping and the COD fee", async () => {
    const { buildInvoice } = await import("@/lib/invoice/compute");
    const twoLines = new Map(items).set("TEST-MIRCH-100G", item("TEST-MIRCH-100G", 17000));
    const lines = [
      { skuId: HALDI.skuId, quantity: 2 },
      { skuId: "TEST-MIRCH-100G", quantity: 1 },
    ];
    // Below the free-shipping threshold, so shipping is charged.
    const lowShipping = { ...shipping, freeShippingThresholdPaise: 99900 };
    const totals = priceCart(lines, twoLines, lowShipping, [{ code: "cod", amountPaise: 3000 }]);
    expect(totals.shippingPaise).toBe(4900);

    const invoice = buildInvoice(
      {
        orderRef: "TEST-ORD-1",
        buyer: { name: "Test", addressLines: ["Test"], pincode: "204101", stateCode: "09" },
        lines: [
          { description: "Haldi", quantity: 2, unitPriceInclusive: 14900, gstRate: 5 },
          { description: "Mirch", quantity: 1, unitPriceInclusive: 17000, gstRate: 5 },
        ],
        payment: { mode: "cod" },
        // The invoice puts shipping and the COD fee on their own lines (#30).
        shippingInclusive: totals.shippingPaise,
        codFeeInclusive: 3000,
        amountPaid: totals.totalPaise,
      },
      {
        legalName: "TEST",
        addressLines: ["TEST"],
        stateCode: "09",
        gstin: "TEST",
        fssai: "TEST",
        invoicePrefix: "TEST",
        defaultHsn: "0910",
        copyEmail: "copy@example.test",
        chargesGstRate: 5,
      },
      { number: "TEST/1", financialYear: "2627", sequence: 1, issuedAt: new Date("2026-12-24T10:00:00Z") },
    );
    expect(totals.gst.totalPaise).toBe(invoice.totals.gst);
    expect(totals.totalPaise).toBe(invoice.totals.total);
  });
});
