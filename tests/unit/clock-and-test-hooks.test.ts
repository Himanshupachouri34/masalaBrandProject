import { afterEach, describe, expect, it, vi } from "vitest";
import { nowFrom, testHooksEnabled } from "@/lib/clock";
import { parseEnv } from "@/lib/env";
import type { MailMessage } from "@/lib/mail";
import { runTestPayment, TestPayError, type TestPayDeps } from "@/lib/payments/test-pay";
import { memoryInvoiceStore, sampleOrder, seller } from "./invoice/fixtures";

// Route handlers call connection(), which needs a Next.js request scope.
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  connection: async () => {},
}));

const real = () => new Date("2026-12-24T10:00:00Z");
const hooks = (over: Partial<{ E2E_TEST_HOOKS: string; APP_NOW: string; NODE_ENV: string }> = {}) => ({
  E2E_TEST_HOOKS: "1",
  APP_NOW: "",
  NODE_ENV: "development",
  ...over,
});

describe("testHooksEnabled", () => {
  it("is on only with E2E_TEST_HOOKS=1 outside production", () => {
    expect(testHooksEnabled(hooks())).toBe(true);
    expect(testHooksEnabled(hooks({ NODE_ENV: "test" }))).toBe(true);
    expect(testHooksEnabled(hooks({ E2E_TEST_HOOKS: "0" }))).toBe(false);
  });

  it("is refused in production even with the flag set", () => {
    expect(testHooksEnabled(hooks({ NODE_ENV: "production" }))).toBe(false);
  });
});

describe("nowFrom", () => {
  it("uses APP_NOW under test hooks", () => {
    expect(nowFrom(hooks({ APP_NOW: "2027-04-01T00:00:00+05:30" }), real)).toEqual(
      new Date("2027-03-31T18:30:00Z"),
    );
  });

  it("uses the real clock when APP_NOW is empty", () => {
    expect(nowFrom(hooks(), real)).toEqual(real());
  });

  it("ignores APP_NOW without the flag, and in production", () => {
    const appNow = "2027-04-01T00:00:00+05:30";
    expect(nowFrom(hooks({ E2E_TEST_HOOKS: "0", APP_NOW: appNow }), real)).toEqual(real());
    expect(nowFrom(hooks({ NODE_ENV: "production", APP_NOW: appNow }), real)).toEqual(real());
  });
});

describe("settings", () => {
  const base = { DATABASE_URL: "postgresql://u:p@localhost:5432/db" };

  it("keeps the hooks off by default", () => {
    const env = parseEnv(base);
    expect(env.E2E_TEST_HOOKS).toBe("0");
    expect(env.APP_NOW).toBe("");
  });

  it("refuses an APP_NOW that isn't a date", () => {
    expect(() => parseEnv({ ...base, APP_NOW: "next tuesday" })).toThrow(/APP_NOW/);
  });
});

describe("runTestPayment", () => {
  function fakeDeps(provider: "mock" | "razorpay" = "mock") {
    const calls: string[] = [];
    const deps: TestPayDeps = {
      provider,
      startPayment: vi.fn(async (orderId: string) => {
        calls.push(`start ${orderId}`);
        return {
          provider: "mock" as const,
          providerOrderId: "order_mock_1",
          amountPaise: 500,
          currency: "INR" as const,
          reference: "ORD-000001",
          keyId: null,
        };
      }),
      simulate: vi.fn(async (id: string, method: string, outcome: string) => {
        calls.push(`simulate ${id} ${method} ${outcome}`);
      }),
      confirmPayment: vi.fn(async (input: { orderId: string; providerOrderId: string }) => {
        calls.push(`confirm ${input.orderId} ${input.providerOrderId}`);
        return {} as Awaited<ReturnType<TestPayDeps["confirmPayment"]>>;
      }),
    };
    return { deps, calls };
  }

  it("pays through start, the mock gateway and confirm, like a shopper", async () => {
    const { deps, calls } = fakeDeps();
    await runTestPayment({ orderId: "o1", outcome: "success" }, deps);
    expect(calls).toEqual([
      "start o1",
      "simulate order_mock_1 upi_intent success",
      "confirm o1 order_mock_1",
    ]);
  });

  it("fails with the chosen method", async () => {
    const { deps, calls } = fakeDeps();
    await runTestPayment({ orderId: "o1", outcome: "fail", method: "card" }, deps);
    expect(calls[1]).toBe("simulate order_mock_1 card failure");
  });

  it("abandons by confirming with no result from the gateway", async () => {
    const { deps, calls } = fakeDeps();
    await runTestPayment({ orderId: "o1", outcome: "abandon" }, deps);
    expect(calls).toEqual(["start o1", "confirm o1 order_mock_1"]);
  });

  it("needs the mock gateway", async () => {
    const { deps } = fakeDeps("razorpay");
    await expect(runTestPayment({ orderId: "o1", outcome: "success" }, deps)).rejects.toThrow(TestPayError);
    expect(deps.startPayment).not.toHaveBeenCalled();
  });
});

/** Loads a module fresh with these settings (getEnv caches what it read). */
async function withEnv<T>(env: Record<string, string>, load: () => Promise<T>): Promise<T> {
  vi.resetModules();
  vi.stubEnv("DATABASE_URL", "postgresql://u:p@localhost:5432/db");
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  return load();
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("POST /api/test/pay", () => {
  const request = (body: unknown) =>
    new Request("http://localhost/api/test/pay", { method: "POST", body: JSON.stringify(body) });

  it("does not exist in production, even with E2E_TEST_HOOKS=1", async () => {
    const { POST } = await withEnv({ E2E_TEST_HOOKS: "1", NODE_ENV: "production" }, () =>
      import("@/app/api/test/pay/route"),
    );
    const response = await POST(request({ orderId: "o1", outcome: "success" }));
    expect(response.status).toBe(404);
  });

  it("does not exist when the flag is off", async () => {
    const { POST } = await withEnv({ E2E_TEST_HOOKS: "0", NODE_ENV: "development" }, () =>
      import("@/app/api/test/pay/route"),
    );
    expect((await POST(request({ orderId: "o1", outcome: "success" }))).status).toBe(404);
  });

  it("answers when the flag is on outside production", async () => {
    const { POST } = await withEnv({ E2E_TEST_HOOKS: "1", NODE_ENV: "development" }, () =>
      import("@/app/api/test/pay/route"),
    );
    // A bad body gets a 400, which shows the route is switched on.
    expect((await POST(request({ orderId: "o1", outcome: "maybe" }))).status).toBe(400);
  });
});

describe("invoice numbers follow the app clock", () => {
  it("restarts at 1 when APP_NOW crosses 1 April", async () => {
    const store = memoryInvoiceStore();
    const sent: MailMessage[] = [];
    const issueAt = async (appNow: string, ref: string) => {
      const { issueAndEmailInvoice } = await withEnv(
        { E2E_TEST_HOOKS: "1", NODE_ENV: "test", APP_NOW: appNow },
        () => import("@/lib/invoice/service"),
      );
      return issueAndEmailInvoice(sampleOrder({ orderRef: ref }), {
        store,
        seller,
        mailer: { send: async (m) => (sent.push(m), { messageId: String(sent.length) }) },
        renderPdf: async () => new Uint8Array([1]),
      });
    };

    const march1 = await issueAt("2027-03-31T23:58:00+05:30", "SAMPLE-ORDER-1");
    const march2 = await issueAt("2027-03-31T23:59:00+05:30", "SAMPLE-ORDER-2");
    const april = await issueAt("2027-04-01T00:00:00+05:30", "SAMPLE-ORDER-3");

    expect(march1.invoice.financialYear).not.toBe(april.invoice.financialYear);
    expect(march2.invoice.sequence).toBe(march1.invoice.sequence + 1);
    expect(april.invoice.sequence).toBe(1);
  });
});
