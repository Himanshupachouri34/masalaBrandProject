import { connection } from "next/server";
import { batchCodeExists } from "@/lib/batches/admin";
import { normalizeBatchCode } from "@/lib/batches/code";
import { batchQrPng, batchQrSvg } from "@/lib/qr";

// GET /admin/batches/:code/qr?format=svg|png[&download=1]
// The QR file for one batch. It encodes the batch's public address,
// QR_BASE_URL + /batch/<code>, so only QR_BASE_URL changes for production.
export async function GET(request: Request, ctx: RouteContext<"/admin/batches/[code]/qr">) {
  await connection();
  const code = normalizeBatchCode((await ctx.params).code);
  if (!(await batchCodeExists(code))) {
    return new Response("No batch with this code.", { status: 404 });
  }

  const search = new URL(request.url).searchParams;
  const format = search.get("format") === "png" ? "png" : "svg";
  const disposition = search.get("download") === "1" ? "attachment" : "inline";
  const headers = {
    "Content-Type": format === "png" ? "image/png" : "image/svg+xml",
    "Content-Disposition": `${disposition}; filename="${code}-qr.${format}"`,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  };

  const body = format === "png" ? new Blob([new Uint8Array(await batchQrPng(code))]) : await batchQrSvg(code);
  return new Response(body, { headers });
}
