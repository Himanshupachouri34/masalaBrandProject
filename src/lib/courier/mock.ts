import { randomInt } from "node:crypto";
import type { Paise } from "@/lib/money/gst";
import type {
  CourierRate,
  CourierService,
  CreateShipmentInput,
  PincodeCheck,
  RateQuery,
  Shipment,
  ShipmentAddress,
  ShippingLabel,
  TrackingEvent,
  TrackingStatus,
} from "./types";

/**
 * Local stand-in for a courier aggregator (task 5.2). Everything here is
 * sample data and is deleted, with src/app/api/mock-courier, when a real
 * aggregator replaces the mock.
 *
 * Parcels "move" on their own: each status follows the one before after
 * MOCK_COURIER_STEP_MINUTES, so a test order is delivered a few minutes
 * after it is booked. Nothing is stored about events; they are worked out
 * from the booking time, so the mock needs no background job.
 */

export const MOCK_COURIER_NAME = "SAMPLE-Courier";
const SERVICE_NAME = "SAMPLE-Surface";

interface SamplePincode {
  city: string;
  codAvailable: boolean;
  estimatedDays: number;
  /** Parcels to this pincode fail delivery and go back, to test returns. */
  returns?: boolean;
}

const SAMPLE_PINCODES: Record<string, SamplePincode> = {
  "204101": { city: "Hathras", codAvailable: true, estimatedDays: 2 },
  "110001": { city: "New Delhi", codAvailable: true, estimatedDays: 3 },
  "400001": { city: "Mumbai", codAvailable: false, estimatedDays: 5 },
  "560001": { city: "Bengaluru", codAvailable: true, estimatedDays: 5, returns: true },
};

/** Where parcels are picked up. */
export const SAMPLE_PICKUP: ShipmentAddress = {
  name: "SAMPLE-Masala Co. packing unit",
  phone: "SAMPLE-0000000000",
  lines: ["SAMPLE-Address line 1", "Hathras, Uttar Pradesh"],
  pincode: "204101",
};
const PICKUP_CITY = "Hathras";

/** Sample rate card, in paise, GST included. */
const SAMPLE_RATES = {
  /** First 500 g. */
  base: 4000,
  /** Each further 500 g or part of it. */
  perExtraHalfKg: 3000,
  /** Added for each day beyond the fastest zone. */
  perExtraDay: 500,
  /** Cash on delivery fee. */
  codFee: 3000,
} as const;

/** What the mock keeps about a booked shipment. */
export interface MockShipmentRecord {
  awb: string;
  orderNumber: string;
  to: ShipmentAddress;
  weightGrams: number;
  codAmount: Paise;
  createdAt: Date;
}

/** Where the mock keeps its bookings: the database in the app, memory in tests. */
export interface MockShipmentStore {
  save(record: MockShipmentRecord): Promise<void>;
  find(awb: string): Promise<MockShipmentRecord | null>;
}

export class InMemoryShipmentStore implements MockShipmentStore {
  private records = new Map<string, MockShipmentRecord>();

  async save(record: MockShipmentRecord): Promise<void> {
    this.records.set(record.awb, structuredClone(record));
  }

  async find(awb: string): Promise<MockShipmentRecord | null> {
    const record = this.records.get(awb);
    return record ? structuredClone(record) : null;
  }
}

export interface MockCourierOptions {
  store: MockShipmentStore;
  /** Base of the tracking and label links, e.g. http://localhost:3000. */
  siteUrl: string;
  /** Minutes between tracking events. */
  stepMinutes: number;
  /** Injected in tests. */
  now?: () => Date;
}

/** Price of one parcel; exported for tests. */
export function sampleRate(weightGrams: number, estimatedDays: number, cod: boolean): CourierRate {
  if (!Number.isInteger(weightGrams) || weightGrams <= 0) {
    throw new RangeError(`weightGrams must be a positive whole number, got ${weightGrams}`);
  }
  const fastest = Math.min(...Object.values(SAMPLE_PINCODES).map((p) => p.estimatedDays));
  const extraHalfKgs = Math.ceil(weightGrams / 500) - 1;
  return {
    serviceName: SERVICE_NAME,
    price:
      SAMPLE_RATES.base +
      extraHalfKgs * SAMPLE_RATES.perExtraHalfKg +
      (estimatedDays - fastest) * SAMPLE_RATES.perExtraDay,
    codFee: cod ? SAMPLE_RATES.codFee : 0,
    estimatedDays,
  };
}

/**
 * The tracking events a booking has reached by `now`: one status per
 * step after booking. Parcels to a "returns" pincode go back after the
 * out-for-delivery step instead of being delivered.
 */
export function simulateEvents(
  record: Pick<MockShipmentRecord, "orderNumber" | "to" | "createdAt">,
  now: Date,
  stepMinutes: number,
): TrackingEvent[] {
  const pincode = SAMPLE_PINCODES[record.to.pincode];
  const city = pincode?.city ?? record.to.pincode;
  const finalStep: TrackingStatus = pincode?.returns ? "returned" : "delivered";
  const timeline: { status: TrackingStatus; location: string }[] = [
    { status: "created", location: PICKUP_CITY },
    { status: "picked_up", location: PICKUP_CITY },
    { status: "in_transit", location: `${PICKUP_CITY} to ${city}` },
    { status: "out_for_delivery", location: city },
    { status: finalStep, location: finalStep === "returned" ? PICKUP_CITY : city },
  ];
  const stepMs = Math.max(stepMinutes, 0) * 60_000;
  const elapsed = now.getTime() - record.createdAt.getTime();
  const reached = stepMs === 0 ? timeline.length : Math.floor(Math.max(elapsed, 0) / stepMs) + 1;

  return timeline.slice(0, Math.min(reached, timeline.length)).map((step, index) => ({
    ...step,
    at: new Date(record.createdAt.getTime() + index * stepMs),
  }));
}

export class MockCourier implements CourierService {
  private readonly store: MockShipmentStore;
  private readonly siteUrl: string;
  private readonly stepMinutes: number;
  private readonly now: () => Date;

  constructor(options: MockCourierOptions) {
    this.store = options.store;
    this.siteUrl = options.siteUrl.replace(/\/+$/, "");
    this.stepMinutes = options.stepMinutes;
    this.now = options.now ?? (() => new Date());
  }

  async checkPincode(pincode: string): Promise<PincodeCheck> {
    const known = SAMPLE_PINCODES[pincode];
    return known
      ? { pincode, serviceable: true, codAvailable: known.codAvailable, estimatedDays: known.estimatedDays }
      : { pincode, serviceable: false, codAvailable: false, estimatedDays: null };
  }

  async getRates({ pincode, weightGrams, cod }: RateQuery): Promise<CourierRate[]> {
    const known = SAMPLE_PINCODES[pincode];
    if (!known || (cod && !known.codAvailable)) return [];
    return [sampleRate(weightGrams, known.estimatedDays, cod)];
  }

  async createShipment(input: CreateShipmentInput): Promise<Shipment> {
    const known = SAMPLE_PINCODES[input.to.pincode];
    if (!known) {
      throw new Error(`Pincode ${input.to.pincode} is not serviceable`);
    }
    if (input.codAmount > 0 && !known.codAvailable) {
      throw new Error(`Cash on delivery is not available for pincode ${input.to.pincode}`);
    }
    if (!Number.isInteger(input.codAmount) || input.codAmount < 0) {
      throw new RangeError(`codAmount must be a non-negative whole number of paise, got ${input.codAmount}`);
    }
    sampleRate(input.weightGrams, known.estimatedDays, false); // validates the weight

    const record: MockShipmentRecord = {
      awb: `SAMPLE-AWB-${String(randomInt(0, 10_000_000_000)).padStart(10, "0")}`,
      orderNumber: input.orderNumber,
      to: input.to,
      weightGrams: input.weightGrams,
      codAmount: input.codAmount,
      createdAt: this.now(),
    };
    await this.store.save(record);
    return this.toShipment(record);
  }

  async getLabel(awb: string): Promise<ShippingLabel | null> {
    const record = await this.store.find(awb);
    if (!record) return null;
    return {
      awb: record.awb,
      orderNumber: record.orderNumber,
      courierName: MOCK_COURIER_NAME,
      serviceName: SERVICE_NAME,
      from: SAMPLE_PICKUP,
      to: record.to,
      weightGrams: record.weightGrams,
      codAmount: record.codAmount,
      createdAt: record.createdAt,
    };
  }

  async track(awb: string): Promise<Shipment | null> {
    const record = await this.store.find(awb);
    return record ? this.toShipment(record) : null;
  }

  private toShipment(record: MockShipmentRecord): Shipment {
    const path = encodeURIComponent(record.awb);
    return {
      awb: record.awb,
      orderNumber: record.orderNumber,
      courierName: MOCK_COURIER_NAME,
      trackingUrl: `${this.siteUrl}/api/mock-courier/track/${path}`,
      labelUrl: `${this.siteUrl}/api/mock-courier/label/${path}`,
      events: simulateEvents(record, this.now(), this.stepMinutes),
    };
  }
}
