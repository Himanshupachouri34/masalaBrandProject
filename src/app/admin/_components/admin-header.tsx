import Link from "next/link";
import { signOut } from "../actions";

export function AdminHeader() {
  return (
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-300 px-4 py-3">
      <nav className="flex flex-wrap gap-4">
        <Link className="font-semibold underline" href="/admin">
          Admin home
        </Link>
        <Link className="underline" href="/admin/orders">
          Orders
        </Link>
        <Link className="underline" href="/admin/products/new">
          New product
        </Link>
        <Link className="underline" href="/admin/content/new">
          New page
        </Link>
        <Link className="underline" href="/admin/batches">
          Batches
        </Link>
        <Link className="underline" href="/admin/claims">
          Certificates
        </Link>
      </nav>
      <form action={signOut}>
        <button type="submit" className="min-h-12 px-3 underline">
          Sign out
        </button>
      </form>
    </header>
  );
}
