import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import type { OrderEmailStore } from "./types";

/**
 * One OrderEmail row per order and kind. The pair is the primary key, so
 * the database itself stops a second confirmation or dispatch email.
 */
export function createPrismaOrderEmailStore(prisma: PrismaClient): OrderEmailStore {
  return {
    async claim(orderId, kind) {
      try {
        await prisma.orderEmail.create({ data: { orderId, kind, status: "sending" } });
        return true;
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
          return false;
        }
        throw error;
      }
    },
    async markSent(orderId, kind, messageId) {
      await prisma.orderEmail.update({
        where: { orderId_kind: { orderId, kind } },
        data: { status: "sent", messageId, sentAt: new Date() },
      });
    },
    async release(orderId, kind) {
      await prisma.orderEmail.deleteMany({ where: { orderId, kind, status: "sending" } });
    },
  };
}
