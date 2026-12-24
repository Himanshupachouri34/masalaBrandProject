import type { HTMLAttributes } from "react";
import { cn } from "./cn";

/**
 * Page width wrapper: full width with 16 px side padding on phones,
 * centred and capped at 768 px on bigger screens. Header, footer and
 * pages all use it, so their edges line up.
 */
export function Container({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mx-auto w-full max-w-screen-md px-4", className)} {...props} />;
}
