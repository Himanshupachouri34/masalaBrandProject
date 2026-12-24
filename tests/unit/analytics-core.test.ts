import { describe, expect, it, vi } from "vitest";
import { createTracker, createViewDeduper, type AnalyticsProvider } from "@/lib/analytics/core";
import { analyticsProviders } from "@/lib/analytics/providers";

const noIds = () => ({ metaPixelId: "", gaMeasurementId: "" });
const fixedNow = () => new Date("2026-12-24T10:00:00.000Z");

function fakeLog() {
  return { info: vi.fn(), warn: vi.fn() };
}

function fakeProvider(overrides: Partial<AnalyticsProvider> = {}): AnalyticsProvider {
  return { idKey: "metaPixelId", name: "fake", runsOn: ["client"], send: vi.fn(), ...overrides };
}

describe("tracker (10.1)", () => {
  it("ships with no providers, so the dummy build can't send anything", () => {
    expect(analyticsProviders).toEqual([]);
  });

  it("with no IDs set, sends nothing and prints the event to the debug log", () => {
    const log = fakeLog();
    const provider = fakeProvider();
    const track = createTracker({ source: "client", ids: noIds, providers: [provider], log, now: fixedNow });

    const outcome = track("product_viewed", { productSlug: "SAMPLE-haldi" });

    expect(outcome.status).toBe("logged");
    expect(provider.send).not.toHaveBeenCalled();
    expect(log.info).toHaveBeenCalledTimes(1);
    expect(log.info).toHaveBeenCalledWith("[analytics] product_viewed", {
      name: "product_viewed",
      props: { productSlug: "SAMPLE-haldi" },
      source: "client",
      at: "2026-12-24T10:00:00.000Z",
    });
  });

  it("sends through a provider only when its ID is set and it runs on that side", () => {
    const log = fakeLog();
    const pixel = fakeProvider();
    const serverOnly = fakeProvider({ name: "server-only", runsOn: ["server"] });
    const track = createTracker({
      source: "client",
      ids: () => ({ metaPixelId: "123", gaMeasurementId: "" }),
      providers: [pixel, serverOnly],
      log,
    });

    const outcome = track("whatsapp_clicked", { pagePath: "/en" });

    expect(outcome).toMatchObject({ status: "sent", providers: ["fake"] });
    expect(pixel.send).toHaveBeenCalledTimes(1);
    expect(serverOnly.send).not.toHaveBeenCalled();
    expect(log.info).not.toHaveBeenCalled();
  });

  it("warns once when an ID is set but no provider for it exists yet, and still sends nothing", () => {
    const log = fakeLog();
    const track = createTracker({
      source: "client",
      ids: () => ({ metaPixelId: "", gaMeasurementId: "G-TEST" }),
      providers: [],
      log,
    });
    track("product_viewed", { productSlug: "a" });
    track("product_viewed", { productSlug: "b" });
    expect(log.warn).toHaveBeenCalledTimes(1);
    expect(log.info).toHaveBeenCalledTimes(2);
  });

  it("drops a bad event with a warning instead of throwing", () => {
    const log = fakeLog();
    const track = createTracker({ source: "server", ids: noIds, providers: [], log });
    const outcome = track("purchase", { orderReference: "not-a-ref", valuePaise: 1, currency: "INR" });
    expect(outcome.status).toBe("dropped");
    expect(log.info).not.toHaveBeenCalled();
    expect(log.warn).toHaveBeenCalledTimes(1);
  });

  it("never lets a failing provider break the shop", async () => {
    const log = fakeLog();
    const throws = fakeProvider({ name: "throws", send: () => { throw new Error("boom"); } });
    const rejects = fakeProvider({ name: "rejects", send: () => Promise.reject(new Error("down")) });
    const track = createTracker({
      source: "client",
      ids: () => ({ metaPixelId: "1", gaMeasurementId: "" }),
      providers: [throws, rejects],
      log,
    });
    expect(() => track("whatsapp_clicked", { pagePath: "/en" })).not.toThrow();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(log.warn).toHaveBeenCalledTimes(2);
  });
});

describe("view deduper", () => {
  it("counts the same view within the window once, and again after it", () => {
    let t = 0;
    const isRepeat = createViewDeduper(1000, () => t);
    expect(isRepeat("product_viewed:a")).toBe(false);
    expect(isRepeat("product_viewed:a")).toBe(true); // React's double effect
    expect(isRepeat("product_viewed:b")).toBe(false);
    t = 5000;
    expect(isRepeat("product_viewed:a")).toBe(false); // a later visit is a new view
  });
});
