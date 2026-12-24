import { connection } from "next/server";
import { normalizeBatchCode } from "@/lib/batches/code";
import { pdfResponse } from "@/lib/batches/pdf-response";
import { getPublicReport } from "@/lib/batches/public";

// GET /api/batches/:code/report[?download=1]: the lab report PDF of a
// batch that is ready to sell. Opens in the browser, or downloads with
// ?download=1.
export async function GET(request: Request, ctx: RouteContext<"/api/batches/[code]/report">) {
  await connection();
  const code = normalizeBatchCode((await ctx.params).code);
  const pdf = await getPublicReport(code);
  if (!pdf) {
    return new Response("No lab report for this batch.", { status: 404 });
  }
  const download = new URL(request.url).searchParams.get("download") === "1";
  return pdfResponse(pdf, code, download ? "attachment" : "inline");
}
