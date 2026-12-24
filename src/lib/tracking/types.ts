/**
 * What the tracking page needs to know about an order (task 5.3). Kept
 * small on purpose: the Order model from F3 will provide it, and until
 * then SampleOrderLookup does.
 */
export interface TrackableOrder {
  orderNumber: string;
  /** As the customer gave it at checkout. */
  phone: string;
  placedAt: Date;
  packedAt: Date | null;
  /** The courier's tracking number, once the parcel is booked. */
  awb: string | null;
}

export interface OrderLookup {
  findByNumber(orderNumber: string): Promise<TrackableOrder | null>;
}

/** What the customer sees, oldest stage first. */
export const STAGES = ["placed", "packed", "shipped", "out_for_delivery", "delivered", "returned"] as const;
export type Stage = (typeof STAGES)[number];

export interface TrackingStep {
  stage: Stage;
  done: boolean;
  current: boolean;
  /** ISO time the stage was reached, when known. */
  at: string | null;
}

export interface TrackingView {
  orderNumber: string;
  stage: Stage;
  steps: TrackingStep[];
  courierName: string | null;
  awb: string | null;
  trackingUrl: string | null;
}
