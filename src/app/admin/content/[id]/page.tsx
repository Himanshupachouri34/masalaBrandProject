import { notFound } from "next/navigation";
import { getContentPageForAdmin } from "@/lib/catalog/admin-repo";
import { requireAdmin } from "@/lib/admin/session";
import { AdminHeader } from "../../_components/admin-header";
import { ContentForm } from "../../_components/content-form";
import { firstParam, FormNotice } from "../../_components/fields";

// Admin reads the session cookie on every request, so its pages block on
// the server instead of prerendering an instant shell.
export const instant = false;

export default async function EditContentPage({ params, searchParams }: PageProps<"/admin/content/[id]">) {
  await requireAdmin();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const page = await getContentPageForAdmin(id);
  if (!page) notFound();

  return (
    <>
      <AdminHeader />
      <main className="mx-auto flex w-full max-w-screen-md flex-col gap-4 px-4 py-6">
        <h1 className="text-2xl font-bold">{page.titleEn}</h1>
        <FormNotice error={firstParam(query.error)} saved={firstParam(query.saved) === "1"} />
        <ContentForm page={page} />
      </main>
    </>
  );
}
