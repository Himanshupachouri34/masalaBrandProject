import { requireAdmin } from "@/lib/admin/session";
import { AdminHeader } from "../../_components/admin-header";
import { firstParam, FormNotice } from "../../_components/fields";
import { ProductForm } from "../../_components/product-form";

// Admin reads the session cookie on every request, so its pages block on
// the server instead of prerendering an instant shell.
export const instant = false;

export default async function NewProductPage({ searchParams }: PageProps<"/admin/products/new">) {
  await requireAdmin();
  const error = firstParam((await searchParams).error);
  return (
    <>
      <AdminHeader />
      <main className="mx-auto flex w-full max-w-screen-md flex-col gap-4 px-4 py-6">
        <h1 className="text-2xl font-bold">New product</h1>
        <p>Add the product first. Pack sizes, prices and stock come on the next screen.</p>
        <FormNotice error={error} />
        <ProductForm />
      </main>
    </>
  );
}
