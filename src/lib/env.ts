import { z } from "zod";

/**
 * Server-side settings, read from .env (see .env.example).
 * Import `env` instead of reading process.env directly, so a missing or
 * wrong setting fails loudly with a clear message.
 */
const schema = z.object({
  DATABASE_URL: z.url(),

  // Base URL printed into batch QR codes. localhost for now; use the
  // laptop's local network address to scan from a phone on the same Wi-Fi.
  QR_BASE_URL: z.url().default("http://localhost:3000"),

  // Base address of the shop, used for links in emails (e.g. the cart link
  // in the failed-payment reminder) and the mock courier's tracking and
  // label links.
  SITE_URL: z.url().default("http://localhost:3000"),

  // Minutes to wait after a failed payment before sending the one reminder
  // email (task 2.8). 0 sends it straight away. Before it sends, the order
  // is checked again, and no reminder goes out if it has been paid.
  FAILED_PAYMENT_REMINDER_DELAY_MINUTES: z.coerce.number().int().min(0).max(1440).default(0),

  // Mailpit (local mail catcher) from docker compose.
  SMTP_HOST: z.string().default("localhost"),
  SMTP_PORT: z.coerce.number().int().positive().default(1025),
  MAIL_FROM: z.string().default("SAMPLE-Masala Co. <orders@sample.invalid>"),

  // Razorpay: test mode only in this dummy build.
  RAZORPAY_KEY_ID: z
    .string()
    .refine((v) => v === "" || v.startsWith("rzp_test_"), {
      message: "Only Razorpay test keys (rzp_test_...) are allowed in the dummy build",
    })
    .default(""),
  RAZORPAY_KEY_SECRET: z.string().default(""),

  // Which payment gateway checkout uses (task 2.3).
  // "mock": a local stand-in that needs no account or keys (the default).
  // "razorpay": Razorpay test mode, using the test keys above.
  PAYMENT_PROVIDER: z.enum(["mock", "razorpay"]).default("mock"),

  // Courier provider. Only "mock" exists for now.
  COURIER_PROVIDER: z.enum(["mock"]).default("mock"),

  // Mock courier only: minutes between tracking events, so a test parcel
  // goes from booked to delivered in about four steps. 0 jumps straight
  // to the last status.
  MOCK_COURIER_STEP_MINUTES: z.coerce.number().min(0).default(2),

  // Analytics IDs (tasks 10.1, 10.2). Empty in the dummy build, so no event
  // is sent anywhere and events print to the local debug log. Listed here so
  // they are documented with the rest; the browser reads them through
  // src/lib/analytics/config.ts, because Next.js only puts NEXT_PUBLIC_
  // values into the browser bundle when they are read by their literal name.
  NEXT_PUBLIC_META_PIXEL_ID: z.string().trim().default(""),
  NEXT_PUBLIC_GA_MEASUREMENT_ID: z.string().trim().default(""),
})
  .superRefine((env, ctx) => {
    if (env.PAYMENT_PROVIDER === "razorpay" && (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET)) {
      ctx.addIssue({
        code: "custom",
        path: ["PAYMENT_PROVIDER"],
        message:
          'PAYMENT_PROVIDER="razorpay" needs RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET (test keys). Use "mock" to run without keys',
      });
    }
  });

export type Env = z.infer<typeof schema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = schema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment settings (check your .env file):\n${problems}`);
  }
  return result.data;
}

let cached: Env | undefined;

/** Lazily parsed so `next build` does not need a database URL. */
export function getEnv(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}
