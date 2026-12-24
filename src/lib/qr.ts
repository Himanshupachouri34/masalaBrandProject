import { getEnv } from "@/lib/env";

/**
 * Link printed into a pack's QR code, pointing at the public batch page.
 * The base comes from QR_BASE_URL so it can move from localhost to the
 * live domain without code changes.
 */
export function batchUrl(batchCode: string, baseUrl: string = getEnv().QR_BASE_URL): string {
  const base = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return new URL(`batch/${encodeURIComponent(batchCode)}`, base).toString();
}
