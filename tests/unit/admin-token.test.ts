import { describe, expect, it } from "vitest";
import {
  createSessionToken,
  passwordMatches,
  SESSION_TTL_MS,
  verifySessionToken,
} from "@/lib/admin/token";

const secret = "a".repeat(32);

describe("admin session tokens", () => {
  it("accepts a fresh token", () => {
    const now = 1_000_000;
    expect(verifySessionToken(createSessionToken(secret, now), secret, now + 1000)).toBe(true);
  });

  it("refuses an expired token", () => {
    const now = 1_000_000;
    const token = createSessionToken(secret, now);
    expect(verifySessionToken(token, secret, now + SESSION_TTL_MS + 1)).toBe(false);
  });

  it("refuses a token signed with another secret", () => {
    expect(verifySessionToken(createSessionToken("b".repeat(32)), secret)).toBe(false);
  });

  it("refuses a token whose expiry was changed", () => {
    const [, sig] = createSessionToken(secret, 0).split(".");
    expect(verifySessionToken(`99999999999999.${sig}`, secret, 1)).toBe(false);
  });

  it("refuses empty and malformed tokens", () => {
    for (const bad of [undefined, "", "abc", "1.2.3", ".sig", "123."]) {
      expect(verifySessionToken(bad, secret)).toBe(false);
    }
  });
});

describe("passwordMatches", () => {
  it("matches only the exact password", () => {
    expect(passwordMatches("SAMPLE-admin-password", "SAMPLE-admin-password")).toBe(true);
    expect(passwordMatches("sample-admin-password", "SAMPLE-admin-password")).toBe(false);
    expect(passwordMatches("", "SAMPLE-admin-password")).toBe(false);
  });
});
