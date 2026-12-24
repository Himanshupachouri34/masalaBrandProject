"use server";

import { z } from "zod";
import { COD_MAX_ATTEMPTS, newCodCode, startCodConfirmation } from "@/lib/checkout/cod";
import { type CodConfirmResult, confirmCod } from "@/lib/checkout/cod-confirm";
import { invoiceConfirmedCodOrder, prismaCodConfirmStore } from "@/lib/checkout/cod-server";
import { getCodCodeSender } from "@/lib/checkout/cod-mail";
import { getPrisma } from "@/lib/db/prisma";
import { orderReference } from "@/lib/payments/status";

export type { CodConfirmResult } from "@/lib/checkout/cod-confirm";

const input = z.object({ orderId: z.string().min(1).max(64), code: z.string().max(12) });

/**
 * Checks the 6-digit COD code (2.7). A try is claimed before the code is
 * compared, so 5 tries is a hard limit even with parallel requests. On the
 * one request that confirms the order, the GST invoice is issued (#30).
 */
export async function confirmCodAction(raw: unknown): Promise<CodConfirmResult> {
  const { orderId, code } = input.parse(raw);
  return confirmCod(prismaCodConfirmStore(), orderId, code, invoiceConfirmedCodOrder);
}

/** Sends a fresh code (the old one stops working). Not after confirmation or a lock. */
export async function resendCodCodeAction(orderId: unknown): Promise<{ sent: boolean }> {
  const id = z.string().min(1).max(64).parse(orderId);
  const prisma = getPrisma();
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order || order.paymentMethod !== "cod" || order.codConfirmedAt || order.codAttempts >= COD_MAX_ATTEMPTS || !order.customerEmail) {
    return { sent: false };
  }
  const code = newCodCode();
  // Conditional, so a code is never replaced after the order was confirmed or locked.
  const { count } = await prisma.order.updateMany({
    where: { id, codConfirmedAt: null, codAttempts: { lt: COD_MAX_ATTEMPTS } },
    data: { codCodeHash: startCodConfirmation(id, code).codeHash },
  });
  if (count !== 1) return { sent: false };
  await getCodCodeSender().send(
    { email: order.customerEmail, name: order.customerName ?? "", locale: order.locale === "hi" ? "hi" : "en" },
    orderReference(order.number),
    code,
  );
  return { sent: true };
}
