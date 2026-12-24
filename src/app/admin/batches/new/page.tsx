import Link from "next/link";
import { createBatchAction } from "../actions";
import { BatchForm } from "../BatchForm";

const EMPTY = { status: "DRAFT", pesticideResult: "NOT_TESTED", ethyleneOxideResult: "NOT_TESTED" };

export default function NewBatchPage() {
  return (
    <main className="mx-auto w-full max-w-screen-md px-4 py-8">
      <p>
        <Link className="underline" href="/admin/batches">
          Batches
        </Link>
      </p>
      <h1 className="mt-2 mb-4 text-2xl font-bold">Add a batch</h1>
      <BatchForm action={createBatchAction} initial={EMPTY} />
    </main>
  );
}
