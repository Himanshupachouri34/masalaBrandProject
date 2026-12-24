import type { ClaimApproval } from "@/generated/prisma/client";
import { removeClaimApproval, saveClaimApproval } from "../actions";
import { Fieldset, SelectField, SubmitButton, TextField } from "./fields";

const KIND_LABEL = {
  ORGANIC: "Organic certificate (allows “organic”, “Jaivik”)",
  GI_HATHRAS_HING: "Hathras Hing GI authorised user (allows the GI name)",
} as const;

const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "UTC" });

/**
 * Records that let the shop make a guarded claim (task 1.3). Health claims
 * have no record: the site never allows them.
 */
export function ClaimApprovals({
  approvals,
  productId,
}: {
  approvals: ClaimApproval[];
  productId: string | null;
}) {
  return (
    <Fieldset legend={productId ? "Certificates for this product" : "Certificates for the whole brand"}>
      <p className="text-sm text-neutral-700">
        The site refuses “organic”, “Jaivik” and the “Hathras Hing” GI name until the certificate or authorised-user
        status is recorded here. Health claims are never allowed.
      </p>
      {approvals.length === 0 ? <p>None recorded.</p> : null}
      {approvals.map((a) => (
        <form key={a.id} action={removeClaimApproval} className="flex flex-col gap-2 rounded-md border border-neutral-300 bg-white p-3">
          <input type="hidden" name="approvalId" value={a.id} />
          {productId ? <input type="hidden" name="productId" value={productId} /> : null}
          <p className="font-semibold">{KIND_LABEL[a.kind]}</p>
          <p className="text-sm">
            {a.reference}, issued by {a.issuedBy}
            {a.validUntil ? `, valid until ${dateFormat.format(a.validUntil)}` : ", no expiry"}
          </p>
          <div>
            <SubmitButton variant="danger">Remove</SubmitButton>
          </div>
        </form>
      ))}
      <form action={saveClaimApproval} className="flex flex-col gap-3 rounded-md border border-dashed border-neutral-400 p-3">
        <h3 className="font-semibold">Record a certificate</h3>
        {productId ? <input type="hidden" name="productId" value={productId} /> : null}
        <SelectField
          name="kind"
          label="What it allows"
          options={Object.entries(KIND_LABEL).map(([value, label]) => ({ value, label }))}
        />
        <TextField name="reference" label="Certificate or registration number" required />
        <TextField name="issuedBy" label="Issued by" required />
        <label className="flex flex-col gap-1">
          <span className="font-medium">Valid until</span>
          <input className="min-h-12 w-full rounded-md border border-neutral-400 bg-white px-3 py-2 text-base" type="date" name="validUntil" />
          <span className="text-sm text-neutral-600">Leave empty if it doesn&apos;t expire.</span>
        </label>
        <SubmitButton variant="plain">Record certificate</SubmitButton>
      </form>
    </Fieldset>
  );
}
