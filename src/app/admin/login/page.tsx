import { redirect } from "next/navigation";
import { getAdminConfig, isAdmin } from "@/lib/admin/session";
import { signIn } from "../actions";
import { firstParam, FormNotice, SubmitButton, TextField } from "../_components/fields";

// Admin reads the session cookie on every request, so its pages block on
// the server instead of prerendering an instant shell.
export const instant = false;

export default async function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  if (await isAdmin()) redirect("/admin");
  const error = firstParam((await searchParams).error);
  const configured = getAdminConfig() !== null;

  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-4 px-4 py-10">
      <h1 className="text-2xl font-bold">Admin sign-in</h1>
      {configured ? (
        <form action={signIn} className="flex flex-col gap-4">
          <FormNotice error={error} />
          <TextField name="password" label="Password" type="password" required />
          <SubmitButton>Sign in</SubmitButton>
        </form>
      ) : (
        <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3">
          Admin sign-in is off. Add ADMIN_PASSWORD and ADMIN_SESSION_SECRET to your .env (see
          .env.example), then restart the site. A production build doesn&apos;t accept the SAMPLE- values.
        </p>
      )}
    </main>
  );
}
