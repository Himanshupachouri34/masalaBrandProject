import { analyticsIds } from "./config";
import { createTracker, createViewDeduper } from "./core";
import { analyticsProviders } from "./providers";
import type { EventName, EventProps } from "./events";

/**
 * Browser side of the event layer (task 10.1). Call track() from a click
 * handler for actions (add to cart, WhatsApp), and use <TrackView> for
 * page views (product, lab report, checkout started).
 */
export const track = createTracker({
  source: "client",
  ids: analyticsIds,
  providers: analyticsProviders,
});

const isRepeatView = createViewDeduper();

/** For page views: the same view within a second is only tracked once. */
export function trackView<N extends EventName>(name: N, props: EventProps<N>) {
  if (isRepeatView(`${name}:${JSON.stringify(props)}`)) return { status: "repeat" as const };
  return track(name, props);
}

export type { EventName, EventProps } from "./events";
