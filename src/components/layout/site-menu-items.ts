import { COLLECTIONS } from "@/lib/collections";

/**
 * The site menu (task 1.4), in order. `messageKey` is under "Menu" in
 * messages/*.json. Lab reports is task 3.4's page; Our story is a
 * placeholder until task 8.1.
 */
export const MENU_ITEMS = [
  ...COLLECTIONS.map((c) => ({ href: c.path, messageKey: c.messageKey })),
  { href: "/lab-reports", messageKey: "labReports" },
  { href: "/our-story", messageKey: "ourStory" },
] as const;

export type MenuItem = (typeof MENU_ITEMS)[number];
