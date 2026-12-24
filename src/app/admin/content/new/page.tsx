import { requireAdmin } from "@/lib/admin/session";
import { AdminHeader } from "../../_components/admin-header";
import { ContentForm } from "../../_components/content-form";
import { firstParam, FormNotice } from "../../_components/fields";

// Admin reads the session cookie on every request, so its pages block on
// the server instead of prerendering an instant shell.
export const instant = false;

export default async function NewContentPage({ searchParams }: PageProps<"/admin/content/new">) {
  await requireAdmin();
  const error = firstParam((await searchParams).error);
  return (
    <>
      <AdminHeader />
      <main className="mx-auto flex w-full max-w-screen-md flex-col gap-4 px-4 py-6">
        <h1 className="text-2xl font-bold">New page</h1>
        <FormNotice error={error} />
        <ContentForm />
      </main>
    </>
  );
}
