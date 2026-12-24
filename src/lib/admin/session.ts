import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getEnv } from "@/lib/env";
import { createSessionToken, SESSION_TTL_MS, verifySessionToken } from "./token";

const COOKIE_NAME = "masala_admin";

const isSampleValue = (v: string) => v.startsWith("SAMPLE-");

export interface AdminConfig {
  password: string;
  secret: string;
}

/**
 * Admin sign-in is off until both settings are in .env. A production build
 * also refuses the SAMPLE- values from .env.example.
 */
export function getAdminConfig(): AdminConfig | null {
  const { ADMIN_PASSWORD, ADMIN_SESSION_SECRET } = getEnv();
  if (!ADMIN_PASSWORD || !ADMIN_SESSION_SECRET) return null;
  if (process.env.NODE_ENV === "production" && (isSampleValue(ADMIN_PASSWORD) || isSampleValue(ADMIN_SESSION_SECRET))) {
    return null;
  }
  return { password: ADMIN_PASSWORD, secret: ADMIN_SESSION_SECRET };
}

export async function isAdmin(): Promise<boolean> {
  const config = getAdminConfig();
  if (!config) return false;
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  await io(); // the expiry check reads the clock, so it runs per request
  return verifySessionToken(token, config.secret, Date.now());
}

/** Call at the top of every admin page and every admin Server Action. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) {
    redirect("/admin/login");
  }
}

export async function startAdminSession(): Promise<void> {
  const config = getAdminConfig();
  if (!config) throw new Error("Admin sign-in is not configured");
  (await cookies()).set(COOKIE_NAME, createSessionToken(config.secret), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/admin",
    maxAge: SESSION_TTL_MS / 1000,
  });
}

export async function endAdminSession(): Promise<void> {
  (await cookies()).delete({ name: COOKIE_NAME, path: "/admin" });
}
