import type { ComponentProps, ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Container } from "@/components/ui/container";
import { LogoMark } from "@/components/ui/logo";
import { SampleTag } from "@/components/ui/sample-tag";
import { cn } from "@/components/ui/cn";

export interface SiteFooterProps {
  /**
   * Footer sections, usually FooterSection blocks. Task 4.2 adds the legal
   * name, addresses, FSSAI licence, contact and grievance officer here;
   * task 4.1 adds the policy links.
   */
  children?: ReactNode;
}

/**
 * Footer on every shop page. One column on phones, two from the sm
 * breakpoint. Always ends with the brand line and the sample-data notice.
 */
export function SiteFooter({ children }: SiteFooterProps) {
  const t = useTranslations("Footer");
  const brand = useTranslations("Brand");

  return (
    <footer className="mt-auto border-t border-border bg-surface">
      <Container className="flex flex-col gap-6 py-8">
        {children ? <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">{children}</div> : null}
        <div className="flex flex-col gap-3 border-t border-border pt-6 first:border-t-0 first:pt-0">
          <div className="flex items-center gap-2">
            <LogoMark size="sm" />
            <span className="font-bold">{brand("name")}</span>
          </div>
          <p className="text-sm text-muted">{brand("tagline")}</p>
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
            <SampleTag />
            <span>{t("sampleNotice")}</span>
          </p>
        </div>
      </Container>
    </footer>
  );
}

/** A titled group of footer content, such as "Policies" or "Contact us". */
export function FooterSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-1">
      <h2 className="text-base font-bold">{title}</h2>
      {children}
    </section>
  );
}

/** A footer link, 48 px tall so it is easy to tap. Keeps the current language. */
export function FooterLink({ className, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      className={cn(
        "-mx-2 flex min-h-tap items-center rounded-lg px-2 text-foreground underline-offset-4 hover:text-accent hover:underline",
        className,
      )}
      {...props}
    />
  );
}
