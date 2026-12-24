import { describe, expect, it } from "vitest";
import { pageNameFromTitle, whatsappDigits, whatsappUrl } from "@/lib/whatsapp";

describe("whatsappDigits", () => {
  it("keeps only the digits of the stored number", () => {
    expect(whatsappDigits("SAMPLE-919000000000")).toBe("919000000000");
    expect(whatsappDigits("+91 90000 00000")).toBe("919000000000");
  });

  it("rejects values that can't be a phone number", () => {
    expect(whatsappDigits("")).toBeNull();
    expect(whatsappDigits("SAMPLE-123")).toBeNull();
    expect(whatsappDigits("1234567890123456")).toBeNull();
  });
});

describe("whatsappUrl", () => {
  it("builds a wa.me link with the message typed in", () => {
    expect(whatsappUrl("SAMPLE-919000000000", "Hello! Haldi & more?")).toBe(
      "https://wa.me/919000000000?text=Hello!%20Haldi%20%26%20more%3F",
    );
  });

  it("encodes Hindi text", () => {
    const url = whatsappUrl("919000000000", "नमस्ते");
    expect(url).toBe(`https://wa.me/919000000000?text=${encodeURIComponent("नमस्ते")}`);
    expect(decodeURIComponent(new URL(url!).searchParams.get("text")!)).toBe("नमस्ते");
  });

  it("leaves out an empty message", () => {
    expect(whatsappUrl("919000000000", "  ")).toBe("https://wa.me/919000000000");
  });

  it("returns null for a bad number", () => {
    expect(whatsappUrl("SAMPLE-", "Hello")).toBeNull();
  });
});

describe("pageNameFromTitle", () => {
  const brand = "SAMPLE-Masala Co.";

  it("takes the page name before the brand", () => {
    expect(pageNameFromTitle("Haldi (Turmeric) | SAMPLE-Masala Co.", brand)).toBe("Haldi (Turmeric)");
    expect(pageNameFromTitle("Cart | Checkout | SAMPLE-Masala Co.", brand)).toBe("Cart | Checkout");
  });

  it("uses a title with no brand as is", () => {
    expect(pageNameFromTitle("Lab reports", brand)).toBe("Lab reports");
  });

  it("gives null for the brand alone or an empty title", () => {
    expect(pageNameFromTitle("SAMPLE-Masala Co.", brand)).toBeNull();
    expect(pageNameFromTitle("   ", brand)).toBeNull();
  });
});
