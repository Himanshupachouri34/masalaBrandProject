import { SAMPLE_TRACKING_ORDERS } from "./sample-orders";
import type { OrderLookup, TrackableOrder } from "./types";
import { normaliseOrderNumber } from "./view";

/** Reads the SAMPLE tracking orders until F3's Order model is in. */
export class SampleOrderLookup implements OrderLookup {
  constructor(private readonly now: () => Date = () => new Date()) {}

  async findByNumber(orderNumber: string): Promise<TrackableOrder | null> {
    const wanted = normaliseOrderNumber(orderNumber);
    const sample = SAMPLE_TRACKING_ORDERS.find((o) => o.orderNumber === wanted);
    if (!sample) return null;
    const now = this.now().getTime();
    const placedAt = new Date(now - sample.placedMinutesAgo * 60_000);
    return {
      orderNumber: sample.orderNumber,
      phone: sample.phone,
      placedAt,
      packedAt: sample.packed ? new Date(placedAt.getTime() + 60 * 60_000) : null,
      awb: sample.shipment?.awb ?? null,
    };
  }
}
