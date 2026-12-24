import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { listBatchesForAdmin } from "@/lib/batches/admin";

export default function AdminBatchesPage() {
  return (
    <main className="mx-auto w-full max-w-screen-md px-4 py-8">
      <p>
        <Link className="underline" href="/admin">
          Admin
        </Link>
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Batches</h1>
        <Link className="min-h-12 rounded-md bg-accent px-4 py-3 font-semibold text-white" href="/admin/batches/new">
          Add a batch
        </Link>
      </div>
      <Suspense fallback={<p className="mt-4">Loading batches…</p>}>
        <BatchList />
      </Suspense>
    </main>
  );
}

const STATUS_LABELS = { DRAFT: "Draft", READY_TO_SELL: "Ready to sell", FAILED: "Failed, not on sale" } as const;

const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "UTC" });

async function BatchList() {
  // Read the batches at request time, never at build time: the list must be
  // current, and `next build` must not need a database (DATABASE_URL unset).
  await connection();
  const batches = await listBatchesForAdmin();
  if (batches.length === 0) {
    return <p className="mt-4">No batches yet.</p>;
  }
  return (
    <ul className="mt-4 divide-y divide-foreground/15 border-y border-foreground/15">
      {batches.map((batch) => (
        <li key={batch.code}>
          <Link className="block py-3" href={`/admin/batches/${encodeURIComponent(batch.code)}`}>
            <span className="block font-semibold">{batch.code}</span>
            <span className="block text-sm">
              {batch.productNameEn} · packed {dateFormat.format(batch.packDate)}
            </span>
            <span className="block text-sm">
              {STATUS_LABELS[batch.status]}
              {batch.status === "FAILED" && batch.failureReason ? `: ${batch.failureReason}` : ""} ·{" "}
              {batch.reportFileName ? "report stored" : "no report yet"}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
