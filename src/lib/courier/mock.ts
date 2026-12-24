import type { CourierService, PincodeCheck, Shipment } from "./types";

/**
 * Local stand-in for a real courier. Sample pincodes only.
 * Task 2.4 (pincode check) and 5.2/5.3 (tracking) extend this.
 */
const SAMPLE_PINCODES: Record<string, Omit<PincodeCheck, "pincode">> = {
  "204101": { serviceable: true, codAvailable: true, estimatedDays: 2 }, // Hathras
  "110001": { serviceable: true, codAvailable: true, estimatedDays: 3 }, // New Delhi
  "400001": { serviceable: true, codAvailable: false, estimatedDays: 5 }, // Mumbai
};

export class MockCourier implements CourierService {
  private shipments = new Map<string, Shipment>();
  private counter = 0;

  async checkPincode(pincode: string): Promise<PincodeCheck> {
    const known = SAMPLE_PINCODES[pincode];
    return known
      ? { pincode, ...known }
      : { pincode, serviceable: false, codAvailable: false, estimatedDays: null };
  }

  async createShipment(orderId: string, pincode: string): Promise<Shipment> {
    const check = await this.checkPincode(pincode);
    if (!check.serviceable) {
      throw new Error(`Pincode ${pincode} is not serviceable`);
    }
    this.counter += 1;
    const awb = `SAMPLE-AWB-${String(this.counter).padStart(6, "0")}`;
    const shipment: Shipment = {
      awb,
      events: [{ status: "created", at: new Date(), location: `Order ${orderId}` }],
    };
    this.shipments.set(awb, shipment);
    return shipment;
  }

  async track(awb: string): Promise<Shipment | null> {
    return this.shipments.get(awb) ?? null;
  }
}
