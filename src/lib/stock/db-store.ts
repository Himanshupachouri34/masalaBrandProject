import type { PrismaClient } from "@/generated/prisma/client";
import { normaliseLines } from "./rules";
import type { StockLine, StockRefusal, StockStore, TakeResult } from "./types";

/**
 * Stock kept in the pack size table from F3 ("PackSize": sku, stock).
 *
 * Written with plain SQL so it doesn't depend on F3's generated Prisma
 * types: it works as soon as F3's migration has run. Before that the table
 * doesn't exist, and every pack size reads as unknown (nothing can be bought).
 */
class Refused extends Error {
  constructor(readonly refusal: StockRefusal) {
    super(`Stock refused for ${refusal.skuId}`);
  }
}

/** Postgres "undefined_table": F3's migration hasn't run yet. */
function isMissingTable(error: unknown): boolean {
  const e = error as { code?: string; meta?: { code?: string }; message?: string };
  return e?.meta?.code === "42P01" || e?.code === "42P01" || /relation "PackSize" does not exist/.test(e?.message ?? "");
}

export function createDbStockStore(prisma: PrismaClient): StockStore {
  async function availableOne(tx: Pick<PrismaClient, "$queryRaw">, skuId: string): Promise<number | null> {
    const rows = await tx.$queryRaw<{ stock: number }[]>`SELECT stock FROM "PackSize" WHERE sku = ${skuId}`;
    return rows.length ? Number(rows[0].stock) : null;
  }

  return {
    async take(lines: StockLine[]): Promise<TakeResult> {
      const wanted = normaliseLines(lines);
      try {
        await prisma.$transaction(async (tx) => {
          for (const { skuId, quantity } of wanted) {
            // The stock >= quantity condition is what refuses the second of two
            // orders for the last pack, even when both arrive at once.
            const changed = await tx.$executeRaw`
              UPDATE "PackSize" SET stock = stock - ${quantity}, "updatedAt" = NOW()
              WHERE sku = ${skuId} AND stock >= ${quantity}`;
            if (changed === 0) {
              const available = await availableOne(tx, skuId);
              throw new Refused(
                available === null
                  ? { ok: false, reason: "unknown_sku", skuId, available: 0 }
                  : { ok: false, reason: available === 0 ? "sold_out" : "not_enough", skuId, available },
              );
            }
          }
        });
        return { ok: true };
      } catch (error) {
        if (error instanceof Refused) return error.refusal;
        if (isMissingTable(error)) return { ok: false, reason: "unknown_sku", skuId: wanted[0]?.skuId ?? "", available: 0 };
        throw error;
      }
    },

    async putBack(lines: StockLine[]): Promise<void> {
      const wanted = normaliseLines(lines);
      await prisma.$transaction(async (tx) => {
        for (const { skuId, quantity } of wanted) {
          await tx.$executeRaw`
            UPDATE "PackSize" SET stock = stock + ${quantity}, "updatedAt" = NOW() WHERE sku = ${skuId}`;
        }
      });
    },

    async available(skuIds: string[]): Promise<Map<string, number>> {
      const result = new Map<string, number>();
      if (skuIds.length === 0) return result;
      try {
        const rows = await prisma.$queryRaw<{ sku: string; stock: number }[]>`
          SELECT sku, stock FROM "PackSize" WHERE sku = ANY(${skuIds})`;
        for (const row of rows) result.set(row.sku, Number(row.stock));
      } catch (error) {
        if (!isMissingTable(error)) throw error;
      }
      return result;
    },
  };
}
