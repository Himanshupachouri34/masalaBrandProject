import { GST_STATES } from "@/lib/invoice/states";

const byName = new Map(
  Object.entries(GST_STATES).map(([code, name]) => [name.toLowerCase().replace(/\s+/g, " "), code]),
);

/** "Uttar Pradesh" → "09". Null when the typed state isn't one we can match. */
export function gstStateNameToCode(state: string): string | null {
  return byName.get(state.trim().toLowerCase().replace(/\s+/g, " ")) ?? null;
}
