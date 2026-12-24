import { connection } from "next/server";
import { Suspense } from "react";
import { getCodSettings } from "@/lib/checkout/cod-server";
import { paiseToRupeesInput } from "@/lib/settings/rupees";
import { saveCodSettings } from "./actions";

export default function CodSettingsPage({ searchParams }: PageProps<"/admin/cod">) {
  return (
    <main className="mx-auto flex w-full max-w-screen-md flex-col gap-4 px-4 py-8">
      <h1 className="text-2xl font-bold">Cash on delivery</h1>
      <Suspense fallback={<p>Loading…</p>}>
        <CodForm searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

// Settings come from the database at request time (the app runs with cacheComponents).
async function CodForm({ searchParams }: Pick<PageProps<"/admin/cod">, "searchParams">) {
  await connection();
  const [params, settings] = await Promise.all([searchParams, getCodSettings()]);

  return (
    <>
      <p>
        COD is <strong>{settings.enabled ? "on" : "off"}</strong>. It is off by default. When on, shoppers see the fee
        in their total before they place the order, and each COD order is confirmed with a code before dispatch.
      </p>
      {settings.sample && (
        <p className="w-fit rounded bg-accent px-2 py-0.5 text-xs font-bold text-white">Sample values</p>
      )}
      {params.saved && <p role="status">Saved.</p>}
      {params.error && <p role="alert">Enter amounts in rupees, and pincodes as 6 digits separated by commas.</p>}

      <form action={saveCodSettings} className="flex flex-col gap-4">
        <label className="flex min-h-12 items-center gap-3">
          <input type="checkbox" name="enabled" defaultChecked={settings.enabled} className="size-5" />
          <span className="font-medium">Offer cash on delivery</span>
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-medium">COD fee (₹)</span>
          <input
            name="fee"
            inputMode="decimal"
            required
            defaultValue={paiseToRupeesInput(settings.feePaise)}
            className="min-h-12 rounded-md border border-foreground/30 px-3"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-medium">Largest order allowed on COD (₹, before the COD fee)</span>
          <input
            name="cap"
            inputMode="decimal"
            required
            defaultValue={paiseToRupeesInput(settings.maxOrderPaise)}
            className="min-h-12 rounded-md border border-foreground/30 px-3"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-medium">Pincodes with no COD</span>
          <textarea
            name="blocked"
            defaultValue={[...settings.blockedPincodes].join(", ")}
            className="min-h-24 rounded-md border border-foreground/30 p-3"
          />
          <span className="text-sm opacity-80">Separate with commas. These pincodes never see the COD option.</span>
        </label>
        <button type="submit" className="min-h-12 rounded-md bg-accent px-4 font-bold text-white">
          Save
        </button>
      </form>
    </>
  );
}
