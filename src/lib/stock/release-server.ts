import { getPrisma } from "@/lib/db/prisma";
import { putBackOrderStock, retakeOrderStock } from "./release";
import { getStockStore } from "./server";

/**
 * Server only. The two hooks developer-4's payment flow (#37) calls, with
 * the shape it expects: `{ id, reference }` of the Order.
 *
 * - releaseStock: after a failed or abandoned payment. #37 claims
 *   Order.stockReleasedAt first, so this runs at most once per order.
 * - retakeStock: before a retried payment on an order whose stock went back.
 *   `{ ok: false }` means part of the order sold meanwhile; nothing is taken.
 */
export interface StockOrder {
  id: string;
  reference: string;
}

async function orderLines(orderId: string) {
  const order = await getPrisma().order.findUnique({ where: { id: orderId }, select: { id: true, cartLines: true } });
  if (!order) throw new Error(`Order ${orderId} not found`);
  return order;
}

export async function releaseStock(order: StockOrder): Promise<void> {
  await putBackOrderStock(await orderLines(order.id), await getStockStore());
}

export async function retakeStock(order: StockOrder): Promise<{ ok: boolean }> {
  const result = await retakeOrderStock(await orderLines(order.id), await getStockStore());
  return { ok: result.ok };
}
