import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getBatchForAdmin } from "@/lib/batches/admin";
import { normalizeBatchCode } from "@/lib/batches/code";
import { updateBatchAction } from "../actions";
import { BatchForm } from "../BatchForm";
import { BatchQr } from "../BatchQr";

export default function EditBatchPage(props: PageProps<"/admin/batches/[code]">) {
  return (
    <main className="mx-auto w-full max-w-screen-md px-4 py-8">
      <p>
        <Link className="underline" href="/admin/batches">
          Batches
        </Link>
      </p>
      <Suspense fallback={<p className="mt-4">Loading batch…</p>}>
        <EditBatch {...props} />
      </Suspense>
    </main>
  );
}

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

async function EditBatch({ params, searchParams }: PageProps<"/admin/batches/[code]">) {
  const { code: rawCode } = await params;
  const { saved } = await searchParams;
  const code = normalizeBatchCode(rawCode);
  const batch = await getBatchForAdmin(code);
  if (!batch) notFound();

  const initial: Record<string, string> = {
    productSlug: batch.productSlug,
    productNameEn: batch.productNameEn,
    productNameHi: batch.productNameHi,
    rawLot: batch.rawLot,
    supplier: batch.supplier,
    originEn: batch.originEn,
    originHi: batch.originHi,
    grindDate: isoDate(batch.grindDate),
    packDate: isoDate(batch.packDate),
    bestBefore: isoDate(batch.bestBefore),
    pesticideResult: batch.pesticideResult,
    ethyleneOxideResult: batch.ethyleneOxideResult,
    status: batch.status,
    failureReason: batch.failureReason ?? "",
  };
  const encoded = encodeURIComponent(batch.code);

  return (
    <>
      <h1 className="mt-2 mb-4 text-2xl font-bold">Batch {batch.code}</h1>
      {saved === "1" && (
        <p role="status" className="mb-4 rounded-md border border-green-700/40 bg-green-50 p-3 text-green-900">
          Saved.
        </p>
      )}
      {saved === "failed" && (
        <p role="status" className="mb-4 rounded-md border border-red-700/40 bg-red-50 p-3 text-red-900">
          Saved as failed, because the lab results fail the batch. It is not on sale.
        </p>
      )}
      {batch.status === "FAILED" && (
        <p className="mb-4 rounded-md border border-red-700/40 bg-red-50 p-3 text-red-900">
          <strong>Failed, not on sale:</strong> {batch.failureReason}
        </p>
      )}
      <BatchForm
        action={updateBatchAction.bind(null, batch.code)}
        fixedCode={batch.code}
        initial={initial}
        currentReportName={batch.reportFileName}
        reportPreviewHref={batch.hasReportPdf ? `/admin/batches/${encoded}/report` : undefined}
      />
      <BatchQr code={batch.code} />
    </>
  );
}
