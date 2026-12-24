/**
 * Marketing opt-in at checkout (task 4.3).
 *
 * The box starts unticked, and consent counts only when the customer ticks
 * it themselves. A missing field, an empty value or anything unexpected
 * means "no consent", so a broken or tampered form can never opt someone in.
 */
export const MARKETING_OPT_IN_FIELD = "marketingOptIn";
export const MARKETING_OPT_IN_VALUE = "yes";

export function readMarketingOptIn(form: Pick<FormData, "getAll">): boolean {
  const values = form.getAll(MARKETING_OPT_IN_FIELD);
  return values.length === 1 && values[0] === MARKETING_OPT_IN_VALUE;
}
