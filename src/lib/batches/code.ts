/**
 * Batch codes are printed on the pack and in its QR code, and customers type
 * them into the lab-report box. Format (Tech Lead, 2026-12-24): letters,
 * digits and single hyphens, such as SAMPLE-HALDI-2612-01, at most 40
 * characters, stored and matched in upper case with outer spaces trimmed.
 * Anything else is rejected on save and on lookup.
 */
const BATCH_CODE_PATTERN = /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/;
export const BATCH_CODE_MIN_LENGTH = 3;
export const BATCH_CODE_MAX_LENGTH = 40;

/** Trims and upper-cases: " sample-b001 " -> "SAMPLE-B001". Check the result with isValidBatchCode. */
export function normalizeBatchCode(input: string): string {
  return input.trim().toUpperCase();
}

export function isValidBatchCode(code: string): boolean {
  return (
    code.length >= BATCH_CODE_MIN_LENGTH &&
    code.length <= BATCH_CODE_MAX_LENGTH &&
    BATCH_CODE_PATTERN.test(code)
  );
}
