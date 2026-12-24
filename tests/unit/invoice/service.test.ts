import { describe, expect, it } from "vitest";
import { issueAndEmailInvoice, type InvoiceDeps } from "@/lib/invoice/service";
import { guardMailer } from "@/lib/mail/guard";
import type { MailMessage } from "@/lib/mail";
import { memoryInvoiceStore, sampleOrder, seller } from "./fixtures";

function setup(at = "2026-12-24T09:00:00Z") {
  const sent: MailMessage[] = [];
  const store = memoryInvoiceStore();
  let failNext = false;
  const deps: InvoiceDeps = {
    store,
    seller,
    mailer: guardMailer({
      async send(message) {
        if (failNext) {
          failNext = false;
          throw new Error("SMTP down");
        }
        sent.push(message);
        return { messageId: String(sent.length) };
      },
    }),
    renderPdf: async (doc) => new TextEncoder().encode(`%PDF ${doc.number}`),
    now: () => new Date(at),
  };
  return { deps, sent, store, failNextSend: () => (failNext = true) };
}

const order = (n: number) => sampleOrder({ orderRef: `SAMPLE-ORDER-${n}` });

describe("issueAndEmailInvoice", () => {
  it("emails one invoice per test order, numbered in sequence", async () => {
    const { deps, sent } = setup();
    for (const n of [1, 2, 3]) await issueAndEmailInvoice(order(n), deps);
    expect(sent.map((m) => m.subject)).toEqual([
      "[SAMPLE] Tax invoice SAMPLE/2627/0001 for order SAMPLE-ORDER-1",
      "[SAMPLE] Tax invoice SAMPLE/2627/0002 for order SAMPLE-ORDER-2",
      "[SAMPLE] Tax invoice SAMPLE/2627/0003 for order SAMPLE-ORDER-3",
    ]);
  });

  it("reuses the invoice when called again for the same order", async () => {
    const { deps, sent, store } = setup();
    const first = await issueAndEmailInvoice(order(1), deps);
    const again = await issueAndEmailInvoice(order(1), deps);
    expect(first).toMatchObject({ created: true, emailed: true });
    expect(again).toMatchObject({ created: false, emailed: false });
    expect(again.invoice.number).toBe(first.invoice.number);
    expect(store.records).toHaveLength(1);
    expect(sent).toHaveLength(1);
  });

  it("gives concurrent orders unique, gap-free numbers", async () => {
    const { deps, store } = setup();
    await Promise.all(Array.from({ length: 20 }, (_, i) => issueAndEmailInvoice(order(i + 1), deps)));
    const sequences = store.records.map((r) => r.sequence).sort((a, b) => a - b);
    expect(sequences).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
  });

  it("issues once when the same order is invoiced twice at the same time", async () => {
    const { deps, sent, store } = setup();
    await Promise.all([issueAndEmailInvoice(order(1), deps), issueAndEmailInvoice(order(1), deps)]);
    expect(store.records).toHaveLength(1);
    expect(sent.length).toBeGreaterThanOrEqual(1);
  });

  it("does not use up a number when the invoice cannot be built", async () => {
    const { deps } = setup();
    await expect(issueAndEmailInvoice(sampleOrder({ orderRef: "SAMPLE-BAD", lines: [] }), deps)).rejects.toThrow();
    const ok = await issueAndEmailInvoice(order(1), deps);
    expect(ok.invoice.number).toBe("SAMPLE/2627/0001");
  });

  it("keeps the invoice and its number when the email fails, and sends on retry", async () => {
    const { deps, sent, failNextSend } = setup();
    failNextSend();
    await expect(issueAndEmailInvoice(order(1), deps)).rejects.toThrow(/SMTP down/);
    const retry = await issueAndEmailInvoice(order(1), deps);
    expect(retry).toMatchObject({ created: false, emailed: true });
    expect(retry.invoice.number).toBe("SAMPLE/2627/0001");
    expect(retry.invoice.emailedAt).not.toBeNull();
    expect(sent).toHaveLength(1);
  });

  it("restarts the sequence in a new financial year", async () => {
    const march = setup("2027-03-31T12:00:00Z");
    const store = march.store;
    await issueAndEmailInvoice(order(1), march.deps);
    const april = { ...march.deps, store, now: () => new Date("2027-04-01T06:00:00Z") };
    const next = await issueAndEmailInvoice(order(2), april);
    expect(store.records.map((r) => r.number)).toEqual(["SAMPLE/2627/0001", "SAMPLE/2728/0001"]);
    expect(next.invoice.financialYear).toBe("2027-28");
  });
});
