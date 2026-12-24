/**
 * Sample data markers (task F4). Every placeholder value in the dummy build
 * starts with "SAMPLE-" (see prisma/seed.ts). The shop strips the prefix for
 * reading and shows a visible Sample tag beside the value instead.
 */
export const SAMPLE_PREFIX = "SAMPLE-";

export function isSampleValue(value: string | null | undefined): boolean {
  return typeof value === "string" && value.trimStart().startsWith(SAMPLE_PREFIX);
}

/** The value without its SAMPLE- prefix, for display next to a Sample tag. */
export function withoutSamplePrefix(value: string): string {
  const trimmed = value.trimStart();
  return trimmed.startsWith(SAMPLE_PREFIX) ? trimmed.slice(SAMPLE_PREFIX.length) : value;
}

/** True when any of the values is a sample, e.g. to tag a price block. */
export function anySample(...values: Array<string | null | undefined>): boolean {
  return values.some(isSampleValue);
}
