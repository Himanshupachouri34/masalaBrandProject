"use server";

import { headers } from "next/headers";
import { getTrackDeps, trackOrder, type TrackResult } from "@/lib/tracking";

export type TrackFormState = { result: TrackResult | null; orderNumber: string };

/** Who is asking, for slowing down repeated wrong guesses. */
async function visitorKey(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || h.get("x-real-ip") || "local";
}

export async function lookUpOrder(_previous: TrackFormState, form: FormData): Promise<TrackFormState> {
  const orderNumber = String(form.get("orderNumber") ?? "");
  const phone = String(form.get("phone") ?? "");
  const result = await trackOrder({ orderNumber, phone, visitor: await visitorKey() }, getTrackDeps());
  // The phone is never sent back to the page.
  return { result, orderNumber };
}
