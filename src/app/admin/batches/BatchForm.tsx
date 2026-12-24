"use client";

import { useActionState } from "react";
import type { BatchFormState } from "./actions";

type Props = {
  action: (state: BatchFormState, form: FormData) => Promise<BatchFormState>;
  /** Set when editing: the code is fixed, because it is printed on packs and in QR codes. */
  fixedCode?: string;
  initial: Record<string, string>;
  currentReportName?: string | null;
  reportPreviewHref?: string;
};

const PESTICIDE_OPTIONS = [
  ["NOT_TESTED", "Not tested yet"],
  ["WITHIN_LIMITS", "Within FSSAI limits"],
  ["ABOVE_LIMITS", "Above FSSAI limits"],
] as const;

const ETO_OPTIONS = [
  ["NOT_TESTED", "Not tested yet"],
  ["NOT_DETECTED", "Not detected"],
  ["DETECTED", "Detected"],
] as const;

const inputClass = "mt-1 block w-full rounded-md border border-foreground/30 bg-white px-3 py-3 text-base";

type FieldProps = { name: string; label: string; value: string; error?: string; type?: string; hint?: string };

function Field({ name, label, value, error, type = "text", hint }: FieldProps) {
  return (
    <label className="block">
      <span className="font-medium">{label}</span>
      {hint && <span className="block text-sm opacity-75">{hint}</span>}
      <input name={name} type={type} defaultValue={value} aria-invalid={error ? true : undefined} className={inputClass} />
      {error && <span className="mt-1 block text-sm text-red-700">{error}</span>}
    </label>
  );
}

type SelectProps = {
  name: string;
  label: string;
  value: string;
  error?: string;
  options: readonly (readonly [string, string])[];
};

function Select({ name, label, value, error, options }: SelectProps) {
  return (
    <label className="block">
      <span className="font-medium">{label}</span>
      <select name={name} defaultValue={value} className={inputClass} aria-invalid={error ? true : undefined}>
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
      {error && <span className="mt-1 block text-sm text-red-700">{error}</span>}
    </label>
  );
}

export function BatchForm({ action, fixedCode, initial, currentReportName, reportPreviewHref }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const value = (name: string) => state.values?.[name] ?? initial[name] ?? "";
  const error = (name: string) => state.fieldErrors?.[name];

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state.message && (
        <p role="alert" className="rounded-md border border-red-700/40 bg-red-50 p-3 text-red-800">
          {state.message}
        </p>
      )}

      {fixedCode ? (
        <p>
          <span className="font-medium">Batch code:</span> <code>{fixedCode}</code>
          <span className="block text-sm opacity-75">Fixed, because it is printed on packs and in the QR code.</span>
        </p>
      ) : (
        <Field name="code" value={value("code")} error={error("code")} label="Batch code" hint="Printed on the pack. Can't be changed later." />
      )}

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 text-lg font-semibold">Product</legend>
        <Field name="productSlug" value={value("productSlug")} error={error("productSlug")} label="Product slug" hint="Links the batch to its product, such as sample-haldi" />
        <Field name="productNameEn" value={value("productNameEn")} error={error("productNameEn")} label="Product name (English)" />
        <Field name="productNameHi" value={value("productNameHi")} error={error("productNameHi")} label="Product name (Hindi)" />
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 text-lg font-semibold">Source (supplier and raw lot stay private)</legend>
        <Field name="rawLot" value={value("rawLot")} error={error("rawLot")} label="Raw lot" />
        <Field name="supplier" value={value("supplier")} error={error("supplier")} label="Supplier" />
        <Field name="originEn" value={value("originEn")} error={error("originEn")} label="Origin (English)" hint="Shown on the public batch page" />
        <Field name="originHi" value={value("originHi")} error={error("originHi")} label="Origin (Hindi)" />
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 text-lg font-semibold">Dates</legend>
        <Field name="grindDate" value={value("grindDate")} error={error("grindDate")} label="Grind date" type="date" />
        <Field name="packDate" value={value("packDate")} error={error("packDate")} label="Pack date" type="date" />
        <Field name="bestBefore" value={value("bestBefore")} error={error("bestBefore")} label="Best-before" type="date" />
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 text-lg font-semibold">NABL lab report</legend>
        <Select name="pesticideResult" value={value("pesticideResult")} error={error("pesticideResult")} label="Pesticide residues" options={PESTICIDE_OPTIONS} />
        <Select name="ethyleneOxideResult" value={value("ethyleneOxideResult")} error={error("ethyleneOxideResult")} label="Ethylene oxide" options={ETO_OPTIONS} />
        <label className="block">
          <span className="font-medium">Report PDF</span>
          <span className="block text-sm opacity-75">
            {currentReportName ? (
              <>
                Stored: {reportPreviewHref ? <a className="underline" href={reportPreviewHref}>{currentReportName}</a> : currentReportName}.
                Choose a file only to replace it.
              </>
            ) : (
              "None yet. Up to 10 MB."
            )}
          </span>
          <input name="reportPdf" type="file" accept="application/pdf,.pdf" className="mt-1 block w-full py-2" />
          {error("reportPdf") && <span className="mt-1 block text-sm text-red-700">{error("reportPdf")}</span>}
        </label>
      </fieldset>

      <Select
        name="status"
        value={value("status")}
        error={error("status")}
        label="Status"
        options={[
          ["DRAFT", "Draft (not public)"],
          ["READY_TO_SELL", "Ready to sell (public, needs the report PDF)"],
          ["FAILED", "Failed (never on sale)"],
        ]}
      />
      <Field
        name="failureReason"
        value={value("failureReason")}
        error={error("failureReason")}
        label="Reason it failed"
        hint="Needed for a failed batch. Pesticide residues above limits or ethylene oxide detected always make the batch failed; leave this empty to have the reason written from the results."
      />

      <button
        type="submit"
        disabled={pending}
        className="min-h-12 rounded-md bg-accent px-4 py-3 font-semibold text-white disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save batch"}
      </button>
    </form>
  );
}
