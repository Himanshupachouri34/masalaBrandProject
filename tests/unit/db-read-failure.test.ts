import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Every read fails the way it does on a laptop with Postgres stopped.
const findUnique = vi.fn();
const findMany = vi.fn();
vi.mock("@/lib/db/prisma", () => ({
  getPrisma: () => ({ siteSetting: { findUnique, findMany } }),
}));

const {
  MAX_REPORTED,
  classifyDbError,
  dbReadHint,
  reportDbReadFailure,
  reportedDbReadCount,
  resetDbReadReports,
} = await import("@/lib/db/read-failure");
const { getSiteSetting } = await import("@/lib/settings/site-settings");
const { getBusinessDetails } = await import("@/lib/legal/business-details");

function prismaError(code: string, message = "") {
  return Object.assign(new Error(message), { code });
}

const unreachable = prismaError("P1001", "Can't reach database server at 127.0.0.1:5432");

describe("database read failures (issue #39)", () => {
  let warn: ReturnType<typeof vi.spyOn>;
  let error: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    resetDbReadReports();
    warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    error = vi.spyOn(console, "error").mockImplementation(() => {});
    findUnique.mockReset().mockRejectedValue(unreachable);
    findMany.mockReset().mockRejectedValue(unreachable);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("sorts Prisma errors into setup problems", () => {
    expect(classifyDbError(unreachable)).toBe("unreachable");
    expect(classifyDbError(new Error("connect ECONNREFUSED 127.0.0.1:5432"))).toBe("unreachable");
    expect(classifyDbError(prismaError("P1000"))).toBe("login");
    expect(classifyDbError(prismaError("P1003"))).toBe("missing-database");
    expect(classifyDbError(prismaError("P2021"))).toBe("missing-table");
    expect(classifyDbError(new Error("something else"))).toBe("other");
    expect(classifyDbError("not an error")).toBe("other");
  });

  it("names the fix for each setup problem", () => {
    expect(dbReadHint("unreachable")).toContain("npm run services:up");
    expect(dbReadHint("missing-table")).toContain("npx prisma migrate deploy");
    expect(dbReadHint("missing-table")).toContain("npm run db:seed");
  });

  it("getSiteSetting returns null instead of failing the page", async () => {
    await expect(getSiteSetting("whatsappNumber")).resolves.toBeNull();
  });

  it("getBusinessDetails returns every field as not set instead of failing the page", async () => {
    const details = await getBusinessDetails();
    expect(Object.values(details).every((value) => value === null)).toBe(true);
  });

  it("logs one short warning with the fix, however many reads fail", async () => {
    await Promise.all([
      getSiteSetting("whatsappNumber"),
      getSiteSetting("brandName"),
      getBusinessDetails(),
      getSiteSetting("whatsappNumber"),
    ]);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0][0])).toContain("npm run services:up");
    expect(error).not.toHaveBeenCalled();
  });

  it("logs an unknown failure in full, once, because it may be a real bug", () => {
    const bug = new Error("boom");
    reportDbReadFailure("x", bug);
    reportDbReadFailure("y", bug);
    expect(error).toHaveBeenCalledTimes(1);
    expect(error.mock.calls[0][1]).toBe(bug);
  });

  it("logs a second, different unknown failure too", () => {
    reportDbReadFailure("x", new Error("boom"));
    reportDbReadFailure("y", new Error("bang"));
    expect(error).toHaveBeenCalledTimes(2);
  });

  it("never remembers more than the cap, so a long dev session can't grow it forever", () => {
    reportDbReadFailure("x", new Error("error 0"));
    for (let i = 1; i < MAX_REPORTED; i += 1) reportDbReadFailure("x", new Error(`error ${i}`));
    expect(reportedDbReadCount()).toBe(MAX_REPORTED);
    expect(error).toHaveBeenCalledTimes(MAX_REPORTED);

    // One more distinct error clears the set at the cap, so it never grows past it,
    reportDbReadFailure("x", new Error(`error ${MAX_REPORTED}`));
    expect(reportedDbReadCount()).toBe(1);
    // and an error seen before the clear is logged again.
    reportDbReadFailure("x", new Error("error 0"));
    expect(error).toHaveBeenCalledTimes(MAX_REPORTED + 2);
    expect(reportedDbReadCount()).toBe(2);
  });

  it("keeps each remembered message short", () => {
    reportDbReadFailure("x", new Error(`${"a".repeat(500)}1`));
    reportDbReadFailure("x", new Error(`${"a".repeat(500)}2`));
    // Both cut to the same first 200 characters, so the second counts as seen.
    expect(error).toHaveBeenCalledTimes(1);
  });

  it("in production logs every failure in full, with no laptop hint", () => {
    vi.stubEnv("NODE_ENV", "production");
    reportDbReadFailure("x", unreachable);
    reportDbReadFailure("y", unreachable);
    expect(warn).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledTimes(2);
    expect(error.mock.calls[0][1]).toBe(unreachable);
    expect(String(error.mock.calls[0][0])).not.toContain("Docker");
  });
});
