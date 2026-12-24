import type { AnalyticsProvider } from "./core";

/**
 * Outside analytics services. Empty in task 10.1: with no provider, every
 * event goes to the local debug log only. Task 10.2 adds the Meta pixel and
 * Google Analytics here; each runs only when its ID (NEXT_PUBLIC_META_PIXEL_ID,
 * NEXT_PUBLIC_GA_MEASUREMENT_ID) is set.
 */
export const analyticsProviders: readonly AnalyticsProvider[] = [];
