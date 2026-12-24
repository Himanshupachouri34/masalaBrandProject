"use server";

import { z } from "zod";
import { COD_MAX_ATTEMPTS, confirmCodCode, newCodCode, startCodConfirmation } from "@/lib/checkout/cod";
import { getCodCodeSender } from "@/lib/checkout/cod-mail";
import { getPrisma } from "@/lib/db/prisma";
import { orderReference } from "@/lib/payments/status";

export type CodConfirmResult =
  | { status: "confirmed" }
  | { status: "wrong_code"; triesLeft: number }
  | { status: "too_many_attempts" }
  | { status: "not_found" };

const input = z.object({ orderId: z.string().min(1).max(64), code: z.string().max(12) });

/** Checks the 6-digit COD code (2.7). Each wrong try is counted; 5 lock it. */
export async function confirmCodAction(raw: unknown): Promise<CodConfirmResult> {
  const { orderId, code } = input.parse(raw);
  const prisma = getPrisma();
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.paymentMethod !== "cod" || !order.codCodeHash) return { status: "not_found" };

  const check = confirmCodCode(
    {
      orderId: order.id,
      codeHash: order.codCodeHash,
      attempts: order.codAttempts,
      confirmedAt: order.codConfirmedAt?.toISOString() ?? null,
    },
    code,
  );
  // Count the try only if no other request counted one meanwhile.
  await prisma.order.updateMany({
    where: { id: order.id, codAttempts: order.codAttempts },
    data: {
      codAttempts: check.state.attempts,
      codConfirmedAt: check.state.confirmedAt ? new Date(check.state.confirmedAt) : null,
    },
  });
  if (check.ok) return { status: "confirmed" };
  if (check.reason === "too_many_attempts") return { status: "too_many_attempts" };
  return { status: "wrong_code", triesLeft: Math.max(0, COD_MAX_ATTEMPTS - check.state.attempts) };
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
  await prisma.order.update({ where: { id }, data: { codCodeHash: startCodConfirmation(id, code).codeHash } });
  await getCodCodeSender().send(
    { email: order.customerEmail, name: order.customerName ?? "", locale: order.locale === "hi" ? "hi" : "en" },
    orderReference(order.number),
    code,
  );
  return { sent: true };
}
