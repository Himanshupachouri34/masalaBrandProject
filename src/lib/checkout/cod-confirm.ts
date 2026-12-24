import { COD_MAX_ATTEMPTS, codCodeMatches } from "./cod";

/** What confirming a COD code needs from the order. */
export interface CodOrderRow {
  id: string;
  paymentMethod: string;
  codCodeHash: string | null;
  codAttempts: number;
  codConfirmedAt: Date | null;
}

/**
 * Storage for COD confirmation. Both writes are conditional, so parallel
 * requests can't get round the 5-try limit or confirm an order twice.
 */
export interface CodConfirmStore {
  find(orderId: string): Promise<CodOrderRow | null>;
  /** Uses up one try, only while fewer than 5 are used and the order is unconfirmed. True if it did. */
  claimTry(orderId: string): Promise<boolean>;
  /** Marks the order confirmed, only if it still isn't and the code wasn't replaced meanwhile. True if it did. */
  markConfirmed(orderId: string, codeHash: string, at: Date): Promise<boolean>;
}

export type CodConfirmResult =
  | { status: "confirmed" }
  | { status: "already_confirmed" }
  | { status: "wrong_code"; triesLeft: number }
  | { status: "too_many_attempts" }
  | { status: "not_found" };

/**
 * Checks a code the shopper typed (2.7). A try is claimed in the database
 * before the code is compared, so at most 5 codes are ever checked per
 * order, however many requests arrive at once. Only the request that
 * actually marks the order confirmed answers "confirmed" and runs
 * `onConfirmed` (the COD invoice), so that happens once.
 */
export async function confirmCod(
  store: CodConfirmStore,
  orderId: string,
  typed: string,
  onConfirmed: (orderId: string) => Promise<void> = async () => {},
  now: () => Date = () => new Date(),
): Promise<CodConfirmResult> {
  const order = await store.find(orderId);
  if (!order || order.paymentMethod !== "cod" || !order.codCodeHash) return { status: "not_found" };
  if (order.codConfirmedAt) return { status: "already_confirmed" };

  if (!(await store.claimTry(orderId))) {
    const latest = await store.find(orderId);
    return latest?.codConfirmedAt ? { status: "already_confirmed" } : { status: "too_many_attempts" };
  }

  // Read again after claiming: the try count and the code as they are now.
  const claimed = await store.find(orderId);
  if (!claimed?.codCodeHash) return { status: "not_found" };
  const triesLeft = Math.max(0, COD_MAX_ATTEMPTS - claimed.codAttempts);

  if (codCodeMatches(orderId, claimed.codCodeHash, typed)) {
    if (await store.markConfirmed(orderId, claimed.codCodeHash, now())) {
      await onConfirmed(orderId);
      return { status: "confirmed" };
    }
    const latest = await store.find(orderId);
    if (latest?.codConfirmedAt) return { status: "already_confirmed" };
    // A new code was sent between the check and the write.
    return triesLeft > 0 ? { status: "wrong_code", triesLeft } : { status: "too_many_attempts" };
  }
  return triesLeft > 0 ? { status: "wrong_code", triesLeft } : { status: "too_many_attempts" };
}
