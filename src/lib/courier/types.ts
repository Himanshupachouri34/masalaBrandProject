/**
 * Every courier integration implements this interface. The dummy build
 * uses MockCourier; a real courier is added later behind the same shape,
 * so checkout and tracking code never changes.
 */
export interface PincodeCheck {
  pincode: string;
  serviceable: boolean;
  codAvailable: boolean;
  estimatedDays: number | null;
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
  awb: string;
  events: TrackingEvent[];
}

export interface CourierService {
  checkPincode(pincode: string): Promise<PincodeCheck>;
  createShipment(orderId: string, pincode: string): Promise<Shipment>;
  track(awb: string): Promise<Shipment | null>;
}
