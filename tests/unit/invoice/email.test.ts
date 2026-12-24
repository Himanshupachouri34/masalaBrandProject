import nodemailer from "nodemailer";
import { describe, expect, it } from "vitest";
import { buildInvoice } from "@/lib/invoice/compute";
import { buildInvoiceEmail, invoiceFileName } from "@/lib/invoice/email";
import { guardMailer, UnsafeEmailError } from "@/lib/mail/guard";
import type { MailMessage } from "@/lib/mail";
import { sampleOrder, seller } from "./fixtures";

const identity = {
  number: "SAMPLE/2627/0001",
  financialYear: "2026-27",
  sequence: 1,
  issuedAt: new Date("2026-12-24T09:00:00Z"),
};
const pdf = new TextEncoder().encode("%PDF-1.7 fake");

describe("buildInvoiceEmail", () => {
  it("sends the PDF to the buyer, with the seller's copy, marked SAMPLE", () => {
    const mail = buildInvoiceEmail(buildInvoice(sampleOrder(), seller, identity), pdf);
    expect(mail.to).toBe("SAMPLE-asha@sample.invalid");
    expect(mail.bcc).toBe("SAMPLE-invoices@sample.invalid");
    expect(mail.subject).toBe("[SAMPLE] Tax invoice SAMPLE/2627/0001 for order SAMPLE-ORDER-1");
    expect(mail.text).toMatch(/^SAMPLE: this is a test order/);
    expect(mail.text).toContain("Rs. 446.00");
    expect(mail.html).toContain("<p>SAMPLE: this is a test order");
    expect(mail.attachments).toEqual([
      {
        filename: "invoice-SAMPLE-2627-0001.pdf",
        content: Buffer.from(pdf),
        contentType: "application/pdf",
      },
    ]);
  });

  it("tells a COD buyer what to keep ready", () => {
    const order = sampleOrder({ payment: { mode: "cod" }, codFeeInclusive: 3900 });
    const mail = buildInvoiceEmail(buildInvoice(order, seller, identity), pdf);
    expect(mail.text).toContain("Payment: cash on delivery. Please keep Rs. 485.00 ready for the courier.");
  });

  it("sends to the seller's copy address when the guest gave no email", () => {
    const order = sampleOrder();
    order.buyer = { ...order.buyer, email: undefined };
    const mail = buildInvoiceEmail(buildInvoice(order, seller, identity), pdf);
    expect(mail.to).toBe("SAMPLE-invoices@sample.invalid");
    expect(mail.bcc).toBeUndefined();
  });

  it("escapes the buyer's name in the HTML", () => {
    const order = sampleOrder();
    order.buyer = { ...order.buyer, name: "SAMPLE-<b>Asha</b>" };
    const mail = buildInvoiceEmail(buildInvoice(order, seller, identity), pdf);
    expect(mail.html).not.toContain("<b>");
  });

  it("builds a real message with the PDF attached", async () => {
    const message = buildInvoiceEmail(buildInvoice(sampleOrder(), seller, identity), pdf);
    const transport = nodemailer.createTransport({ streamTransport: true, buffer: true });
    const info = await transport.sendMail({ from: "SAMPLE-shop@sample.invalid", ...message });
    const raw = (info.message as Buffer).toString("utf8");
    expect(raw).toContain("Subject: [SAMPLE] Tax invoice SAMPLE/2627/0001");
    expect(raw).toMatch(/Content-Type: application\/pdf; name=invoice-SAMPLE-2627-0001\.pdf/);
  });

  it("names the file without slashes", () => {
    expect(invoiceFileName(buildInvoice(sampleOrder(), seller, identity))).toBe(
      "invoice-SAMPLE-2627-0001.pdf",
    );
  });
});

describe("guardMailer and the hidden copy", () => {
  it("refuses a hidden copy to a real address", async () => {
    const sent: MailMessage[] = [];
    const mailer = guardMailer({
      async send(message) {
        sent.push(message);
        return { messageId: "1" };
      },
    });
    const message = buildInvoiceEmail(buildInvoice(sampleOrder(), seller, identity), pdf);
    await expect(mailer.send({ ...message, bcc: "someone@example.com" })).rejects.toThrow(
      UnsafeEmailError,
    );
    await mailer.send(message);
    expect(sent).toHaveLength(1);
  });
});
