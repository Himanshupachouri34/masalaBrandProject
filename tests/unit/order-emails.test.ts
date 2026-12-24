import { describe, expect, it } from "vitest";
import type { MailMessage, Mailer } from "@/lib/mail/types";
import { renderConfirmationEmail, renderDispatchEmail, trackingPageLink } from "@/lib/order-emails/render";
import { sampleInvoiceSource } from "@/lib/order-emails/sample-invoice";
import { sendDispatchEmail, sendOrderConfirmation } from "@/lib/order-emails/send";
import type { OrderEmailDeps, OrderEmailKind, OrderEmailOrder, OrderEmailStore } from "@/lib/order-emails/types";

const order: OrderEmailOrder = {
  orderId: "order-1",
  reference: "ORD-000001",
  customerEmail: "SAMPLE-asha@sample.invalid",
  customerName: "SAMPLE-Asha",
  amountPaise: 29900,
  locale: "en",
};

const shipment = {
  courierName: "SAMPLE-Courier",
  awb: "SAMPLE-AWB-0000000042",
  trackingUrl: "http://localhost:3000/api/mock-courier/track/SAMPLE-AWB-0000000042",
};

function memoryStore(): OrderEmailStore & { rows: Map<string, string> } {
  const rows = new Map<string, string>();
  const key = (id: string, kind: OrderEmailKind) => `${id}:${kind}`;
  return {
    rows,
    async claim(id, kind) {
      if (rows.has(key(id, kind))) return false;
      rows.set(key(id, kind), "sending");
      return true;
    },
    async markSent(id, kind) {
      rows.set(key(id, kind), "sent");
    },
    async release(id, kind) {
      if (rows.get(key(id, kind)) === "sending") rows.delete(key(id, kind));
    },
  };
}

function setup(failFirst = false) {
  const sent: MailMessage[] = [];
  let fail = failFirst;
  const mailer: Mailer = {
    async send(message) {
      if (fail) {
        fail = false;
        throw new Error("SMTP down");
      }
      sent.push(message);
      return { messageId: `m${sent.length}` };
    },
  };
  const store = memoryStore();
  const deps: OrderEmailDeps = { store, mailer, invoices: sampleInvoiceSource, siteUrl: "http://localhost:3000" };
  return { sent, store, deps };
}

describe("order confirmation", () => {
  it("is sent once, with the invoice attached and a tracking link", async () => {
    const { sent, deps } = setup();
    expect(await sendOrderConfirmation(order, deps)).toEqual({ status: "sent", messageId: "m1" });
    expect(await sendOrderConfirmation(order, deps)).toEqual({ status: "already-sent" });
    expect(sent).toHaveLength(1);
    const [mail] = sent;
    expect(mail.to).toBe("SAMPLE-asha@sample.invalid");
    expect(mail.subject).toBe("[SAMPLE] Order ORD-000001 confirmed");
    expect(mail.text).toContain("₹299.00");
    expect(mail.text).toContain("http://localhost:3000/en/track");
    expect(mail.attachments?.[0]).toMatchObject({ filename: "SAMPLE-invoice-ORD-000001.txt" });
    expect(String(mail.attachments?.[0].content)).toContain("SAMPLE INVOICE PLACEHOLDER");
  });

  it("is skipped without an email address", async () => {
    const { sent, deps } = setup();
    expect(await sendOrderConfirmation({ ...order, customerEmail: "  " }, deps)).toEqual({ status: "no-email" });
    expect(sent).toHaveLength(0);
  });

  it("can be retried after a failed send", async () => {
    const { sent, deps } = setup(true);
    await expect(sendOrderConfirmation(order, deps)).rejects.toThrow("SMTP down");
    expect((await sendOrderConfirmation(order, deps)).status).toBe("sent");
    expect(sent).toHaveLength(1);
  });

  it("is written in Hindi for Hindi orders", () => {
    const mail = renderConfirmationEmail({ ...order, locale: "hi" }, "http://localhost:3000");
    expect(mail.subject).toContain("पुष्टि");
    expect(mail.html).toContain('lang="hi"');
    expect(mail.text).toContain("http://localhost:3000/hi/track");
  });

  it("escapes the customer's name in HTML", () => {
    const mail = renderConfirmationEmail({ ...order, customerName: "<b>x</b>" }, "http://localhost:3000");
    expect(mail.html).not.toContain("<b>x</b>");
    expect(mail.html).toContain("&lt;b&gt;x&lt;/b&gt;");
  });
});

describe("dispatch email", () => {
  it("is sent once, with the courier, tracking number and both links", async () => {
    const { sent, deps } = setup();
    expect((await sendDispatchEmail(order, shipment, deps)).status).toBe("sent");
    expect((await sendDispatchEmail(order, shipment, deps)).status).toBe("already-sent");
    expect(sent).toHaveLength(1);
    const [mail] = sent;
    expect(mail.subject).toBe("[SAMPLE] Order ORD-000001 is on its way");
    expect(mail.text).toContain("SAMPLE-Courier");
    expect(mail.text).toContain("SAMPLE-AWB-0000000042");
    expect(mail.text).toContain(shipment.trackingUrl);
    expect(mail.text).toContain("http://localhost:3000/en/track");
    expect(mail.attachments).toBeUndefined();
  });

  it("is separate from the confirmation", async () => {
    const { sent, deps } = setup();
    await sendOrderConfirmation(order, deps);
    await sendDispatchEmail(order, shipment, deps);
    expect(sent.map((m) => m.subject)).toEqual([
      "[SAMPLE] Order ORD-000001 confirmed",
      "[SAMPLE] Order ORD-000001 is on its way",
    ]);
  });

  it("renders in Hindi", () => {
    const mail = renderDispatchEmail({ ...order, locale: "hi" }, shipment, "http://localhost:3000");
    expect(mail.subject).toContain("रास्ते में");
  });
});

describe("trackingPageLink", () => {
  it("points at the shop's tracking page in the customer's language", () => {
    expect(trackingPageLink("http://192.168.1.20:3000/", { locale: "hi" })).toBe("http://192.168.1.20:3000/hi/track");
  });
});
