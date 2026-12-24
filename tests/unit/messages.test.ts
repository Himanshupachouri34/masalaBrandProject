import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import hi from "../../messages/hi.json";

function keys(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) => keys(child, prefix ? `${prefix}.${key}` : key));
}

describe("messages", () => {
  it("English and Hindi have the same keys, so no page shows a missing-text key", () => {
    expect(keys(hi).sort()).toEqual(keys(en).sort());
  });
});

describe("cart and checkout text", () => {
  it.each(["Cart", "Checkout"] as const)("%s has the same keys in English and Hindi", (section) => {
    expect(keys(hi[section]).sort()).toEqual(keys(en[section]).sort());
  });
});
