import { isSampleValue, withoutSamplePrefix } from "@/lib/sample";
import { SampleTag } from "./SampleTag";

/**
 * Shows a text value. A sample value (starts with SAMPLE-) is shown without
 * the prefix and with a Sample tag after it, so it can't be mistaken for real.
 */
export function SampleText({ value }: { value: string }) {
  if (!isSampleValue(value)) return <>{value}</>;
  return (
    <>
      {withoutSamplePrefix(value)} <SampleTag className="align-middle" />
    </>
  );
}
