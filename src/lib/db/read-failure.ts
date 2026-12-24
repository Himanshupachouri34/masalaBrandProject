/**
 * What went wrong when a shop page couldn't read the database, and the
 * command that fixes it on a developer's laptop (issue #39).
 *
 * Shop pages read site settings on every request (the footer's business
 * details, the WhatsApp button). When Postgres isn't running, or the
 * migrations or sample data aren't loaded, those reads fail. The page still
 * renders with "Not set yet" values. In development this logs ONE short
 * warning per problem instead of the whole Prisma error on every query of
 * every page; in production it logs every failure in full (issue #41).
 */

export type DbReadProblem =
  | "unreachable" // Postgres isn't running, or DATABASE_URL points elsewhere
  | "login" // wrong user or password, often a different Postgres on port 5432
  | "missing-database" // the database in DATABASE_URL doesn't exist yet
  | "missing-table" // migrations haven't been applied
  | "other";

const HINTS: Record<DbReadProblem, string> = {
  unreachable:
    "Can't reach Postgres. Start Docker Desktop, then run `npm run services:up` and `npx prisma migrate deploy`.",
  login:
    "Postgres refused the login in DATABASE_URL. Another Postgres may be using port 5432; stop it, then run `npm run services:up`.",
  "missing-database":
    "The database in DATABASE_URL doesn't exist. Run `npm run services:up`, then `npx prisma migrate deploy` and `npm run db:seed`.",
  "missing-table":
    "The database has no tables yet, or is missing new ones. Run `npx prisma migrate deploy`, then `npm run db:seed`.",
  other: "A database read failed.",
};

/** Sorts a Prisma error by its code (https://www.prisma.io/docs/orm/reference/error-reference). */
export function classifyDbError(error: unknown): DbReadProblem {
  const code = typeof error === "object" && error !== null ? (error as { code?: unknown }).code : undefined;
  switch (code) {
    case "P1001":
    case "P1002":
    case "P1017":
    case "ECONNREFUSED":
      return "unreachable";
    case "P1000":
      return "login";
    case "P1003":
      return "missing-database";
    case "P2021":
    case "P2022":
      return "missing-table";
    default:
      return /can't reach database server|ECONNREFUSED/i.test(String((error as Error)?.message))
        ? "unreachable"
        : "other";
  }
}

export function dbReadHint(problem: DbReadProblem): string {
  return HINTS[problem];
}

/**
 * Problems already logged in development. Bounded, so a long `npm run dev`
 * session whose unknown errors carry ids or values can't grow it forever:
 * at the cap it is cleared, and an old problem may be logged once more.
 */
const reported = new Set<string>();
export const MAX_REPORTED = 100;
const MAX_KEY_LENGTH = 200;

/**
 * Logs a failed read. In development a known setup problem is logged once,
 * as a warning with the fix; anything else is logged in full, once per
 * distinct message, because it may be a real bug. In production every
 * failure is logged in full, every time, so an outage is never hidden.
 */
export function reportDbReadFailure(what: string, error: unknown): void {
  if (process.env.NODE_ENV === "production") {
    console.error(`[database] Could not read ${what}.`, error);
    return;
  }
  const problem = classifyDbError(error);
  const message = String((error as Error)?.message ?? error).slice(0, MAX_KEY_LENGTH);
  const key = problem === "other" ? `other:${message}` : problem;
  if (reported.has(key)) return;
  if (reported.size >= MAX_REPORTED) reported.clear();
  reported.add(key);
  if (problem === "other") {
    console.error(`[database] Could not read ${what}. ${HINTS.other}`, error);
  } else {
    console.warn(`[database] Could not read ${what}; showing the page without it. ${HINTS[problem]}`);
  }
}

/** For tests: forget which problems were already logged. */
/** For tests: how many problems are remembered as already logged. */
export function reportedDbReadCount(): number {
  return reported.size;
}

export function resetDbReadReports(): void {
  reported.clear();
}
