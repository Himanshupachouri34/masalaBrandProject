import { describe, expect, it } from "vitest";
import { detectImageType, isMediaName } from "@/lib/media/storage";

describe("detectImageType", () => {
  it("knows JPEG, PNG and WebP by their first bytes", () => {
    expect(detectImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("jpg");
    expect(detectImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d]))).toBe("png");
    const webp = new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ");
    expect(detectImageType(webp)).toBe("webp");
  });

  it("refuses anything else, whatever its name", () => {
    expect(detectImageType(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(detectImageType(new Uint8Array([]))).toBeNull();
  });
});

describe("isMediaName", () => {
  it("only allows our random file names", () => {
    expect(isMediaName(`${"a".repeat(32)}.png`)).toBe(true);
    expect(isMediaName("../.env")).toBe(false);
    expect(isMediaName(`${"a".repeat(32)}.svg`)).toBe(false);
    expect(isMediaName(`${"A".repeat(32)}.png`)).toBe(false);
  });
});
