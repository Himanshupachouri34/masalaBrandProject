import type { ReactNode } from "react";

// Small form building blocks for the admin screens. Large tap targets
// (min-h-12 = 48 px) so admin works on a phone too.

const inputClass =
  "min-h-12 w-full rounded-md border border-neutral-400 bg-white px-3 py-2 text-base text-neutral-900";

export function TextField({
  name,
  label,
  defaultValue,
  required,
  hint,
  lang,
  type = "text",
  inputMode,
}: {
  name: string;
  label: string;
  defaultValue?: string | number;
  required?: boolean;
  hint?: string;
  lang?: "en" | "hi";
  type?: "text" | "number" | "password" | "url";
  inputMode?: "decimal" | "numeric";
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="font-medium">
        {label}
        {required ? " *" : ""}
      </span>
      <input
        className={inputClass}
        name={name}
        type={type}
        defaultValue={defaultValue}
        required={required}
        lang={lang}
        inputMode={inputMode}
      />
      {hint ? <span className="text-sm text-neutral-600">{hint}</span> : null}
    </label>
  );
}

export function TextArea({
  name,
  label,
  defaultValue,
  rows = 3,
  lang,
  hint,
}: {
  name: string;
  label: string;
  defaultValue?: string;
  rows?: number;
  lang?: "en" | "hi";
  hint?: string;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="font-medium">{label}</span>
      <textarea className={inputClass} name={name} defaultValue={defaultValue} rows={rows} lang={lang} />
      {hint ? <span className="text-sm text-neutral-600">{hint}</span> : null}
    </label>
  );
}

export function SelectField({
  name,
  label,
  defaultValue,
  options,
}: {
  name: string;
  label: string;
  defaultValue?: string | number;
  options: ReadonlyArray<{ value: string | number; label: string }>;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="font-medium">{label}</span>
      <select className={inputClass} name={name} defaultValue={defaultValue}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function CheckboxField({
  name,
  label,
  defaultChecked,
}: {
  name: string;
  label: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="flex min-h-12 items-center gap-3">
      <input className="size-6" type="checkbox" name={name} defaultChecked={defaultChecked} />
      <span className="font-medium">{label}</span>
    </label>
  );
}

export function FileField({ name, label, hint }: { name: string; label: string; hint?: string }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="font-medium">{label}</span>
      <input
        className="min-h-12 w-full text-base"
        type="file"
        name={name}
        accept="image/jpeg,image/png,image/webp"
      />
      {hint ? <span className="text-sm text-neutral-600">{hint}</span> : null}
    </label>
  );
}

export function Fieldset({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4 rounded-lg border border-neutral-300 p-4">
      <legend className="px-1 text-lg font-semibold">{legend}</legend>
      {children}
    </fieldset>
  );
}

export function SubmitButton({
  children,
  variant = "primary",
  formAction,
}: {
  children: ReactNode;
  variant?: "primary" | "danger" | "plain";
  formAction?: (form: FormData) => Promise<void>;
}) {
  const colours = {
    primary: "bg-neutral-900 text-white",
    danger: "bg-red-700 text-white",
    plain: "border border-neutral-400 bg-white text-neutral-900",
  }[variant];
  return (
    <button
      type="submit"
      formAction={formAction}
      className={`min-h-12 rounded-md px-5 font-semibold ${colours}`}
    >
      {children}
    </button>
  );
}

/** Shows ?error= or ?saved=1 from the last form submit. */
export function FormNotice({ error, saved }: { error?: string; saved?: boolean }) {
  if (error) {
    return (
      <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3 text-red-900">
        {error}
      </p>
    );
  }
  if (saved) {
    return (
      <p role="status" className="rounded-md border border-green-700 bg-green-50 p-3 text-green-900">
        Saved.
      </p>
    );
  }
  return null;
}

export function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
