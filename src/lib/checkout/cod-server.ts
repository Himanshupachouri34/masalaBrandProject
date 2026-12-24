import { getPrisma } from "@/lib/db/prisma";
import { COD_SETTING_KEYS, type CodSettings, parseCodSettings } from "./cod";

/** Server only: the COD settings admin has set (off unless switched on). */
export async function getCodSettings(): Promise<CodSettings> {
  const rows = await getPrisma().siteSetting.findMany({
    where: { key: { in: Object.values(COD_SETTING_KEYS) } },
  });
  return parseCodSettings(Object.fromEntries(rows.map((row) => [row.key, row.value])));
}
