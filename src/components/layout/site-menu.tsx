"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cn } from "@/components/ui/cn";
import { MENU_ITEMS } from "./site-menu-items";

/**
 * The site menu (task 1.4): a 48 px menu button in the header that opens a
 * full-height panel from the right with the shop links.
 *
 * Built on the native <dialog> element, so focus stays inside while it is
 * open, Escape closes it and the page behind can't be tapped. Tapping a
 * link, the close button or the dimmed area closes it.
 */
export function SiteMenu() {
  const t = useTranslations("Menu");
  const dialog = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  const open = () => {
    dialog.current?.showModal();
    setIsOpen(true);
  };
  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-haspopup="dialog"
        aria-controls="site-menu"
        aria-expanded={isOpen}
        aria-label={t("open")}
        className="inline-flex min-h-tap min-w-tap shrink-0 items-center justify-center rounded-xl text-foreground hover:bg-surface-muted"
      >
        <MenuIcon />
      </button>
      <dialog
        ref={dialog}
        id="site-menu"
        aria-labelledby="site-menu-title"
        // Fires for every way of closing: a link, the close button, Escape, a tap outside.
        onClose={() => setIsOpen(false)}
        // Close when the dimmed area outside the panel is tapped.
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        className={cn(
          "fixed inset-y-0 right-0 left-auto m-0 h-full max-h-none w-[min(20rem,85vw)] max-w-none",
          "bg-surface p-0 text-foreground shadow-xl backdrop:bg-foreground/40",
        )}
      >
        <div className="flex h-full flex-col">
          <div className="flex h-header items-center justify-between border-b border-border px-4">
            <h2 id="site-menu-title" className="text-lg font-bold">
              {t("title")}
            </h2>
            <button
              type="button"
              onClick={close}
              aria-label={t("close")}
              className="inline-flex min-h-tap min-w-tap items-center justify-center rounded-xl hover:bg-surface-muted"
            >
              <CloseIcon />
            </button>
          </div>
          <nav aria-label={t("title")} className="flex-1 overflow-y-auto px-2 py-2">
            <ul className="flex flex-col">
              {MENU_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={close}
                    className="flex min-h-tap items-center rounded-xl px-3 text-lg font-semibold no-underline hover:bg-surface-muted hover:text-accent"
                  >
                    {t(item.messageKey)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </dialog>
    </>
  );
}

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="h-6 w-6">
      <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="h-6 w-6">
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
