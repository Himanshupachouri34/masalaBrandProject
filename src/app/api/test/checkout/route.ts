import { ZodError } from "zod";
import { getEnv, testHooksEnabled } from "@/lib/env";

/**
 * POST /api/test/checkout: a QA test hook (qa-2's automated tests).
 *
 * Runs the same server-side checkout the Pay button runs
 * (startCheckoutAction), with whatever the test sends, so a test can try a
 * pincode or a COD choice the page itself would never have allowed and see
 * the server refuse it. Nothing here skips a check.
 *
 * Off unless E2E_TEST_HOOKS="1", and always off in a production build: then
 * it answers 404, as if it didn't exist.
 *
 * Body: the same object the checkout page sends, e.g.
 *   { lines: [{ skuId, quantity }], method: "online" | "cod",
 *     details: { pincode, name, phone, email, addressLine1, city, state },
 *     shownTotalPaise, locale: "en" | "hi", marketingOptIn }
 * Answer: 200 with startCheckoutAction's result, or 400 for a malformed body.
 */
export async function POST(request: Request): Promise<Response> {
  if (!testHooksEnabled(getEnv())) {
    return new Response("Not found", { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "body_not_json" }, { status: 400 });
  }

  // Loaded only when the hook is on.
  const { startCheckoutAction } = await import("@/app/[locale]/checkout/actions");
  try {
    return Response.json(await startCheckoutAction(body));
  } catch (error) {
    if (error instanceof ZodError) {
      return Response.json({ error: "bad_request", issues: error.issues }, { status: 400 });
    }
    throw error;
  }
}
