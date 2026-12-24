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

  // Courier provider. Only "mock" exists for now.
  COURIER_PROVIDER: z.enum(["mock"]).default("mock"),

  // Mock courier only: minutes between tracking events, so a test parcel
  // goes from booked to delivered in about four steps. 0 jumps straight
  // to the last status.
  MOCK_COURIER_STEP_MINUTES: z.coerce.number().min(0).default(2),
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
