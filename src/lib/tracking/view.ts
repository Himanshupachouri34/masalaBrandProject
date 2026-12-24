import type { Shipment, TrackingStatus } from "@/lib/courier/types";
import type { Stage, TrackableOrder, TrackingStep, TrackingView } from "./types";

const STAGE_FOR_COURIER_STATUS: Record<TrackingStatus, Stage> = {
  created: "packed",
  picked_up: "shipped",
  in_transit: "shipped",
  out_for_delivery: "out_for_delivery",
  delivered: "delivered",
  returned: "returned",
};

/** Normalises what a customer types as an order number. */
export function normaliseOrderNumber(value: string): string {
  return value.trim().toUpperCase().replace(/\s+/g, "");
}

/**
 * Phone numbers match on their last 10 digits, so "+91 98765 43210",
 * "09876543210" and "9876543210" are the same number.
 */
export function phonesMatch(typed: string, stored: string): boolean {
  const a = typed.replace(/\D/g, "").slice(-10);
  const b = stored.replace(/\D/g, "").slice(-10);
  return a.length === 10 && a === b;
}

/** Builds the stages the customer sees from the order and its shipment. */
export function buildTrackingView(order: TrackableOrder, shipment: Shipment | null): TrackingView {
  const reached = new Map<Stage, Date | null>();
  reached.set("placed", order.placedAt);
  if (order.packedAt) reached.set("packed", order.packedAt);

  for (const event of shipment?.events ?? []) {
    const stage = STAGE_FOR_COURIER_STATUS[event.status];
    // Keep the first time a stage was reached (the shop's own packing time
    // wins over the courier's booking time).
    if (!reached.get(stage)) reached.set(stage, event.at);
  }
  // Every stage before the latest one reached is done, even when the
  // courier skipped reporting it.
  const returned = reached.has("returned");
  const path: Stage[] = [
    "placed",
    "packed",
    "shipped",
    "out_for_delivery",
    returned ? "returned" : "delivered",
  ];
  let latest = 0;
  path.forEach((stage, index) => {
    if (reached.has(stage)) latest = index;
  });

  const steps: TrackingStep[] = path.map((stage, index) => ({
    stage,
    done: index <= latest,
    current: index === latest,
    at: reached.get(stage)?.toISOString() ?? null,
  }));

  return {
    orderNumber: order.orderNumber,
    stage: path[latest],
    steps,
    courierName: shipment?.courierName ?? null,
    awb: shipment?.awb ?? null,
    trackingUrl: shipment?.trackingUrl ?? null,
  };
}
