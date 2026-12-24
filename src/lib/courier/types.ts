import type { Paise } from "@/lib/money/gst";

/**
 * Every courier integration implements CourierService. The dummy build
 * uses MockCourier; a real aggregator is added later behind the same
 * shape, so checkout (2.4), tracking (5.3) and order emails (5.4) never
 * change. Callers get a courier from getCourier(), never a class directly.
 */

export interface PincodeCheck {
  pincode: string;
  serviceable: boolean;
  codAvailable: boolean;
  estimatedDays: number | null;
}

export interface RateQuery {
  pincode: string;
  /** Packed weight of the whole order. */
  weightGrams: number;
  cod: boolean;
}

export interface CourierRate {
  /** Shown to staff, e.g. "SAMPLE-Surface". */
  serviceName: string;
  /** Shipping charge, GST included. */
  price: Paise;
  /** Extra charge for cash on delivery (0 when cod is false). */
  codFee: Paise;
  estimatedDays: number;
}

export interface ShipmentAddress {
  name: string;
  phone: string;
  /** Street lines, without the pincode. */
  lines: string[];
  pincode: string;
}

export interface CreateShipmentInput {
  /** The shop's order number, printed on the label. */
  orderNumber: string;
  to: ShipmentAddress;
  weightGrams: number;
  /** Amount the courier collects on delivery, or 0 for prepaid orders. */
  codAmount: Paise;
}

export type TrackingStatus =
  | "created"
  | "picked_up"
  | "in_transit"
  | "out_for_delivery"
  | "delivered"
  | "returned";

export interface TrackingEvent {
  status: TrackingStatus;
  at: Date;
  location: string;
}

export interface Shipment {
  /** Air waybill number: the courier's tracking number. */
  awb: string;
  orderNumber: string;
  courierName: string;
  /** Public page where the customer can follow the parcel. */
  trackingUrl: string;
  /** Printable shipping label for the packer. */
  labelUrl: string;
  /** Oldest first; the last event is the current status. */
  events: TrackingEvent[];
}

export interface ShippingLabel {
  awb: string;
  orderNumber: string;
  courierName: string;
  serviceName: string;
  from: ShipmentAddress;
  to: ShipmentAddress;
  weightGrams: number;
  codAmount: Paise;
  createdAt: Date;
}

export interface CourierService {
  /** Can we deliver to this pincode, and is COD allowed there? */
  checkPincode(pincode: string): Promise<PincodeCheck>;
  /** Shipping options for a parcel; empty when the pincode isn't served. */
  getRates(query: RateQuery): Promise<CourierRate[]>;
  /** Books a pickup. Throws if the pincode isn't served. */
  createShipment(input: CreateShipmentInput): Promise<Shipment>;
  getLabel(awb: string): Promise<ShippingLabel | null>;
  /** Current tracking events, or null for an unknown AWB. */
  track(awb: string): Promise<Shipment | null>;
}

/** Current status of a shipment: its last event. */
export function currentStatus(shipment: Shipment): TrackingStatus {
  return shipment.events.at(-1)?.status ?? "created";
}
