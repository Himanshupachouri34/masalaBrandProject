import { connection } from "next/server";
import { getCourier } from "@/lib/courier";
import { htmlResponse, renderLabelPage } from "@/lib/courier/mock-pages";

// GET /api/mock-courier/label/:awb — printable shipping label, which
// Shipment.labelUrl points to. Staff-facing; goes away with the mock.
// Admin sign-in (F3) should guard this before anything real is stored.
export async function GET(_request: Request, { params }: RouteContext<"/api/mock-courier/label/[awb]">) {
  await connection();
  const { awb } = await params;
  const label = await getCourier().getLabel(awb);
  if (!label) {
    return htmlResponse("<!doctype html><title>Not found</title><p>No shipment with that AWB.</p>", 404);
  }
  return htmlResponse(renderLabelPage(label));
}
