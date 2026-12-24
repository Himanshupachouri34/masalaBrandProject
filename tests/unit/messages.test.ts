import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import hi from "../../messages/hi.json";

function keys(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k));
}

describe("cart and checkout text", () => {
  it.each(["Cart", "Checkout"] as const)("%s has the same keys in English and Hindi", (section) => {
    expect(keys(hi[section]).sort()).toEqual(keys(en[section]).sort());
  });
});
