import { describe, expect, it } from "vitest";
import { guardMailer, isSampleAddress, UnsafeEmailError } from "@/lib/mail/guard";
import { createSmtpMailer } from "@/lib/mail";
import { failedPaymentReminderEvent } from "@/lib/payments/service";
import type { Mailer, MailMessage } from "@/lib/mail/types";
import {
  buildCartLink,
  renderFailedPaymentEmail,
  scheduleFailedPaymentReminder,
  sendFailedPaymentReminder,
  type FailedPaymentEvent,
  type ReminderStore,
} from "@/lib/reminders/failed-payment";

const SITE = "http://localhost:3000";

function event(overrides: Partial<FailedPaymentEvent> = {}): FailedPaymentEvent {
  return {
    orderId: "cmj4x0sample0internal0id",
    orderNumber: "ORD-000001",
    customerEmail: "SAMPLE-asha@sample.invalid",
    customerName: "SAMPLE-Asha",
    cartToken: "SAMPLE-cart-token-abc",
    amountPaise: 34900,
    locale: "en",
    ...overrides,
  };
}

/** In-memory stand-in for the database table, with the same "one row per order" rule. */
function memoryStore(): ReminderStore & { rows: Map<string, { status: string; messageId?: string }> } {
  const rows = new Map<string, { status: string; messageId?: string }>();
  return {
    rows,
    async claim(orderId) {
      if (rows.has(orderId)) return false;
      rows.set(orderId, { status: "sending" });
      return true;
    },
    async markSent(orderId, messageId) {
      rows.set(orderId, { status: "sent", messageId });
    },
    async release(orderId) {
      if (rows.get(orderId)?.status === "sending") rows.delete(orderId);
    },
  };
}

/** Collects sent mail instead of sending it, behind the real sample-address guard. */
function catcher(options: { failTimes?: number } = {}): Mailer & { sent: MailMessage[] } {
  const sent: MailMessage[] = [];
  let failures = options.failTimes ?? 0;
  const inner: Mailer = {
    async send(message) {
      // Let other racing calls run first, like a real network send would.
      await new Promise((resolve) => setTimeout(resolve, 5));
      if (failures > 0) {
        failures -= 1;
        throw new Error("SMTP connection refused");
      }
      sent.push(message);
      return { messageId: `<sample-${sent.length}@mailpit>` };
    },
  };
  return Object.assign(guardMailer(inner), { sent });
}

describe("failed-payment reminder", () => {
  it("emails the customer once, with a link back to the cart", async () => {
    const store = memoryStore();
    const mailer = catcher();

    const result = await sendFailedPaymentReminder(event(), { store, mailer, siteUrl: SITE });

    expect(result.status).toBe("sent");
    expect(mailer.sent).toHaveLength(1);
    const [mail] = mailer.sent;
    expect(mail.to).toBe("SAMPLE-asha@sample.invalid");
    const link = "http://localhost:3000/en/cart?cart=SAMPLE-cart-token-abc";
    expect(mail.text).toContain(link);
    expect(mail.html).toContain(`href="${link}"`);
    expect(store.rows.get("cmj4x0sample0internal0id")).toEqual({
      status: "sent",
      messageId: "<sample-1@mailpit>",
    });
  });

  it("never sends a second reminder for the same order", async () => {
    const store = memoryStore();
    const mailer = catcher();
    const deps = { store, mailer, siteUrl: SITE };

    await sendFailedPaymentReminder(event(), deps);
    const again = await sendFailedPaymentReminder(event(), deps);

    expect(again).toEqual({ status: "already-sent" });
    expect(mailer.sent).toHaveLength(1);
  });

  it("sends only one when several failures arrive at once", async () => {
    const store = memoryStore();
    const mailer = catcher();
    const deps = { store, mailer, siteUrl: SITE };

    const results = await Promise.all(
      Array.from({ length: 5 }, () => sendFailedPaymentReminder(event(), deps)),
    );

    expect(results.filter((r) => r.status === "sent")).toHaveLength(1);
    expect(mailer.sent).toHaveLength(1);
  });

  it("sends a separate reminder for a different order", async () => {
    const store = memoryStore();
    const mailer = catcher();
    const deps = { store, mailer, siteUrl: SITE };

    await sendFailedPaymentReminder(event(), deps);
    await sendFailedPaymentReminder(event({ orderId: "cmj4x0sample0internal0id2", orderNumber: "ORD-000002" }), deps);

    expect(mailer.sent).toHaveLength(2);
  });

  it("can retry after a send fails, and still sends only once", async () => {
    const store = memoryStore();
    const mailer = catcher({ failTimes: 1 });
    const deps = { store, mailer, siteUrl: SITE };

    await expect(sendFailedPaymentReminder(event(), deps)).rejects.toThrow(/SMTP/);
    expect(store.rows.size).toBe(0);

    expect((await sendFailedPaymentReminder(event(), deps)).status).toBe("sent");
    expect((await sendFailedPaymentReminder(event(), deps)).status).toBe("already-sent");
    expect(mailer.sent).toHaveLength(1);
  });

  it("skips orders without an email address", async () => {
    const store = memoryStore();
    const mailer = catcher();

    for (const customerEmail of [null, "", "   "]) {
      const result = await sendFailedPaymentReminder(event({ customerEmail }), {
        store,
        mailer,
        siteUrl: SITE,
      });
      expect(result).toEqual({ status: "no-email" });
    }
    expect(mailer.sent).toHaveLength(0);
    expect(store.rows.size).toBe(0);
  });

  it("refuses real-looking addresses, and leaves the order free to retry", async () => {
    const store = memoryStore();
    const mailer = catcher();

    await expect(
      sendFailedPaymentReminder(event({ customerEmail: "asha@gmail.com" }), {
        store,
        mailer,
        siteUrl: SITE,
      }),
    ).rejects.toThrow(UnsafeEmailError);
    expect(mailer.sent).toHaveLength(0);
    expect(store.rows.size).toBe(0);
  });
});

describe("reminder email", () => {
  it("is marked as a sample and shows the amount and order number", () => {
    const mail = renderFailedPaymentEmail(event(), "http://localhost:3000/en/cart?cart=x");
    expect(mail.subject).toMatch(/^\[SAMPLE\]/);
    expect(mail.subject).toContain("ORD-000001");
    expect(mail.text).toContain("order ORD-000001");
    expect(mail.text).toContain("Hi SAMPLE-Asha,");
    expect(mail.text).toContain("₹349.00");
    expect(mail.text).toContain("sample email");
  });

  it("never shows the internal order id when there is an order number", () => {
    for (const locale of ["en", "hi"] as const) {
      const mail = renderFailedPaymentEmail(event({ locale }), `${SITE}/${locale}/cart?cart=x`);
      expect(mail.subject).toContain("ORD-000001");
      expect(mail.subject).not.toContain("cmj4x0sample0internal0id");
      expect(mail.text).not.toContain("cmj4x0sample0internal0id");
      expect(mail.html).not.toContain("cmj4x0sample0internal0id");
    }
  });

  it("falls back to the order id when no order number is given", () => {
    const mail = renderFailedPaymentEmail(event({ orderNumber: null }), `${SITE}/en/cart?cart=x`);
    expect(mail.subject).toContain("cmj4x0sample0internal0id");
  });

  it("greets without a name when there is none", () => {
    const mail = renderFailedPaymentEmail(event({ customerName: null }), `${SITE}/en/cart?cart=x`);
    expect(mail.text.startsWith("Hello,")).toBe(true);
  });

  it("is written in Hindi for Hindi shoppers, with a Hindi cart link", async () => {
    const mailer = catcher();
    await sendFailedPaymentReminder(event({ locale: "hi" }), {
      store: memoryStore(),
      mailer,
      siteUrl: SITE,
    });
    const [mail] = mailer.sent;
    expect(mail.subject).toContain("भुगतान");
    expect(mail.text).toContain("नमस्ते SAMPLE-Asha,");
    expect(mail.text).toContain("http://localhost:3000/hi/cart?cart=SAMPLE-cart-token-abc");
  });

  it("escapes the customer's name in the HTML", () => {
    const mail = renderFailedPaymentEmail(
      event({ customerName: '<script>alert("x")</script>' }),
      `${SITE}/en/cart?cart=x`,
    );
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).toContain("&lt;script&gt;");
  });
});

describe("buildCartLink", () => {
  it("encodes the cart token", () => {
    expect(buildCartLink(SITE, "en", "a b&c")).toBe("http://localhost:3000/en/cart?cart=a+b%26c");
  });

  it("works with a laptop's network address", () => {
    expect(buildCartLink("http://192.168.1.20:3000", "hi", "t")).toBe(
      "http://192.168.1.20:3000/hi/cart?cart=t",
    );
  });
});

describe("email safety rails", () => {
  it("accepts only SAMPLE- addresses on a .invalid domain", () => {
    expect(isSampleAddress("SAMPLE-asha@sample.invalid")).toBe(true);
    expect(isSampleAddress("sample-qa@test.sample.invalid")).toBe(true);
    expect(isSampleAddress("asha@sample.invalid")).toBe(false);
    expect(isSampleAddress("SAMPLE-asha@gmail.com")).toBe(false);
    expect(isSampleAddress("SAMPLE-asha@invalid.com")).toBe(false);
    expect(isSampleAddress("not-an-email")).toBe(false);
  });

  it("refuses an SMTP server that isn't on this laptop", () => {
    expect(() =>
      createSmtpMailer({ host: "smtp.gmail.com", port: 587, from: "x@sample.invalid" }),
    ).toThrow(UnsafeEmailError);
    expect(() =>
      createSmtpMailer({ host: "localhost", port: 1025, from: "x@sample.invalid" }),
    ).not.toThrow();
  });
});

describe("payment failure to reminder (2.3 to 2.8)", () => {
  const order = {
    id: "cmj4x0sample0internal0id",
    number: 1,
    customerEmail: "SAMPLE-asha@sample.invalid",
    customerName: "SAMPLE-Asha",
    cartToken: "SAMPLE-cart-token-abc",
    amountPaise: 34900,
    locale: "hi",
  };

  it("passes the order number the customer sees", () => {
    const reminderEvent = failedPaymentReminderEvent(order);
    expect(reminderEvent.orderId).toBe("cmj4x0sample0internal0id");
    expect(reminderEvent.orderNumber).toBe("ORD-000001");
    expect(reminderEvent.locale).toBe("hi");
  });

  it("puts the order number, not the internal id, in the email subject", async () => {
    const mailer = catcher();
    await sendFailedPaymentReminder(failedPaymentReminderEvent({ ...order, locale: "en" }), {
      store: memoryStore(),
      mailer,
      siteUrl: SITE,
    });
    const [mail] = mailer.sent;
    expect(mail.subject).toContain("ORD-000001");
    expect(mail.subject).not.toContain("cmj4x0sample0internal0id");
  });
});

describe("reminder delay", () => {
  function setup(options: { delayMs: number; unpaid?: () => boolean }) {
    const store = memoryStore();
    const mailer = catcher();
    const timers: { run: () => void; ms: number }[] = [];
    const errors: unknown[] = [];
    const deps = {
      delayMs: options.delayMs,
      isStillUnpaid: async () => options.unpaid?.() ?? true,
      send: (e: FailedPaymentEvent) =>
        sendFailedPaymentReminder(e, { store, mailer, siteUrl: SITE }),
      setTimer: (run: () => void, ms: number) => {
        timers.push({ run, ms });
      },
      onDelayedError: (error: unknown) => {
        errors.push(error);
      },
      now: () => new Date("2026-12-24T10:00:00Z"),
    };
    return { deps, mailer, timers, errors };
  }

  /** Lets the timer's async send finish. */
  const settle = () => new Promise((resolve) => setTimeout(resolve, 30));

  it("sends straight away when the delay is 0", async () => {
    const { deps, mailer, timers } = setup({ delayMs: 0 });
    const result = await scheduleFailedPaymentReminder(event(), deps);
    expect(result.status).toBe("sent");
    expect(timers).toHaveLength(0);
    expect(mailer.sent).toHaveLength(1);
  });

  it("waits for the delay, then sends once", async () => {
    const { deps, mailer, timers } = setup({ delayMs: 30 * 60_000 });

    const result = await scheduleFailedPaymentReminder(event(), deps);
    expect(result).toEqual({ status: "scheduled", sendAt: new Date("2026-12-24T10:30:00Z") });
    expect(timers).toEqual([{ run: expect.any(Function), ms: 30 * 60_000 }]);
    expect(mailer.sent).toHaveLength(0);

    timers[0].run();
    await settle();
    expect(mailer.sent).toHaveLength(1);
    expect(mailer.sent[0].subject).toContain("ORD-000001");
  });

  it("sends nothing if the order was paid during the wait", async () => {
    let unpaid = true;
    const { deps, mailer, timers } = setup({ delayMs: 60_000, unpaid: () => unpaid });

    await scheduleFailedPaymentReminder(event(), deps);
    unpaid = false; // the customer paid on a second try
    timers[0].run();
    await settle();
    expect(mailer.sent).toHaveLength(0);
  });

  it("sends nothing straight away if the order is already paid", async () => {
    const { deps, mailer } = setup({ delayMs: 0, unpaid: () => false });
    expect(await scheduleFailedPaymentReminder(event(), deps)).toEqual({ status: "order-paid" });
    expect(mailer.sent).toHaveLength(0);
  });

  it("still sends one reminder for several failures during the wait", async () => {
    const { deps, mailer, timers } = setup({ delayMs: 60_000 });
    for (let i = 0; i < 3; i += 1) await scheduleFailedPaymentReminder(event(), deps);
    timers.forEach((t) => t.run());
    await settle();
    expect(mailer.sent).toHaveLength(1);
  });

  it("schedules nothing for an order without an email", async () => {
    const { deps, timers } = setup({ delayMs: 60_000 });
    expect(await scheduleFailedPaymentReminder(event({ customerEmail: null }), deps)).toEqual({
      status: "no-email",
    });
    expect(timers).toHaveLength(0);
  });

  it("reports a delayed send that fails, without throwing", async () => {
    const { deps, timers, errors } = setup({ delayMs: 60_000 });
    await scheduleFailedPaymentReminder(event({ customerEmail: "asha@gmail.com" }), deps);
    timers[0].run();
    await settle();
    expect(errors).toHaveLength(1);
    expect(errors[0]).toBeInstanceOf(UnsafeEmailError);
  });
});
