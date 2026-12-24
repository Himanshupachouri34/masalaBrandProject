import { connection } from "next/server";
import { batchCodeFromPath, isValidBatchCode } from "@/lib/batches/code";
import { pdfResponse } from "@/lib/batches/pdf-response";
import { getPublicReport } from "@/lib/batches/public";

// GET /api/batches/:code/report[?download=1]: the lab report PDF of a
// batch that is ready to sell. Opens in the browser, or downloads with
// ?download=1.
export async function GET(request: Request, ctx: RouteContext<"/api/batches/[code]/report">) {
  await connection();
  const code = batchCodeFromPath((await ctx.params).code);
  const pdf = isValidBatchCode(code) ? await getPublicReport(code) : null;
  if (!pdf) {
    return new Response("No lab report for this batch.", { status: 404 });
  }
  const download = new URL(request.url).searchParams.get("download") === "1";
  return pdfResponse(pdf, code, download ? "attachment" : "inline");
}
