import Link from "next/link";
import { listContentPagesForAdmin, listProductsForAdmin } from "@/lib/catalog/admin-repo";
import { requireAdmin } from "@/lib/admin/session";
import { formatInr } from "@/lib/money/gst";
import { AdminHeader } from "./_components/admin-header";

// Admin reads the session cookie on every request, so its pages block on
// the server instead of prerendering an instant shell.
export const instant = false;

export default async function AdminHomePage() {
  await requireAdmin();
  const [products, pages] = await Promise.all([listProductsForAdmin(), listContentPagesForAdmin()]);

  return (
    <>
      <AdminHeader />
      <main className="mx-auto flex w-full max-w-screen-md flex-col gap-8 px-4 py-6">
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold">Products</h1>
            <Link className="underline" href="/admin/products/new">
              Add a product
            </Link>
          </div>
          {products.length === 0 ? (
            <p>No products yet.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-neutral-300 rounded-lg border border-neutral-300 bg-white">
              {products.map((p) => {
                const prices = p.packSizes.map((s) => s.pricePaise);
                const stock = p.packSizes.reduce((sum, s) => sum + s.stock, 0);
                return (
                  <li key={p.id}>
                    <Link className="flex flex-col gap-1 p-3" href={`/admin/products/${p.id}`}>
                      <span className="font-semibold">{p.nameEn}</span>
                      <span className="text-sm text-neutral-700">
                        {p.status === "PUBLISHED" ? "Published" : "Draft"} · {p.packSizes.length} pack
                        sizes
                        {prices.length > 0
                          ? ` · ${formatInr(Math.min(...prices))} to ${formatInr(Math.max(...prices))}`
                          : ""}
                        {` · ${stock} in stock`}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Pages</h2>
            <Link className="underline" href="/admin/content/new">
              Add a page
            </Link>
          </div>
          {pages.length === 0 ? (
            <p>No pages yet.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-neutral-300 rounded-lg border border-neutral-300 bg-white">
              {pages.map((page) => (
                <li key={page.id}>
                  <Link className="flex flex-col gap-1 p-3" href={`/admin/content/${page.id}`}>
                    <span className="font-semibold">{page.titleEn}</span>
                    <span className="text-sm text-neutral-700">
                      /{page.slug} · {page.status === "PUBLISHED" ? "Published" : "Draft"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
