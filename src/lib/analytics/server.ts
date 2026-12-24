import { analyticsIds } from "./config";
import { createTracker } from "./core";
import { analyticsProviders } from "./providers";

/**
 * Server side of the event layer (task 10.1). Used for purchase, which is
 * only certain once the server has checked the payment with the gateway.
 */
export const trackServer = createTracker({
  source: "server",
  ids: analyticsIds,
  providers: analyticsProviders,
});
