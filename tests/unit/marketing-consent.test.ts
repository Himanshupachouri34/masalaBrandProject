import { describe, expect, it } from "vitest";
import {
  MARKETING_OPT_IN_FIELD,
  MARKETING_OPT_IN_VALUE,
  readMarketingOptIn,
} from "@/lib/consent/marketing";

function form(entries: [string, string][]) {
  const data = new FormData();
  for (const [key, value] of entries) data.append(key, value);
  return data;
}

describe("readMarketingOptIn", () => {
  it("is false when the box was left unticked (the field is not sent)", () => {
    expect(readMarketingOptIn(form([["name", "SAMPLE-Customer"]]))).toBe(false);
  });

  it("is true only when the customer ticked the box", () => {
    expect(readMarketingOptIn(form([[MARKETING_OPT_IN_FIELD, MARKETING_OPT_IN_VALUE]]))).toBe(
      true,
    );
  });

  it.each(["", "on", "true", "YES", "no"])("treats %j as no consent", (value) => {
    expect(readMarketingOptIn(form([[MARKETING_OPT_IN_FIELD, value]]))).toBe(false);
  });

  it("treats a repeated field as no consent", () => {
    const data = form([
      [MARKETING_OPT_IN_FIELD, MARKETING_OPT_IN_VALUE],
      [MARKETING_OPT_IN_FIELD, MARKETING_OPT_IN_VALUE],
    ]);
    expect(readMarketingOptIn(data)).toBe(false);
  });

  it("works with URL-encoded form bodies too", () => {
    expect(readMarketingOptIn(new URLSearchParams("marketingOptIn=yes"))).toBe(true);
    expect(readMarketingOptIn(new URLSearchParams(""))).toBe(false);
  });
});
