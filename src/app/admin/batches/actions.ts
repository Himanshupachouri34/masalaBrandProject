"use server";

import { redirect } from "next/navigation";
import {
  batchCodeExists,
  batchHasReport,
  createBatch,
  updateBatch,
  type BatchSave,
  type ReportUpload,
} from "@/lib/batches/admin";
import { looksLikePdf, MAX_REPORT_BYTES } from "@/lib/batches/pdf";
import { decideStatus } from "@/lib/batches/rules";
import { type BatchFields, parseBatchCode, parseBatchFields, type FieldErrors } from "@/lib/batches/schema";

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

type Checked = { ok: true; save: BatchSave; autoFailed: boolean } | { ok: false; fieldErrors: FieldErrors };

/** Applies the status rules (src/lib/batches/rules.ts) to valid fields. */
function checkStatus(fields: BatchFields, hasReportPdf: boolean): Checked {
  const decision = decideStatus({ ...fields, hasReportPdf });
  if (!decision.ok) return { ok: false, fieldErrors: { [decision.field]: decision.message } };
  return {
    ok: true,
    save: { ...fields, status: decision.status, failureReason: decision.failureReason },
    autoFailed: decision.autoFailed,
  };
}

function savedUrl(code: string, autoFailed: boolean) {
  return `/admin/batches/${encodeURIComponent(code)}?saved=${autoFailed ? "failed" : "1"}`;
}

export async function createBatchAction(_prev: BatchFormState, form: FormData): Promise<BatchFormState> {
  const code = parseBatchCode(form.get("code"));
  const fields = parseBatchFields(form);
  const report = await readReport(form);

  let fieldErrors: FieldErrors = {
    ...(code.ok ? {} : code.fieldErrors),
    ...(fields.ok ? {} : fields.fieldErrors),
    ...(report.ok ? {} : { reportPdf: report.error }),
  };
  if (code.ok && (await batchCodeExists(code.data))) {
    fieldErrors.code = "A batch with this code already exists";
  }
  const checked = fields.ok && report.ok ? checkStatus(fields.data, report.report !== null) : null;
  if (checked && !checked.ok) fieldErrors = { ...fieldErrors, ...checked.fieldErrors };

  if (!code.ok || !report.ok || !checked?.ok || Object.keys(fieldErrors).length > 0) {
    return { message: FIX_BELOW, fieldErrors, values: typedValues(form) };
  }

  await createBatch(code.data, checked.save, report.report);
  redirect(savedUrl(code.data, checked.autoFailed));
}

export async function updateBatchAction(
  code: string,
  _prev: BatchFormState,
  form: FormData,
): Promise<BatchFormState> {
  const fields = parseBatchFields(form);
  const report = await readReport(form);

  let fieldErrors: FieldErrors = {
    ...(fields.ok ? {} : fields.fieldErrors),
    ...(report.ok ? {} : { reportPdf: report.error }),
  };
  const checked =
    fields.ok && report.ok
      ? checkStatus(fields.data, report.report !== null || (await batchHasReport(code)))
      : null;
  if (checked && !checked.ok) fieldErrors = { ...fieldErrors, ...checked.fieldErrors };

  if (!report.ok || !checked?.ok || Object.keys(fieldErrors).length > 0) {
    return { message: FIX_BELOW, fieldErrors, values: typedValues(form) };
  }

  await updateBatch(code, checked.save, report.report);
  redirect(savedUrl(code, checked.autoFailed));
}
