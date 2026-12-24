import Link from "next/link";

export default function AdminHomePage() {
  return (
    <main className="mx-auto w-full max-w-screen-md px-4 py-8">
      <h1 className="text-2xl font-bold">Admin</h1>
      <p className="mt-2">Placeholder. Product and content screens are built in task F3.</p>
      <ul className="mt-4 list-disc pl-5">
        <li>
          <Link href="/admin/orders" className="underline">
            Orders and payments
          </Link>{" "}
          (test mode)
        </li>
        <li>
          <Link className="underline" href="/admin/shipping">
            Shipping and free-shipping threshold
          </Link>
        </li>
        <li>
          <Link className="underline" href="/admin/cod">
            Cash on delivery (off by default)
          </Link>
        </li>
        <li>
          <Link href="/admin/batches" className="underline">
            Batches and lab reports
          </Link>
        </li>
      </ul>
    </main>
  );
}
