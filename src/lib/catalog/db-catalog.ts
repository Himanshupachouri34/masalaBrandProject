import type { PrismaClient } from "@/generated/prisma/client";
import type { StockStore } from "@/lib/stock/types";
import type { CartCatalog, SellableItem } from "./port";

/**
 * The cart's view of F3's catalogue: published products' pack sizes, by SKU.
 *
 * Plain SQL against F3's "Product" and "PackSize" tables, so it doesn't
 * depend on F3's generated types and works as soon as F3's migration runs.
 * Before that, it knows no products. Availability comes from the stock
 * store, so the starter combo shows the stock of its scarcest masala.
 */
interface Row {
  sku: string;
  grams: number;
  pricePaise: number;
  nameEn: string;
  nameHi: string;
}

function isMissingTable(error: unknown): boolean {
  const e = error as { code?: string; meta?: { code?: string }; message?: string };
  return e?.meta?.code === "42P01" || e?.code === "42P01" || /relation "(PackSize|Product)" does not exist/.test(e?.message ?? "");
}

export function toSellable(row: Row, available: number): SellableItem {
  return {
    skuId: row.sku,
    productName: { en: row.nameEn, hi: row.nameHi },
    packLabel: `${row.grams} g`,
    unitPricePaise: Number(row.pricePaise),
    available: Math.max(0, available),
  };
}

export function createDbCartCatalog(prisma: PrismaClient, stock: () => Promise<StockStore>): CartCatalog {
  return {
    async findSellable(skuIds) {
      const result = new Map<string, SellableItem>();
      if (skuIds.length === 0) return result;
      let rows: Row[];
      try {
        rows = await prisma.$queryRaw<Row[]>`
          SELECT ps.sku, ps.grams, ps."pricePaise", p."nameEn", p."nameHi"
          FROM "PackSize" ps JOIN "Product" p ON p.id = ps."productId"
          WHERE ps.sku = ANY(${[...skuIds]}) AND p.status = 'PUBLISHED'`;
      } catch (error) {
        if (isMissingTable(error)) return result;
        throw error;
      }
      const available = await (await stock()).available(rows.map((row) => row.sku));
      for (const row of rows) result.set(row.sku, toSellable(row, available.get(row.sku) ?? 0));
      return result;
    },
  };
}
