import { describe, expect, it } from "vitest";
import {
  COD_FEE_DESCRIPTION,
  SHIPPING_DESCRIPTION,
  buildInvoice,
  isSampleSeller,
} from "@/lib/invoice/compute";
import type { GstRate } from "@/lib/money/gst";
import { sampleOrder, seller } from "./fixtures";

const identity = {
  number: "SAMPLE/2627/0001",
  financialYear: "2026-27",
  sequence: 1,
  issuedAt: new Date("2026-12-24T09:00:00Z"),
};

describe("buildInvoice", () => {
  it("splits CGST and SGST for a buyer in Uttar Pradesh", () => {
    const doc = buildInvoice(sampleOrder(), seller, identity);
    expect(doc.intraState).toBe(true);
    expect(doc.placeOfSupply).toEqual({ code: "09", name: "Uttar Pradesh" });
    // 2 × ₹149 at 5%: GST 1419 paise, split 709 + 710
    expect(doc.lines[0]).toMatchObject({
      hsn: "SAMPLE-0910",
      quantity: 2,
      taxable: 28381,
      cgst: 709,
      sgst: 710,
      igst: 0,
      total: 29800,
    });
    expect(doc.totals).toEqual({
      taxable: 42477,
      cgst: 1060,
      sgst: 1063,
      igst: 0,
      gst: 2123,
      total: 44600,
    });
  });

  it("charges IGST for a buyer in another state", () => {
    const order = sampleOrder();
    order.buyer = { ...order.buyer, stateCode: "27" };
    const doc = buildInvoice(order, seller, identity);
    expect(doc.intraState).toBe(false);
    expect(doc.placeOfSupply.name).toBe("Maharashtra");
    expect(doc.lines.every((l) => l.cgst === 0 && l.sgst === 0)).toBe(true);
    expect(doc.totals.igst).toBe(2123);
    expect(doc.totals.total).toBe(44600);
  });

  it("taxes shipping and the COD fee at the rate set for charges", () => {
    const doc = buildInvoice(
      sampleOrder({ payment: { mode: "cod" }, codFeeInclusive: 3900 }),
      { ...seller, chargesGstRate: 18 },
      identity,
    );
    expect(doc.lines.slice(-2).map((l) => [l.description, l.gstRate, l.hsn])).toEqual([
      [SHIPPING_DESCRIPTION, 18, "SAMPLE-0910"],
      [COD_FEE_DESCRIPTION, 18, "SAMPLE-0910"],
    ]);
    expect(doc.lines[0].gstRate).toBe(5);
  });

  it("taxes shipping at the SAMPLE 5% and the main item's HSN", () => {
    const doc = buildInvoice(sampleOrder(), seller, identity);
    const shipping = doc.lines.at(-1)!;
    expect(shipping).toMatchObject({
      index: 3,
      description: SHIPPING_DESCRIPTION,
      hsn: "SAMPLE-0910",
      gstRate: 5,
      quantity: 1,
      taxable: 4667,
      total: 4900,
    });
  });

  it("leaves out the shipping line when shipping is free", () => {
    const doc = buildInvoice(sampleOrder({ shippingInclusive: 0 }), seller, identity);
    expect(doc.lines).toHaveLength(2);
    expect(doc.totals.total).toBe(39700);
  });

  it("shows the payment mode", () => {
    expect(buildInvoice(sampleOrder(), seller, identity).payment).toEqual({
      mode: "prepaid",
      label: "Paid online (UPI)",
    });
    const cod = buildInvoice(
      sampleOrder({ payment: { mode: "cod" }, codFeeInclusive: 3900 }),
      seller,
      identity,
    );
    expect(cod.payment.label).toBe("Cash on delivery");
    expect(cod.lines.at(-1)).toMatchObject({
      description: COD_FEE_DESCRIPTION,
      hsn: "SAMPLE-0910",
      gstRate: 5,
      total: 3900,
    });
    expect(cod.totals.total).toBe(44600 + 3900);
  });

  it("refuses a COD fee on an order paid online", () => {
    expect(() => buildInvoice(sampleOrder({ codFeeInclusive: 3900 }), seller, identity)).toThrow(
      /not a COD order/,
    );
  });

  it("uses the seller's default HSN when a line has none", () => {
    const doc = buildInvoice(sampleOrder(), seller, identity);
    expect(doc.lines[1].hsn).toBe(seller.defaultHsn);
  });

  it("always adds up", () => {
    const doc = buildInvoice(sampleOrder(), seller, identity);
    const t = doc.totals;
    expect(t.taxable + t.gst).toBe(t.total);
    expect(doc.lines.reduce((sum, l) => sum + l.total, 0)).toBe(t.total);
  });

  it("is marked sample while the seller details are SAMPLE- values", () => {
    expect(buildInvoice(sampleOrder(), seller, identity).sample).toBe(true);
    expect(
      isSampleSeller({
        ...seller,
        legalName: "Masala Co. Private Limited",
        gstin: "09ABCDE1234F1Z5",
        fssai: "12345678901234",
      }),
    ).toBe(false);
  });

  it("refuses an invoice that does not match the amount paid", () => {
    expect(() => buildInvoice(sampleOrder({ amountPaid: 44500 }), seller, identity)).toThrow(
      /does not match/,
    );
    expect(buildInvoice(sampleOrder({ amountPaid: 44600 }), seller, identity).totals.total).toBe(
      44600,
    );
  });

  it("refuses orders it cannot invoice correctly", () => {
    expect(() => buildInvoice(sampleOrder({ lines: [] }), seller, identity)).toThrow(/no lines/);
    expect(() => buildInvoice(sampleOrder({ orderRef: " " }), seller, identity)).toThrow(
      /reference/,
    );

    const unknownState = sampleOrder();
    unknownState.buyer = { ...unknownState.buyer, stateCode: "99" };
    expect(() => buildInvoice(unknownState, seller, identity)).toThrow(/state code/);

    const badQuantity = sampleOrder();
    badQuantity.lines[0] = { ...badQuantity.lines[0], quantity: 0 };
    expect(() => buildInvoice(badQuantity, seller, identity)).toThrow(/quantity/);

    const badRate = sampleOrder();
    badRate.lines[0] = { ...badRate.lines[0], gstRate: 7 as GstRate };
    expect(() => buildInvoice(badRate, seller, identity)).toThrow(/GST rate/);
  });
});
