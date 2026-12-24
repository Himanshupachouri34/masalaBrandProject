import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testHooksEnabled } from "@/lib/env";

describe("QA test hooks switch", () => {
  it("is on only with E2E_TEST_HOOKS=1 outside production", () => {
    expect(testHooksEnabled({ E2E_TEST_HOOKS: "1" }, "development")).toBe(true);
    expect(testHooksEnabled({ E2E_TEST_HOOKS: "1" }, "test")).toBe(true);
    expect(testHooksEnabled({ E2E_TEST_HOOKS: "0" }, "development")).toBe(false);
  });

  it("is always off in production, even with E2E_TEST_HOOKS=1", () => {
    expect(testHooksEnabled({ E2E_TEST_HOOKS: "1" }, "production")).toBe(false);
  });
});

describe("POST /api/test/checkout", () => {
  const saved = { ...process.env };
  const request = (body: unknown) =>
    new Request("http://localhost:3000/api/test/checkout", { method: "POST", body: JSON.stringify(body) });

  beforeEach(() => {
    vi.resetModules();
    process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test";
  });
  afterEach(() => {
    process.env = { ...saved };
    vi.doUnmock("@/app/[locale]/checkout/actions");
  });

  async function routeWith(hooks: string, nodeEnv: string) {
    process.env.E2E_TEST_HOOKS = hooks;
    vi.stubEnv("NODE_ENV", nodeEnv);
    const calls: unknown[] = [];
    vi.doMock("@/app/[locale]/checkout/actions", () => ({
      startCheckoutAction: async (body: unknown) => {
        calls.push(body);
        return { status: "unserviceable", pincode: "999999" };
      },
    }));
    const { POST } = await import("@/app/api/test/checkout/route");
    return { POST, calls };
  }

  it("answers 404 and runs nothing when the hooks are off", async () => {
    const { POST, calls } = await routeWith("0", "development");
    expect((await POST(request({}))).status).toBe(404);
    expect(calls).toHaveLength(0);
  });

  it("answers 404 in production even with E2E_TEST_HOOKS=1", async () => {
    const { POST, calls } = await routeWith("1", "production");
    expect((await POST(request({}))).status).toBe(404);
    expect(calls).toHaveLength(0);
    vi.unstubAllEnvs();
  });

  it("passes the body to the same checkout function the page uses, and returns its answer", async () => {
    const { POST, calls } = await routeWith("1", "development");
    const body = { lines: [{ skuId: "TEST-HALDI-100G", quantity: 1 }], method: "cod", details: { pincode: "999999" } };
    const response = await POST(request(body));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "unserviceable", pincode: "999999" });
    expect(calls).toEqual([body]);
    vi.unstubAllEnvs();
  });

  it("answers 400 for a body that isn't JSON", async () => {
    const { POST } = await routeWith("1", "development");
    const bad = new Request("http://localhost:3000/api/test/checkout", { method: "POST", body: "{" });
    expect((await POST(bad)).status).toBe(400);
    vi.unstubAllEnvs();
  });
});
