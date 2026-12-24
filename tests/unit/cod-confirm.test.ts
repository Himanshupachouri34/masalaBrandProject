import { describe, expect, it } from "vitest";
import { startCodConfirmation } from "@/lib/checkout/cod";
import { type CodConfirmStore, type CodOrderRow, confirmCod } from "@/lib/checkout/cod-confirm";
import { codConfirmedOrder } from "@/lib/checkout/cod-invoice";
import { gstStateNameToCode } from "@/lib/checkout/gst-state";

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

/** In-memory store with the same conditional writes as the Prisma one; every call yields, so requests interleave. */
function memoryStore(row: CodOrderRow) {
  let checks = 0;
  const store: CodConfirmStore = {
    async find() {
      await tick();
      return { ...row };
    },
    async claimTry() {
      await tick();
      if (row.codConfirmedAt || row.codAttempts >= 5) return false;
      row.codAttempts += 1;
      checks += 1;
      return true;
    },
    async markConfirmed(_id, codeHash, at) {
      await tick();
      if (row.codConfirmedAt || row.codCodeHash !== codeHash) return false;
      row.codConfirmedAt = at;
      return true;
    },
  };
  return { store, row, claimed: () => checks };
}

function codOrder(code = "123456"): CodOrderRow {
  return {
    id: "TEST-ORDER-1",
    paymentMethod: "cod",
    codCodeHash: startCodConfirmation("TEST-ORDER-1", code).codeHash,
    codAttempts: 0,
    codConfirmedAt: null,
  };
}

describe("COD code confirmation (2.7)", () => {
  it("confirms the right code and runs the invoice once", async () => {
    const { store, row } = memoryStore(codOrder());
    const invoiced: string[] = [];
    const result = await confirmCod(store, row.id, "123456", async (id) => {
      invoiced.push(id);
    });
    expect(result).toEqual({ status: "confirmed" });
    expect(row.codConfirmedAt).not.toBeNull();
    expect(invoiced).toEqual(["TEST-ORDER-1"]);
  });

  it("counts wrong codes and locks after 5", async () => {
    const { store, row } = memoryStore(codOrder());
    for (let left = 4; left >= 1; left--) {
      expect(await confirmCod(store, row.id, "000000")).toEqual({ status: "wrong_code", triesLeft: left });
    }
    expect(await confirmCod(store, row.id, "000000")).toEqual({ status: "too_many_attempts" });
    expect(await confirmCod(store, row.id, "123456")).toEqual({ status: "too_many_attempts" });
    expect(row.codConfirmedAt).toBeNull();
  });

  it("race: 50 parallel guesses check at most 5 codes, and the right one sent 6th is not accepted", async () => {
    const { store, row, claimed } = memoryStore(codOrder());
    const guesses = Array.from({ length: 50 }, (_, i) => String(i).padStart(6, "0"));
    guesses.splice(5, 0, "123456");
    const results = await Promise.all(guesses.map((guess) => confirmCod(store, row.id, guess)));
    expect(claimed()).toBe(5);
    expect(row.codAttempts).toBe(5);
    const checked = results.filter((r) => r.status === "wrong_code" || r.status === "confirmed");
    expect(checked.length).toBeLessThanOrEqual(5);
    expect(results.filter((r) => r.status === "confirmed")).toHaveLength(0);
    expect(row.codConfirmedAt).toBeNull();
  });

  it("race: two parallel right codes confirm once and invoice once", async () => {
    const { store, row } = memoryStore(codOrder());
    const invoiced: string[] = [];
    const onConfirmed = async (id: string) => {
      invoiced.push(id);
    };
    const results = await Promise.all([
      confirmCod(store, row.id, "123456", onConfirmed),
      confirmCod(store, row.id, "123456", onConfirmed),
    ]);
    expect(results.filter((r) => r.status === "confirmed")).toHaveLength(1);
    expect(results.filter((r) => r.status === "already_confirmed")).toHaveLength(1);
    expect(invoiced).toHaveLength(1);
  });

  it("does not confirm with a code that was replaced by a resend", async () => {
    const { store, row } = memoryStore(codOrder("123456"));
    row.codCodeHash = startCodConfirmation(row.id, "654321").codeHash;
    expect(await confirmCod(store, row.id, "123456")).toEqual({ status: "wrong_code", triesLeft: 4 });
    expect(await confirmCod(store, row.id, "654321")).toEqual({ status: "confirmed" });
  });

  it("says not_found for an online order or a missing one", async () => {
    const { store } = memoryStore({ ...codOrder(), paymentMethod: "online" });
    expect(await confirmCod(store, "TEST-ORDER-1", "123456")).toEqual({ status: "not_found" });
  });
});

describe("COD invoice input (2.5 with 2.7)", () => {
  const order = {
    number: 7,
    status: "cod_pending" as const,
    amountPaise: 22800,
    shippingPaise: 4900,
    codFeePaise: 3000,
    customerName: "Test Shopper",
    customerEmail: "shopper@example.test",
    customerPhone: "9876543210",
    shippingAddress: "12 Test Lane",
    shippingCity: "Hathras",
    shippingState: "Uttar Pradesh",
    shippingPincode: "204101",
  };

  it("uses payment mode cod with the COD fee and shipping on their own lines", () => {
    expect(codConfirmedOrder(order)).toEqual({
      reference: "ORD-000007",
      amountPaise: 22800,
      customerName: "Test Shopper",
      customerEmail: "shopper@example.test",
      customerPhone: "9876543210",
      payment: { mode: "cod" },
      shippingInclusive: 4900,
      codFeeInclusive: 3000,
      shippingAddress: { lines: ["12 Test Lane", "Hathras"], pincode: "204101", stateCode: "09" },
    });
  });

  it("gives nothing for an order that isn't confirmed (isOrderConfirmed)", () => {
    expect(codConfirmedOrder({ ...order, status: "pending" })).toBeNull();
    expect(codConfirmedOrder({ ...order, status: "failed" })).toBeNull();
  });

  it("matches state names to GST codes, and leaves the address out when it can't", () => {
    expect(gstStateNameToCode(" uttar  pradesh ")).toBe("09");
    expect(gstStateNameToCode("Atlantis")).toBeNull();
    expect(codConfirmedOrder({ ...order, shippingState: "Atlantis" })?.shippingAddress).toBeUndefined();
  });
});
