import type { ButtonHTMLAttributes, ComponentProps } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "./cn";

export type ButtonVariant = "primary" | "secondary" | "ghost";
export type ButtonSize = "md" | "lg";

export interface ButtonStyleOptions {
  /** primary: the one main action on a screen. secondary: other actions. ghost: low emphasis. */
  variant?: ButtonVariant;
  /** md is 48 px tall (the minimum tap target), lg is 56 px for main calls to action. */
  size?: ButtonSize;
  /** Stretch to the full width of the parent, as on phone checkout screens. */
  fullWidth?: boolean;
}

const base =
  "inline-flex min-h-tap min-w-tap items-center justify-center gap-2 rounded-xl px-5 " +
  "font-semibold leading-tight text-center no-underline transition-colors select-none " +
  "disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-white hover:bg-accent-strong active:bg-accent-strong",
  secondary:
    "border-2 border-accent bg-surface text-accent hover:bg-accent-soft active:bg-accent-soft",
  ghost: "text-foreground hover:bg-surface-muted active:bg-surface-muted",
};

const sizes: Record<ButtonSize, string> = {
  md: "text-base",
  lg: "min-h-14 px-6 text-lg",
};

/**
 * The classes behind Button and ButtonLink. Use it when something else must
 * look like a button. Extra classes go last; don't pass classes that fight the
 * built-in ones (such as another height), pick a size instead.
 */
export function buttonClasses({
  variant = "primary",
  size = "md",
  fullWidth = false,
}: ButtonStyleOptions = {}): string {
  return cn(base, variants[variant], sizes[size], fullWidth && "w-full");
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & ButtonStyleOptions;

/** A real <button>, for actions on the page (add to cart, submit). */
export function Button({
  variant,
  size,
  fullWidth,
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonClasses({ variant, size, fullWidth }), className)}
      {...props}
    />
  );
}

export type ButtonLinkProps = ComponentProps<typeof Link> & ButtonStyleOptions;

/** A link that looks like a button, for going to another page. Keeps the current language. */
export function ButtonLink({ variant, size, fullWidth, className, ...props }: ButtonLinkProps) {
  return <Link className={cn(buttonClasses({ variant, size, fullWidth }), className)} {...props} />;
}
