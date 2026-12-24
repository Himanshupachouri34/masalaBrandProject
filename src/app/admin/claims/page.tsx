import { listBrandApprovals } from "@/lib/catalog/admin-repo";
import { requireAdmin } from "@/lib/admin/session";
import { AdminHeader } from "../_components/admin-header";
import { ClaimApprovals } from "../_components/claim-approvals";
import { firstParam, FormNotice } from "../_components/fields";

// Admin reads the session cookie on every request, so its pages block on
// the server instead of prerendering an instant shell.
export const instant = false;

export default async function BrandClaimsPage({ searchParams }: PageProps<"/admin/claims">) {
  await requireAdmin();
  const [approvals, query] = await Promise.all([listBrandApprovals(), searchParams]);
  return (
    <>
      <AdminHeader />
      <main className="mx-auto flex w-full max-w-screen-md flex-col gap-4 px-4 py-6">
        <h1 className="text-2xl font-bold">Certificates and claims</h1>
        <p>Brand-wide records cover every product and the content pages, such as Our story.</p>
        <FormNotice error={firstParam(query.error)} saved={firstParam(query.saved) === "1"} />
        <ClaimApprovals approvals={approvals} productId={null} />
      </main>
    </>
  );
}
