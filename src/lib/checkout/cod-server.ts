import { getPrisma } from "@/lib/db/prisma";
import { COD_MAX_ATTEMPTS, COD_SETTING_KEYS, type CodSettings, parseCodSettings } from "./cod";
import type { CodConfirmStore } from "./cod-confirm";
import { codConfirmedOrder } from "./cod-invoice";

/** Server only: the COD settings admin has set (off unless switched on). */
export async function getCodSettings(): Promise<CodSettings> {
  const rows = await getPrisma().siteSetting.findMany({
    where: { key: { in: Object.values(COD_SETTING_KEYS) } },
  });
  return parseCodSettings(Object.fromEntries(rows.map((row) => [row.key, row.value])));
}

/** Prisma storage for confirmCod(): each write is one conditional UPDATE. */
export function prismaCodConfirmStore(prisma = getPrisma()): CodConfirmStore {
  return {
    find: (orderId) =>
      prisma.order.findUnique({
        where: { id: orderId },
        select: { id: true, paymentMethod: true, codCodeHash: true, codAttempts: true, codConfirmedAt: true },
      }),
    async claimTry(orderId) {
      const { count } = await prisma.order.updateMany({
        where: { id: orderId, codConfirmedAt: null, codAttempts: { lt: COD_MAX_ATTEMPTS } },
        data: { codAttempts: { increment: 1 } },
      });
      return count === 1;
    },
    async markConfirmed(orderId, codeHash, at) {
      const { count } = await prisma.order.updateMany({
        where: { id: orderId, codConfirmedAt: null, codCodeHash: codeHash },
        data: { codConfirmedAt: at },
      });
      return count === 1;
    },
  };
}

/**
 * Issues and emails the GST invoice (#30) for a COD order once its code is
 * confirmed. The order is "cod_pending" from placement; #30 never issues a
 * second invoice for the same order. Never throws.
 */
export async function invoiceConfirmedCodOrder(orderId: string): Promise<void> {
  try {
    const order = await getPrisma().order.findUnique({ where: { id: orderId } });
    const confirmed = order ? codConfirmedOrder(order) : null;
    if (!confirmed) return;
    const { invoiceOrderOnConfirm } = await import("@/lib/invoice");
    await invoiceOrderOnConfirm(confirmed);
  } catch (error) {
    console.error(`GST invoice for COD order ${orderId} could not be issued`, error);
  }
}
