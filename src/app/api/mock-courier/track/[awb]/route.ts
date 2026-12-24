import { connection } from "next/server";
import { getCourier } from "@/lib/courier";
import { htmlResponse, renderTrackingPage } from "@/lib/courier/mock-pages";

// GET /api/mock-courier/track/:awb — the mock courier's public tracking
// page, which Shipment.trackingUrl points to. Goes away with the mock.
export async function GET(_request: Request, { params }: RouteContext<"/api/mock-courier/track/[awb]">) {
  await connection();
  const { awb } = await params;
  const shipment = await getCourier().track(awb);
  if (!shipment) {
    return htmlResponse("<!doctype html><title>Not found</title><p>No shipment with that AWB.</p>", 404);
  }
  return htmlResponse(renderTrackingPage(shipment));
}
