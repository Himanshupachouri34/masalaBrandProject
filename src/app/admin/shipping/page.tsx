import { connection } from "next/server";
import { Suspense } from "react";
import { getShippingSettings } from "@/lib/cart/server";
import { paiseToRupeesInput } from "@/lib/settings/rupees";
import { saveShippingSettings } from "./actions";

export default function ShippingSettingsPage({ searchParams }: PageProps<"/admin/shipping">) {
  return (
    <main className="mx-auto flex w-full max-w-screen-md flex-col gap-4 px-4 py-8">
      <h1 className="text-2xl font-bold">Shipping</h1>
      <Suspense fallback={<p>Loading…</p>}>
        <ShippingForm searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

// Settings come from the database at request time (the app runs with cacheComponents).
async function ShippingForm({ searchParams }: Pick<PageProps<"/admin/shipping">, "searchParams">) {
  await connection();
  const [params, settings] = await Promise.all([searchParams, getShippingSettings()]);

  return (
    <>
      {settings.sample && (
        <p className="w-fit rounded bg-accent px-2 py-0.5 text-xs font-bold text-white">Sample values</p>
      )}
      {params.saved && <p role="status">Saved. The cart uses the new amounts straight away.</p>}
      {params.error && <p role="alert">Enter amounts in rupees, such as 499 or 49.50.</p>}

      <form action={saveShippingSettings} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1">
          <span className="font-medium">Free shipping from (₹, GST included)</span>
          <input
            name="threshold"
            inputMode="decimal"
            defaultValue={
              settings.freeShippingThresholdPaise === null ? "" : paiseToRupeesInput(settings.freeShippingThresholdPaise)
            }
            className="min-h-12 rounded-md border border-foreground/30 px-3"
          />
          <span className="text-sm opacity-80">Leave blank to turn free shipping off.</span>
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-medium">Shipping fee below that amount (₹)</span>
          <input
            name="fee"
            inputMode="decimal"
            required
            defaultValue={paiseToRupeesInput(settings.shippingFeePaise)}
            className="min-h-12 rounded-md border border-foreground/30 px-3"
          />
        </label>
        <button type="submit" className="min-h-12 rounded-md bg-accent px-4 font-bold text-white">
          Save
        </button>
      </form>
    </>
  );
}
