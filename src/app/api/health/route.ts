import { connection } from "next/server";
import { getPrisma } from "@/lib/db/prisma";

// GET /api/health: reports whether the app can reach the database.
export async function GET() {
  await connection(); // always run at request time, never prerendered
  try {
    await getPrisma().$queryRaw`SELECT 1`;
    return Response.json({ status: "ok", database: "up" });
  } catch {
    return Response.json({ status: "error", database: "down" }, { status: 503 });
  }
}
