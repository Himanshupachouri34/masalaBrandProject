import { getCourier } from "@/lib/courier";
import type { CourierService } from "@/lib/courier/types";
import { AttemptLimiter } from "./limiter";
import { SampleOrderLookup } from "./sample-lookup";
import type { OrderLookup, TrackingView } from "./types";
import { buildTrackingView, normaliseOrderNumber, phonesMatch } from "./view";

export type * from "./types";

export type TrackResult =
  | { kind: "found"; view: TrackingView }
  | { kind: "not_found" }
  | { kind: "invalid" }
  | { kind: "too_many"; retryAfterMinutes: number };

export interface TrackDeps {
  orders: OrderLookup;
  courier: CourierService;
  limiter: AttemptLimiter;
  /** Waits before answering; replaced in tests. */
  sleep?: (ms: number) => Promise<void>;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Looks up an order for the tracking page. A wrong order number and a
 * wrong phone get the same answer, so the page never reveals which
 * order numbers exist.
 */
export async function trackOrder(
  input: { orderNumber: string; phone: string; visitor: string },
  deps: TrackDeps,
): Promise<TrackResult> {
  const orderNumber = normaliseOrderNumber(input.orderNumber);
  const phoneDigits = input.phone.replace(/\D/g, "");
  if (!orderNumber || orderNumber.length > 40 || phoneDigits.length < 10 || phoneDigits.length > 13) {
    return { kind: "invalid" };
  }

  const keys = [`visitor:${input.visitor}`, `order:${orderNumber}`];
  const limit = deps.limiter.check(keys);
  if (!limit.allowed) {
    return { kind: "too_many", retryAfterMinutes: Math.max(1, Math.ceil(limit.retryAfterMs / 60_000)) };
  }
  if (limit.delayMs > 0) await (deps.sleep ?? wait)(limit.delayMs);

  const order = await deps.orders.findByNumber(orderNumber);
  if (!order || !phonesMatch(input.phone, order.phone)) {
    deps.limiter.fail(keys);
    return { kind: "not_found" };
  }
  const shipment = order.awb ? await deps.courier.track(order.awb) : null;
  return { kind: "found", view: buildTrackingView(order, shipment) };
}

const globalForTracking = globalThis as unknown as { trackingLimiter?: AttemptLimiter };

/** The app's dependencies: sample orders for now, the configured courier. */
export function getTrackDeps(): TrackDeps {
  globalForTracking.trackingLimiter ??= new AttemptLimiter();
  return {
    orders: new SampleOrderLookup(),
    courier: getCourier(),
    limiter: globalForTracking.trackingLimiter,
  };
}
