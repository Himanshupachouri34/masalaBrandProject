import { getEnv } from "@/lib/env";
import { MockCourier } from "./mock";
import { PrismaShipmentStore } from "./prisma-store";
import type { CourierService } from "./types";

export type * from "./types";
export { currentStatus } from "./types";

let instance: CourierService | undefined;

/**
 * Returns the courier chosen by COURIER_PROVIDER (only "mock" for now).
 * To add a real aggregator: implement CourierService in this folder and
 * add a case here. Nothing outside src/lib/courier changes.
 */
export function getCourier(): CourierService {
  if (!instance) {
    const env = getEnv();
    switch (env.COURIER_PROVIDER) {
      case "mock":
        instance = new MockCourier({
          store: new PrismaShipmentStore(),
          siteUrl: env.SITE_URL,
          stepMinutes: env.MOCK_COURIER_STEP_MINUTES,
        });
        break;
    }
  }
  return instance;
}
