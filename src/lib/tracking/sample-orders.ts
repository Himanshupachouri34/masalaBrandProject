/**
 * SAMPLE orders for the tracking page (task 5.3), one for each stage a
 * customer can see. A stopgap until the Order model from F3 holds real
 * orders with their courier AWB: then OrderLookup reads that model and
 * this file goes away.
 *
 * prisma/seed.ts books the shipped ones with the mock courier, so their
 * tracking moves on from the time you seed (npm run db:seed starts them
 * again). Phones are placeholders: type the 10 digits, e.g. 0000000003.
 *
 * Plain data only, no imports: prisma/seed.ts imports this file.
 */
export interface SampleTrackingOrder {
  orderNumber: string;
  phone: string;
  placedMinutesAgo: number;
  /** Packed but not handed to the courier yet. */
  packed: boolean;
  /** Set when the parcel is booked with the courier. */
  shipment?: {
    awb: string;
    pincode: string;
    /** How long before seeding the courier booking was made. */
    bookedMinutesAgo: number;
  };
}

export const SAMPLE_TRACKING_ORDERS: SampleTrackingOrder[] = [
  { orderNumber: "SAMPLE-ORD-1001", phone: "SAMPLE-0000000001", placedMinutesAgo: 30, packed: false },
  { orderNumber: "SAMPLE-ORD-1002", phone: "SAMPLE-0000000002", placedMinutesAgo: 120, packed: true },
  {
    orderNumber: "SAMPLE-ORD-1003",
    phone: "SAMPLE-0000000003",
    placedMinutesAgo: 1440,
    packed: true,
    shipment: { awb: "SAMPLE-AWB-0000001003", pincode: "110001", bookedMinutesAgo: 3 },
  },
  {
    orderNumber: "SAMPLE-ORD-1004",
    phone: "SAMPLE-0000000004",
    placedMinutesAgo: 2880,
    packed: true,
    shipment: { awb: "SAMPLE-AWB-0000001004", pincode: "400001", bookedMinutesAgo: 7 },
  },
  {
    orderNumber: "SAMPLE-ORD-1005",
    phone: "SAMPLE-0000000005",
    placedMinutesAgo: 4320,
    packed: true,
    shipment: { awb: "SAMPLE-AWB-0000001005", pincode: "204101", bookedMinutesAgo: 600 },
  },
  {
    orderNumber: "SAMPLE-ORD-1006",
    phone: "SAMPLE-0000000006",
    placedMinutesAgo: 4320,
    packed: true,
    shipment: { awb: "SAMPLE-AWB-0000001006", pincode: "560001", bookedMinutesAgo: 600 },
  },
];
