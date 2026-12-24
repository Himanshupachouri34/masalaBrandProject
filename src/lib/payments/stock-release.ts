import * as stockModule from "@/lib/stock";

/**
 * Puts an order's stock back when its payment fails or is abandoned
 * (2.3 with 2.6).
 *
 * Stock (2.6, developer-3) owns how stock is put back. This file only
 * decides when: once a payment has failed, or the checkout was closed with
 * no result, and the order is still not confirmed after
 * FAILED_PAYMENT_REMINDER_DELAY_MINUTES (the same wait as the failed-payment
 * reminder, 0 = straight away). Each order's stock goes back at most once.
 *
 * The hook: when `@/lib/stock` exports `releaseStock(order)`, it is called.
 * Until it does, nothing is put back and the result says so. If stock was
 * put back and the shopper then pays on a retry, `retakeStock(order)` from
 * `@/lib/stock` is called first, when it exists (see startPayment).
 */

/** What 2.6's releaseStock and retakeStock receive. */
export interface StockOrder {
  /** Order id (cuid). */
  id: string;
  /** ORD-000001. */
  reference: string;
}

export type ReleaseStock = (order: StockOrder) => Promise<void>;
export type RetakeStock = (order: StockOrder) => Promise<{ ok: boolean }>;

/** Finds a function exported from the stock module, if 2.6 has added it. */
function stockExport<T>(name: string, mod: object): T | undefined {
  const value = (mod as Record<string, unknown>)[name];
  return typeof value === "function" ? (value as T) : undefined;
}

export function findReleaseStock(mod: object = stockModule): ReleaseStock | undefined {
  return stockExport<ReleaseStock>("releaseStock", mod);
}

export function findRetakeStock(mod: object = stockModule): RetakeStock | undefined {
  return stockExport<RetakeStock>("retakeStock", mod);
}

export type StockReleaseResult =
  | { status: "released" }
  | { status: "scheduled"; releaseAt: Date }
  /** Paid or cash on delivery by the time we looked: the stock stays taken. */
  | { status: "confirmed" }
  | { status: "already-released" }
  /** 2.6 hasn't added releaseStock yet. */
  | { status: "no-release-hook" };

export interface StockReleaseDeps {
  /** How long to wait first, in milliseconds. 0 releases now. */
  delayMs: number;
  /** The stock module's releaseStock, or undefined until 2.6 adds it. */
  releaseStock: ReleaseStock | undefined;
  /**
   * Only used to tell "confirmed" from "already-released" in the result,
   * after a claim was refused. Never used to decide whether to release.
   */
  isConfirmed(orderId: string): Promise<boolean>;
  /**
   * Marks the order's stock as released, in ONE conditional update that
   * also checks the order is still unpaid and not being paid: stockReleasedAt
   * is null AND status is pending or failed AND no payment attempt started
   * after the one that failed or was abandoned. True for exactly one caller
   * per order, and never once the order is paid, cash on delivery, or the
   * shopper has started a retry.
   */
  claim(orderId: string): Promise<boolean>;
  /** Undoes claim() when releaseStock throws, so a later try can release. */
  unclaim(orderId: string): Promise<void>;
  /** Runs `run` after `ms`. Defaults to setTimeout; tests pass their own. */
  setTimer?(run: () => void, ms: number): void;
  onDelayedError?(error: unknown): void;
  now?(): Date;
}

/** Releases now, or schedules it after the delay. Checks the order again just before. */
export async function scheduleStockRelease(
  order: StockOrder,
  deps: StockReleaseDeps,
): Promise<StockReleaseResult> {
  const release = deps.releaseStock;
  if (!release) return { status: "no-release-hook" };

  const releaseIfUnconfirmed = async (): Promise<StockReleaseResult> => {
    // The claim itself checks the order is still unpaid, so a retry that
    // pays at the same moment can never get its stock put back.
    if (!(await deps.claim(order.id))) {
      return (await deps.isConfirmed(order.id)) ? { status: "confirmed" } : { status: "already-released" };
    }
    try {
      await release(order);
    } catch (error) {
      await deps.unclaim(order.id);
      throw error;
    }
    return { status: "released" };
  };

  if (deps.delayMs <= 0) return releaseIfUnconfirmed();

  const setTimer =
    deps.setTimer ??
    ((run: () => void, ms: number) => {
      // unref: a waiting release must not keep the process alive on shutdown.
      setTimeout(run, ms).unref?.();
    });
  const onError =
    deps.onDelayedError ??
    ((error: unknown) => console.error(`Stock for order ${order.id} could not be put back`, error));

  setTimer(() => {
    releaseIfUnconfirmed().catch(onError);
  }, deps.delayMs);
  const now = deps.now?.() ?? new Date();
  return { status: "scheduled", releaseAt: new Date(now.getTime() + deps.delayMs) };
}

export type RetakeResult = "retaken" | "sold_out" | "no-hook" | "not-released";

export interface RetakeDeps {
  /** The stock module's retakeStock, or undefined until 2.6 adds it. */
  retakeStock: RetakeStock | undefined;
  /** Clears stockReleasedAt if set, in one conditional update. True if it was set. */
  clearMark(orderId: string): Promise<boolean>;
  /** Sets stockReleasedAt again, after a retake found the stock gone. */
  restoreMark(orderId: string): Promise<void>;
  /** True if stockReleasedAt is set (only to warn when there is no retake hook). */
  isMarked(orderId: string): Promise<boolean>;
}

/**
 * Takes stock again for an order whose stock was put back. A no-op
 * ("not-released") when nothing was put back, so it is safe to call on
 * every successful payment. When the stock has gone ("sold_out"), the mark
 * stays set: on a paid order that is what flags it for a refund or restock.
 */
export async function retakeAfterRelease(order: StockOrder, deps: RetakeDeps): Promise<RetakeResult> {
  if (!deps.retakeStock) {
    if (await deps.isMarked(order.id)) {
      console.warn(`Order ${order.id} had its stock put back, and 2.6 has no retakeStock yet`);
      return "no-hook";
    }
    return "not-released";
  }
  // Only one caller gets to retake: clear the mark first, put it back if the retake fails.
  if (!(await deps.clearMark(order.id))) return "not-released";
  const result = await deps.retakeStock(order);
  if (!result.ok) {
    await deps.restoreMark(order.id);
    return "sold_out";
  }
  return "retaken";
}

/**
 * A paid order whose stock was put back and couldn't be taken again: it was
 * paid for packs that are gone, so someone has to refund or restock it.
 */
export function needsStockAttention(order: { status: string; stockReleasedAt: Date | null }): boolean {
  return order.status === "paid" && order.stockReleasedAt !== null;
}
