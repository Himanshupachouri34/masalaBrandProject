import { connection } from "next/server";
import { getReportForAdmin } from "@/lib/batches/admin";
import { normalizeBatchCode } from "@/lib/batches/code";
import { pdfResponse } from "@/lib/batches/pdf-response";

// GET /admin/batches/:code/report: the stored report PDF, for checking it
// before the batch goes public. Works for drafts too.
export async function GET(_request: Request, ctx: RouteContext<"/admin/batches/[code]/report">) {
  await connection();
  const { code } = await ctx.params;
  const normalized = normalizeBatchCode(code);
  const batch = await getReportForAdmin(normalized);
  if (!batch?.reportPdf) {
    return new Response("No report stored for this batch.", { status: 404 });
  }
  return pdfResponse(batch.reportPdf, normalized, "inline");
}
