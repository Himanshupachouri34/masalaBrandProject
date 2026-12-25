import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import proxy from "@/proxy";

const run = (path: string, headers: Record<string, string> = {}) =>
  proxy(new NextRequest(new URL(path, "http://localhost:3000"), { headers }));

describe("proxy: malformed escapes get a 404, not a 500", () => {
  it("rewrites a bad shop path to the 404 page in its language, with status 404", async () => {
    for (const [path, locale] of [
      ["/en/batch/%E0%A4%A", "en"],
      ["/hi/batch/%E0%A4%A", "hi"],
      ["/batch/%E0%A4%A", "en"],
    ] as const) {
      const response = await run(path);
      expect(response.status, path).toBe(404);
      expect(response.headers.get("x-middleware-rewrite"), path).toBe(
        `http://localhost:3000/${locale}/_not-found`,
      );
    }
  });

  it("answers a bad admin or API path with a plain 404", async () => {
    for (const path of ["/admin/batches/%E0%A4%A", "/api/batches/%E0%A4%A/report"]) {
      const response = await run(path);
      expect(response.status, path).toBe(404);
      expect(response.headers.get("x-middleware-rewrite"), path).toBeNull();
    }
  });

  it("lets valid admin and API paths through untouched", async () => {
    for (const path of ["/admin/batches", "/admin/batches/SAMPLE-HALDI-2612-01", "/api/health"]) {
      const response = await run(path);
      expect(response.status, path).toBe(200);
      expect(response.headers.get("x-middleware-next"), path).toBe("1");
    }
  });

  it("still sends shop visitors to a language", async () => {
    const response = await run("/batch/SAMPLE-HALDI-2612-01", { "accept-language": "en" });
    expect([307, 308]).toContain(response.status);
    expect(response.headers.get("location")).toBe("http://localhost:3000/en/batch/SAMPLE-HALDI-2612-01");
  });
});
