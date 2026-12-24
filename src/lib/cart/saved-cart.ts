import type { PrismaClient } from "@/generated/prisma/client";
import { parseCartLines } from "./lines";
import type { CartLine } from "./pricing";
import { looksLikeCartToken, newCartToken, SAVED_CART_DAYS } from "./token";

/** Saves a cart under a random token so a link can reopen it. */
export interface SavedCartStore {
  save(lines: CartLine[], now?: Date): Promise<string>;
  /** The saved lines, or null for an unknown, malformed or expired token. */
  load(token: string, now?: Date): Promise<CartLine[] | null>;
}

export function createPrismaSavedCartStore(prisma: PrismaClient): SavedCartStore {
  return {
    async save(lines, now = new Date()) {
      const token = newCartToken();
      const expiresAt = new Date(now.getTime() + SAVED_CART_DAYS * 24 * 60 * 60 * 1000);
      await prisma.savedCart.create({
        data: { token, lines: JSON.stringify(lines), expiresAt },
      });
      return token;
    },

    async load(token, now = new Date()) {
      if (!looksLikeCartToken(token)) return null;
      const row = await prisma.savedCart.findUnique({ where: { token } });
      if (!row || row.expiresAt <= now) return null;
      return parseCartLines(row.lines);
    },
  };
}
