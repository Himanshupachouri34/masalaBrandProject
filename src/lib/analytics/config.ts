/**
 * Analytics IDs (task 10.1). Both are empty in the dummy build, so no event
 * leaves the laptop; events go to the local debug log instead.
 *
 * Read with literal process.env names (not getEnv()) so Next.js can put
 * them into the browser bundle; src/lib/env.ts lists them with the other
 * settings. The providers that use them (Meta pixel, Google
 * Analytics) are task 10.2.
 */
export interface AnalyticsIds {
  metaPixelId: string;
  gaMeasurementId: string;
}

export function analyticsIds(): AnalyticsIds {
  return {
    metaPixelId: (process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "").trim(),
    gaMeasurementId: (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? "").trim(),
  };
}
