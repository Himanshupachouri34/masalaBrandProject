import { notFound } from "next/navigation";
import { getProductForAdmin } from "@/lib/catalog/admin-repo";
import { missingLabelFields } from "@/lib/catalog/label-rules";
import { requireAdmin } from "@/lib/admin/session";
import { paiseToRupeesInput } from "@/lib/money/parse";
import { removePackSize, savePackSize } from "../../actions";
import { AdminHeader } from "../../_components/admin-header";
import { ClaimApprovals } from "../../_components/claim-approvals";
import { Fieldset, firstParam, FormNotice, SubmitButton, TextField } from "../../_components/fields";
import { ProductForm } from "../../_components/product-form";

// Admin reads the session cookie on every request, so its pages block on
// the server instead of prerendering an instant shell.
export const instant = false;

export default async function EditProductPage({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  await requireAdmin();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const product = await getProductForAdmin(id);
  if (!product) notFound();

  const error = firstParam(query.error);
  const saved = firstParam(query.saved) === "1";
  const missing = missingLabelFields(product, product.packSizes.length);

  return (
    <>
      <AdminHeader />
      <main className="mx-auto flex w-full max-w-screen-md flex-col gap-6 px-4 py-6">
        <h1 className="text-2xl font-bold">{product.nameEn}</h1>
        <FormNotice error={error} saved={saved} />
        {missing.length > 0 ? (
          <div role="note" className="rounded-md border border-amber-700 bg-amber-50 p-3 text-amber-950">
            <p className="font-semibold">Before this product can be published, fill in:</p>
            <ul className="mt-1 list-disc pl-6">
              {missing.map((field) => (
                <li key={field}>{field}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <Fieldset legend="Pack sizes, prices and stock">
          <p className="text-sm text-neutral-700">
            Prices and MRP are in rupees, GST included. The price can&apos;t be more than the MRP.
          </p>
          {product.packSizes.map((pack) => (
            <form key={pack.id} action={savePackSize} className="flex flex-col gap-3 rounded-md border border-neutral-300 bg-white p-3">
              <input type="hidden" name="productId" value={product.id} />
              <input type="hidden" name="packId" value={pack.id} />
              <PackFields
                sku={pack.sku}
                grams={pack.grams}
                price={paiseToRupeesInput(pack.pricePaise)}
                mrp={paiseToRupeesInput(pack.mrpPaise)}
                stock={pack.stock}
                sortOrder={pack.sortOrder}
              />
              <div className="flex flex-wrap gap-3">
                <SubmitButton>Save pack</SubmitButton>
                <SubmitButton variant="danger" formAction={removePackSize}>
                  Delete pack
                </SubmitButton>
              </div>
            </form>
          ))}
          <form action={savePackSize} className="flex flex-col gap-3 rounded-md border border-dashed border-neutral-400 p-3">
            <h2 className="font-semibold">Add a pack size</h2>
            <input type="hidden" name="productId" value={product.id} />
            <PackFields />
            <SubmitButton variant="plain">Add pack size</SubmitButton>
          </form>
        </Fieldset>

        <ClaimApprovals approvals={product.claimApprovals} productId={product.id} />

        <ProductForm product={product} />
      </main>
    </>
  );
}

function PackFields(props: {
  sku?: string;
  grams?: number;
  price?: string;
  mrp?: string;
  stock?: number;
  sortOrder?: number;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <TextField name="sku" label="SKU" defaultValue={props.sku} required />
      <TextField name="grams" label="Net quantity (grams)" type="number" inputMode="numeric" defaultValue={props.grams} required />
      <TextField name="price" label="Price (₹)" inputMode="decimal" defaultValue={props.price} required />
      <TextField name="mrp" label="MRP (₹)" inputMode="decimal" defaultValue={props.mrp} required />
      <TextField name="stock" label="Stock" type="number" inputMode="numeric" defaultValue={props.stock ?? 0} required />
      <TextField name="sortOrder" label="Order" type="number" inputMode="numeric" defaultValue={props.sortOrder ?? 0} />
    </div>
  );
}
