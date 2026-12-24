import { now } from "@/lib/clock";
import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import type { ReminderStore } from "./failed-payment";

/**
 * Keeps one row per order in FailedPaymentReminder. The order id is the
 * primary key, so the database itself stops a second reminder, even when two
 * failed-payment events arrive at the same moment.
 */
export function createPrismaReminderStore(prisma: PrismaClient): ReminderStore {
  return {
    async claim(orderId) {
      try {
        await prisma.failedPaymentReminder.create({ data: { orderId, status: "sending" } });
        return true;
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
          return false;
        }
        throw error;
      }
    },

    async markSent(orderId, messageId) {
      await prisma.failedPaymentReminder.update({
        where: { orderId },
        data: { status: "sent", messageId, sentAt: now() },
      });
    },

    async release(orderId) {
      await prisma.failedPaymentReminder.deleteMany({ where: { orderId, status: "sending" } });
    },
  };
}
