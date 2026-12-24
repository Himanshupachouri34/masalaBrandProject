import { getEnv } from "@/lib/env";
import { MockCourier } from "./mock";
import type { CourierService } from "./types";

export type * from "./types";

let instance: CourierService | undefined;

/** Returns the courier chosen by COURIER_PROVIDER (only "mock" for now). */
export function getCourier(): CourierService {
  if (!instance) {
    switch (getEnv().COURIER_PROVIDER) {
      case "mock":
        instance = new MockCourier();
        break;
    }
  }
  return instance;
}
