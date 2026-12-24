import { describe, expect, it, vi } from "vitest";
import { buildInvoice } from "@/lib/invoice/compute";
import {
  SAMPLE_BUYER_NAME,
  invoiceIfPaid,
  invoiceInputFromOrder,
  type PaidOrder,
} from "@/lib/invoice/from-order";
import { seller } from "./fixtures";

const paidOrder: PaidOrder = {
  reference: "ORD-000007",
  amountPaise: 14900,
  customerName: "SAMPLE-Asha Verma",
  customerEmail: "SAMPLE-asha@sample.invalid",
  customerPhone: null,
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

  it("fills a sample name and no email when the order has none", () => {
    const input = invoiceInputFromOrder({ ...paidOrder, customerName: null, customerEmail: " " });
    expect(input.buyer.name).toBe(SAMPLE_BUYER_NAME);
    expect(input.buyer.email).toBeUndefined();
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
