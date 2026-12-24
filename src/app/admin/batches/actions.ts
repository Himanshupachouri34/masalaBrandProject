"use server";

import { redirect } from "next/navigation";
import {
  batchCodeExists,
  batchHasReport,
  createBatch,
  updateBatch,
  type ReportUpload,
} from "@/lib/batches/admin";
import { looksLikePdf, MAX_REPORT_BYTES } from "@/lib/batches/pdf";
import { statusProblem } from "@/lib/batches/rules";
import { parseBatchCode, parseBatchFields, type FieldErrors } from "@/lib/batches/schema";

/** values: what was typed, so the form keeps it when React resets the form after an error. */
export type BatchFormState = { message?: string; fieldErrors?: FieldErrors; values?: Record<string, string> };

function typedValues(form: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [name, value] of form.entries()) {
    if (typeof value === "string" && !name.startsWith("$")) values[name] = value;
  }
  return values;
}

type ReportResult = { ok: true; report: ReportUpload | null } | { ok: false; error: string };

/** Reads the optional PDF upload. An empty file input means "keep the current report". */
async function readReport(form: FormData): Promise<ReportResult> {
  const file = form.get("reportPdf");
  if (!(file instanceof File) || file.size === 0) return { ok: true, report: null };
  if (file.size > MAX_REPORT_BYTES) return { ok: false, error: "The PDF is larger than 10 MB" };
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!looksLikePdf(bytes)) return { ok: false, error: "That file isn't a PDF" };
  return { ok: true, report: { bytes, fileName: file.name || "lab-report.pdf" } };
}

const FIX_BELOW = "Some fields need fixing. See the notes below.";

export async function createBatchAction(_prev: BatchFormState, form: FormData): Promise<BatchFormState> {
  const code = parseBatchCode(form.get("code"));
  const fields = parseBatchFields(form);
  const report = await readReport(form);

  const fieldErrors: FieldErrors = {
    ...(code.ok ? {} : code.fieldErrors),
    ...(fields.ok ? {} : fields.fieldErrors),
    ...(report.ok ? {} : { reportPdf: report.error }),
  };
  if (code.ok && (await batchCodeExists(code.data))) {
    fieldErrors.code = "A batch with this code already exists";
  }
  if (fields.ok && report.ok) {
    const problem = statusProblem(fields.data.status, report.report !== null);
    if (problem) fieldErrors.status = problem;
  }
  if (!code.ok || !fields.ok || !report.ok || Object.keys(fieldErrors).length > 0) {
    return { message: FIX_BELOW, fieldErrors, values: typedValues(form) };
  }

  await createBatch(code.data, fields.data, report.report);
  redirect(`/admin/batches/${encodeURIComponent(code.data)}?saved=1`);
}

export async function updateBatchAction(
  code: string,
  _prev: BatchFormState,
  form: FormData,
): Promise<BatchFormState> {
  const fields = parseBatchFields(form);
  const report = await readReport(form);

  const fieldErrors: FieldErrors = {
    ...(fields.ok ? {} : fields.fieldErrors),
    ...(report.ok ? {} : { reportPdf: report.error }),
  };
  if (fields.ok && report.ok) {
    const hasReport = report.report !== null || (await batchHasReport(code));
    const problem = statusProblem(fields.data.status, hasReport);
    if (problem) fieldErrors.status = problem;
  }
  if (!fields.ok || !report.ok || Object.keys(fieldErrors).length > 0) {
    return { message: FIX_BELOW, fieldErrors, values: typedValues(form) };
  }

  await updateBatch(code, fields.data, report.report);
  redirect(`/admin/batches/${encodeURIComponent(code)}?saved=1`);
}
