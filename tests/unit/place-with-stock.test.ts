import { describe, expect, it } from "vitest";
import { placeWithStock } from "@/lib/checkout/place";
import { InMemoryStockStore } from "@/lib/stock";

const LINE = [{ skuId: "TEST-HING-50G", quantity: 1 }];
const stockLeft = async (store: InMemoryStockStore) => (await store.available(["TEST-HING-50G"])).get("TEST-HING-50G");

describe("checkout takes stock after the total lock and before payment", () => {
  it("takes the stock, then hands over to payment", async () => {
    const store = new InMemoryStockStore({ "TEST-HING-50G": 2 });
    const result = await placeWithStock(store, LINE, async () => ({ status: "redirect", url: "/en/pay/x" }));
    expect(result).toEqual({ status: "redirect", url: "/en/pay/x" });
    expect(await stockLeft(store)).toBe(1);
  });

  it("refuses before payment when the last pack is gone, and never starts payment", async () => {
    const store = new InMemoryStockStore({ "TEST-HING-50G": 0 });
    let started = false;
    const result = await placeWithStock(store, LINE, async () => {
      started = true;
      return { status: "redirect", url: "/en/pay/x" };
    });
    expect(result).toMatchObject({ status: "out_of_stock", refusal: { reason: "sold_out" } });
    expect(started).toBe(false);
  });

  it("puts the stock back when payment doesn't go ahead (COD not ready)", async () => {
    const store = new InMemoryStockStore({ "TEST-HING-50G": 1 });
    const result = await placeWithStock(store, LINE, async () => ({ status: "not_ready" }));
    expect(result).toEqual({ status: "not_ready" });
    expect(await stockLeft(store)).toBe(1);
  });

  it("puts the stock back when the hand-over throws", async () => {
    const store = new InMemoryStockStore({ "TEST-HING-50G": 1 });
    await expect(
      placeWithStock(store, LINE, async () => {
        throw new Error("database down");
      }),
    ).rejects.toThrow("database down");
    expect(await stockLeft(store)).toBe(1);
  });

  it("two checkouts for the last pack: the second is refused", async () => {
    const store = new InMemoryStockStore({ "TEST-HING-50G": 1 });
    const go = () => placeWithStock(store, LINE, async () => ({ status: "redirect", url: "/en/pay/x" }));
    const results = await Promise.all([go(), go()]);
    expect(results.map((r) => r.status).sort()).toEqual(["out_of_stock", "redirect"]);
  });
});
