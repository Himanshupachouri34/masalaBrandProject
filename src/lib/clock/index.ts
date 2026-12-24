import { getEnv } from "@/lib/env";

/**
 * The app's clock. Every date check and invoice number goes through now(),
 * so browser tests can set the time (for example, to check that invoice
 * numbers restart on 1 April).
 *
 * Normally now() is the real time. Only when E2E_TEST_HOOKS="1" and
 * NODE_ENV isn't "production" does it return APP_NOW instead (if set).
 */

export interface TestHookSettings {
  E2E_TEST_HOOKS: string;
  APP_NOW: string;
  NODE_ENV: string;
}

/** True only when the test hooks are switched on and this isn't production. */
export function testHooksEnabled(env: Pick<TestHookSettings, "E2E_TEST_HOOKS" | "NODE_ENV">): boolean {
  return env.E2E_TEST_HOOKS === "1" && env.NODE_ENV !== "production";
}

/** The time `env` says it is: APP_NOW under test hooks, else the real clock. */
export function nowFrom(env: TestHookSettings, realNow: () => Date = () => new Date()): Date {
  if (testHooksEnabled(env) && env.APP_NOW) {
    const fixed = new Date(env.APP_NOW);
    if (Number.isNaN(fixed.getTime())) {
      throw new Error(`APP_NOW is not a valid date: ${env.APP_NOW}`);
    }
    return fixed;
  }
  return realNow();
}

/** The current time, as the app should see it. Use this instead of new Date(). */
export function now(): Date {
  return nowFrom(getEnv());
}
