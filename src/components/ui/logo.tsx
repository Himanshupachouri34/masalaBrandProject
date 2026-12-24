import { cn } from "./cn";

/**
 * SAMPLE logo mark for the dummy build: a turmeric-coloured circle with a
 * chilli-red leaf. Replace with the real logo before production.
 * Sizes: md (40 px, header) and sm (32 px, footer).
 * Decorative: the brand name beside it carries the meaning for screen readers.
 */
export function LogoMark({ size = "md", className }: { size?: "sm" | "md"; className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      aria-hidden="true"
      focusable="false"
      className={cn("shrink-0", size === "sm" ? "h-8 w-8" : "h-10 w-10", className)}
    >
      <circle cx="20" cy="20" r="19" fill="var(--turmeric)" />
      <path
        d="M20 8c6 5 8 10 8 14a8 8 0 0 1-16 0c0-4 2-9 8-14Z"
        fill="var(--accent)"
      />
      <path d="M20 13v17" stroke="var(--background)" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
