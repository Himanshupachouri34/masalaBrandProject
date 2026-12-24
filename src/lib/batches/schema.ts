import { z } from "zod";
import { BATCH_CODE_MAX_LENGTH, BATCH_CODE_MIN_LENGTH, isValidBatchCode, normalizeBatchCode } from "./code";
import { BATCH_STATUSES, ETHYLENE_OXIDE_RESULTS, PESTICIDE_RESULTS } from "./types";

/** A YYYY-MM-DD value from <input type="date">, stored as midnight UTC. */
const dateField = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date")
  .transform((value) => new Date(`${value}T00:00:00.000Z`))
  .refine((date) => !Number.isNaN(date.getTime()), "Not a real date");

const text = (max: number) => z.string().trim().min(1, "Required").max(max, `At most ${max} characters`);

export const batchCodeField = z
  .string()
  .transform(normalizeBatchCode)
  .refine(isValidBatchCode, {
    message: `Use ${BATCH_CODE_MIN_LENGTH} to ${BATCH_CODE_MAX_LENGTH} letters, digits and single hyphens (no spaces), such as SAMPLE-HALDI-2612-01`,
  });

/** Every editable batch field except the code (fixed once created) and the PDF. */
export const batchFieldsSchema = z
  .object({
    productSlug: z
      .string()
      .trim()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lower-case letters, digits and hyphens, such as sample-haldi"),
    productNameEn: text(120),
    productNameHi: text(120),
    rawLot: text(80),
    supplier: text(120),
    originEn: text(160),
    originHi: text(160),
    grindDate: dateField,
    packDate: dateField,
    bestBefore: dateField,
    pesticideResult: z.enum(PESTICIDE_RESULTS),
    ethyleneOxideResult: z.enum(ETHYLENE_OXIDE_RESULTS),
    status: z.enum(BATCH_STATUSES),
    failureReason: z.string().trim().max(300, "At most 300 characters"),
  })
  .superRefine((batch, ctx) => {
    if (batch.packDate < batch.grindDate) {
      ctx.addIssue({ code: "custom", path: ["packDate"], message: "Pack date can't be before the grind date" });
    }
    if (batch.bestBefore <= batch.packDate) {
      ctx.addIssue({ code: "custom", path: ["bestBefore"], message: "Best-before must be after the pack date" });
    }
  });

export type BatchFields = z.output<typeof batchFieldsSchema>;

export const BATCH_FIELD_NAMES = [
  "productSlug",
  "productNameEn",
  "productNameHi",
  "rawLot",
  "supplier",
  "originEn",
  "originHi",
  "grindDate",
  "packDate",
  "bestBefore",
  "pesticideResult",
  "ethyleneOxideResult",
  "status",
  "failureReason",
] as const;

export type FieldErrors = Partial<Record<string, string>>;

export type ParseResult<T> = { ok: true; data: T } | { ok: false; fieldErrors: FieldErrors };

function firstErrors(error: z.ZodError): FieldErrors {
  const flat = z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
  return Object.fromEntries(
    Object.entries(flat)
      .filter(([, messages]) => messages && messages.length > 0)
      .map(([field, messages]) => [field, messages![0]]),
  );
}

/** Reads the batch fields out of a submitted admin form. */
export function parseBatchFields(form: FormData): ParseResult<BatchFields> {
  const raw = Object.fromEntries(BATCH_FIELD_NAMES.map((name) => [name, String(form.get(name) ?? "")]));
  const result = batchFieldsSchema.safeParse(raw);
  return result.success ? { ok: true, data: result.data } : { ok: false, fieldErrors: firstErrors(result.error) };
}

/** Reads and checks the batch code typed when a batch is created. */
export function parseBatchCode(value: FormDataEntryValue | null): ParseResult<string> {
  const result = batchCodeField.safeParse(String(value ?? ""));
  return result.success
    ? { ok: true, data: result.data }
    : { ok: false, fieldErrors: { code: result.error.issues[0]?.message ?? "Invalid code" } };
}
