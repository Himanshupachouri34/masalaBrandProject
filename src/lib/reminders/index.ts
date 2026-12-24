import { getPrisma } from "@/lib/db/prisma";
import { getEnv } from "@/lib/env";
import { getMailer } from "@/lib/mail";
import { isOrderConfirmed } from "@/lib/payments/status";
import {
  scheduleFailedPaymentReminder,
  sendFailedPaymentReminder,
  type FailedPaymentEvent,
  type ReminderResult,
} from "./failed-payment";
import { createPrismaReminderStore } from "./prisma-store";

export type { FailedPaymentEvent, ReminderResult } from "./failed-payment";

/**
 * Call this when a payment fails (task 2.3). Sends one reminder email per
 * order to the local mail catcher, with a link back to the cart, after
 * FAILED_PAYMENT_REMINDER_DELAY_MINUTES (0 = straight away). Nothing is sent
 * if the order has been paid by then.
 */
export function remindAboutFailedPayment(event: FailedPaymentEvent): Promise<ReminderResult> {
  const env = getEnv();
  const prisma = getPrisma();
  return scheduleFailedPaymentReminder(event, {
    delayMs: env.FAILED_PAYMENT_REMINDER_DELAY_MINUTES * 60_000,
    async isStillUnpaid(orderId) {
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        select: { status: true },
      });
      return !!order && !isOrderConfirmed(order.status) && order.status !== "refunded";
    },
    send: (e) =>
      sendFailedPaymentReminder(e, {
        store: createPrismaReminderStore(prisma),
        mailer: getMailer(),
        siteUrl: env.SITE_URL,
      }),
  });
}
