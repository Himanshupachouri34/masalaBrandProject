import { describe, expect, it, vi } from "vitest";
import { buildInvoice } from "@/lib/invoice/compute";
import {
  SAMPLE_BUYER_NAME,
  invoiceIfPaid,
  invoiceInputFromOrder,
  invoiceIfConfirmed,
  invoiceOnConfirm,
  isConfirmedOrderStatus,
  prepaidPayment,
  type ConfirmedOrder,
} from "@/lib/invoice/from-order";
import { seller } from "./fixtures";

const paidOrder: ConfirmedOrder = {
  reference: "ORD-000007",
  amountPaise: 14900,
  customerName: "SAMPLE-Asha Verma",
  customerEmail: "SAMPLE-asha@sample.invalid",
  customerPhone: null,
  payment: prepaidPayment("upi_qr"),
};

const codOrder: ConfirmedOrder = {
  ...paidOrder,
  reference: "ORD-000008",
  amountPaise: 14900 + 4900 + 3900,
  payment: { mode: "cod" },
  shippingInclusive: 4900,
  codFeeInclusive: 3900,
  shippingAddress: {
    lines: ["SAMPLE-4 Test Road"],
    pincode: "SAMPLE-400001",
    stateCode: "27",
  },
};

const identity = {
  number: "SAMPLE/2627/0001",
  financialYear: "2026-27",
  sequence: 1,
  issuedAt: new Date("2026-12-24T09:00:00Z"),
};

describe("invoiceInputFromOrder", () => {
  it("invoices the whole paid amount under the order's reference", () => {
    const input = invoiceInputFromOrder(paidOrder);
    expect(input.orderRef).toBe("ORD-000007");
    expect(input.amountPaid).toBe(14900);
    expect(input.buyer).toMatchObject({ name: "SAMPLE-Asha Verma", email: "SAMPLE-asha@sample.invalid" });
    expect(input.buyer.phone).toBeUndefined();

    const doc = buildInvoice(input, seller, identity);
    expect(doc.totals.total).toBe(14900);
    expect(doc.totals.gst).toBe(710);
    expect(doc.intraState).toBe(true);
  });

  it("names the online payment method", () => {
    const doc = buildInvoice(invoiceInputFromOrder(paidOrder), seller, identity);
    expect(doc.payment).toEqual({ mode: "prepaid", label: "Paid online (UPI QR)" });
    expect(prepaidPayment(null)).toEqual({ mode: "prepaid" });
    expect(prepaidPayment("unknown")).toEqual({ mode: "prepaid" });
  });

  it("invoices a COD order with the fee on its own line, from the shipping address", () => {
    const doc = buildInvoice(invoiceInputFromOrder(codOrder), seller, identity);
    expect(doc.payment).toEqual({ mode: "cod", label: "Cash on delivery" });
    expect(doc.placeOfSupply).toEqual({ code: "27", name: "Maharashtra" });
    expect(doc.intraState).toBe(false);
    expect(doc.lines.map((l) => [l.description, l.total])).toEqual([
      [expect.stringContaining("SAMPLE-Test order"), 14900],
      ["Shipping and handling", 4900],
      ["Cash on delivery fee", 3900],
    ]);
    expect(doc.lines.every((l) => l.cgst === 0 && l.sgst === 0 && l.igst > 0)).toBe(true);
    expect(doc.totals.total).toBe(codOrder.amountPaise);
  });

  it("uses the cart's lines, with each product's own GST rate, when there are some", () => {
    const doc = buildInvoice(
      invoiceInputFromOrder({
        ...paidOrder,
        amountPaise: 29800 + 11800,
        lines: [
          { description: "SAMPLE-Garam Masala 100 g", hsn: "SAMPLE-0910", quantity: 2, unitPriceInclusive: 14900, gstRate: 5 },
          { description: "SAMPLE-Gift tin", hsn: "SAMPLE-7310", quantity: 1, unitPriceInclusive: 11800, gstRate: 18 },
        ],
      }),
      seller,
      identity,
    );
    expect(doc.lines.map((l) => [l.hsn, l.gstRate, l.taxable])).toEqual([
      ["SAMPLE-0910", 5, 28381],
      ["SAMPLE-7310", 18, 10000],
    ]);
  });

  it("fills a sample name and no email when the order has none", () => {
    const input = invoiceInputFromOrder({ ...paidOrder, customerName: null, customerEmail: " " });
    expect(input.buyer.name).toBe(SAMPLE_BUYER_NAME);
    expect(input.buyer.email).toBeUndefined();
  });
});

describe("invoiceOnConfirm", () => {
  it("invoices a COD order when it is confirmed", async () => {
    const issue = vi.fn(async () => ({ invoice: { number: "SAMPLE/2627/0002" }, emailed: true }));
    expect(await invoiceOnConfirm(codOrder, issue)).toEqual({
      status: "emailed",
      number: "SAMPLE/2627/0002",
    });
    expect(issue).toHaveBeenCalledWith(
      expect.objectContaining({ orderRef: "ORD-000008", payment: { mode: "cod" }, codFeeInclusive: 3900 }),
    );
  });
});

describe("invoiceIfPaid", () => {
  const issued = { invoice: { number: "SAMPLE/2627/0001" }, emailed: true };

  it("does nothing unless the payment just made the order paid", async () => {
    const issue = vi.fn(async () => issued);
    expect(await invoiceIfPaid({ becamePaid: false }, paidOrder, issue)).toBeNull();
    expect(issue).not.toHaveBeenCalled();
  });

  it("issues and emails the invoice when the order becomes paid", async () => {
    const issue = vi.fn(async () => issued);
    expect(await invoiceIfPaid({ becamePaid: true }, paidOrder, issue)).toEqual({
      status: "emailed",
      number: "SAMPLE/2627/0001",
    });
    expect(issue).toHaveBeenCalledWith(expect.objectContaining({ orderRef: "ORD-000007", amountPaid: 14900 }));
  });

  it("reports an invoice that was already issued", async () => {
    const issue = vi.fn(async () => ({ ...issued, emailed: false }));
    expect(await invoiceIfPaid({ becamePaid: true }, paidOrder, issue)).toEqual({
      status: "already_issued",
      number: "SAMPLE/2627/0001",
    });
  });

  it("never breaks checkout when the invoice fails", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const issue = vi.fn(async () => {
      throw new Error("Mailpit down");
    });
    expect(await invoiceIfPaid({ becamePaid: true }, paidOrder, issue)).toEqual({ status: "error" });
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });
});

describe("invoiceIfConfirmed", () => {
  const issued = { invoice: { number: "SAMPLE/2627/0003" }, emailed: true };

  it("counts paid and cod_pending as confirmed", () => {
    expect(isConfirmedOrderStatus("paid")).toBe(true);
    expect(isConfirmedOrderStatus("cod_pending")).toBe(true);
    expect(isConfirmedOrderStatus("pending")).toBe(false);
    expect(isConfirmedOrderStatus("failed")).toBe(false);
  });

  it("invoices a COD order when it moves into cod_pending", async () => {
    const issue = vi.fn(async () => issued);
    expect(await invoiceIfConfirmed("pending", "cod_pending", codOrder, issue)).toEqual({
      status: "emailed",
      number: "SAMPLE/2627/0003",
    });
    expect(issue).toHaveBeenCalledWith(expect.objectContaining({ payment: { mode: "cod" } }));
  });

  it("does not invoice again when the COD cash is collected", async () => {
    const issue = vi.fn(async () => issued);
    expect(await invoiceIfConfirmed("cod_pending", "paid", codOrder, issue)).toBeNull();
    expect(await invoiceIfConfirmed("pending", "failed", codOrder, issue)).toBeNull();
    expect(issue).not.toHaveBeenCalled();
  });
});
