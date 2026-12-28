"use client";

import { useEffect } from "react";
import { trackView, type EventName, type EventProps } from "@/lib/analytics/client";

type Props = {
  [N in EventName]: { event: N; props: EventProps<N> };
}[EventName];

/**
 * Drop into a page to track one view of it (task 10.1), e.g.
 * <TrackView event="product_viewed" props={{ productSlug: product.slug }} />.
 * Renders nothing. Fires once per page view, also under React's
 * development double render.
 */
export function TrackView({ event, props }: Props) {
  const key = JSON.stringify(props);
  useEffect(() => {
    trackView(event, JSON.parse(key));
  }, [event, key]);
  return null;
}
