/**
 * Batch codes are printed on the pack and in its QR code, and customers type
 * them into the lab-report box, so they are kept URL-safe and forgiving:
 * letters, digits and single hyphens, compared in upper case.
 *
 * The plan leaves the real code format open; this is the dummy default.
 */
const BATCH_CODE_PATTERN = /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/;
export const BATCH_CODE_MIN_LENGTH = 3;
export const BATCH_CODE_MAX_LENGTH = 40;

/** Trims, upper-cases and turns spaces into hyphens: " sample b001 " -> "SAMPLE-B001". */
export function normalizeBatchCode(input: string): string {
  return input.trim().toUpperCase().replace(/\s+/g, "-");
}

export function isValidBatchCode(code: string): boolean {
  return (
    code.length >= BATCH_CODE_MIN_LENGTH &&
    code.length <= BATCH_CODE_MAX_LENGTH &&
    BATCH_CODE_PATTERN.test(code)
  );
}
