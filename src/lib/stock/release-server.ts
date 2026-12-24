import { getPrisma } from "@/lib/db/prisma";
import {
  reclaimOrderStock,
  type ReclaimResult,
  releaseOrderStock,
  type ReleaseResult,
  type StockOrder,
} from "./release";
import { getStockStore } from "./server";

/**
 * Server only. Developer-4 calls releaseStock() from the payment flow (2.3)
 * when a payment fails, and when an order is abandoned (still unpaid after
 * the failed-payment reminder delay). Pass the Order row.
 */
export async function releaseStock(order: StockOrder): Promise<ReleaseResult> {
  const prisma = getPrisma();
  return releaseOrderStock(order, {
    store: await getStockStore(),
    async claimRelease(orderId) {
      const changed = await prisma.order.updateMany({
        where: { id: orderId, stockReleasedAt: null },
        data: { stockReleasedAt: new Date() },
      });
      return changed.count === 1;
    },
  });
}

/** Server only. Call before a retried payment on an order whose stock was released. */
export async function reclaimStock(order: StockOrder): Promise<ReclaimResult> {
  const prisma = getPrisma();
  return reclaimOrderStock(order, {
    store: await getStockStore(),
    async claimReclaim(orderId) {
      const changed = await prisma.order.updateMany({
        where: { id: orderId, stockReleasedAt: { not: null } },
        data: { stockReleasedAt: null },
      });
      return changed.count === 1;
    },
    async undoReclaim(orderId) {
      await prisma.order.update({ where: { id: orderId }, data: { stockReleasedAt: new Date() } });
    },
  });
}
