import { getPrisma } from "@/lib/db/prisma";
import { getEnv } from "@/lib/env";
import { getMailer } from "@/lib/mail";
import {
  sendFailedPaymentReminder,
  type FailedPaymentEvent,
  type ReminderResult,
} from "./failed-payment";
import { createPrismaReminderStore } from "./prisma-store";

export type { FailedPaymentEvent, ReminderResult } from "./failed-payment";

/**
 * Call this when a payment fails (task 2.3). Sends one reminder email per
 * order to the local mail catcher, with a link back to the cart.
 */
export function remindAboutFailedPayment(event: FailedPaymentEvent): Promise<ReminderResult> {
  return sendFailedPaymentReminder(event, {
    store: createPrismaReminderStore(getPrisma()),
    mailer: getMailer(),
    siteUrl: getEnv().SITE_URL,
  });
}
