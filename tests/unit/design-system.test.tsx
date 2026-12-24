import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Button, buttonClasses, type ButtonSize, type ButtonVariant } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { SampleTag } from "@/components/ui/sample-tag";
import en from "../../messages/en.json";
import hi from "../../messages/hi.json";

function render(node: ReactNode, locale: "en" | "hi" = "en") {
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={locale === "en" ? en : hi}>
      {node}
    </NextIntlClientProvider>,
  );
}

describe("buttonClasses", () => {
  const variants: ButtonVariant[] = ["primary", "secondary", "ghost"];
  const sizes: ButtonSize[] = ["md", "lg"];

  it.each(variants.flatMap((variant) => sizes.map((size) => [variant, size] as const)))(
    "%s %s keeps the 48 px minimum tap target",
    (variant, size) => {
      const classes = buttonClasses({ variant, size }).split(" ");
      expect(classes).toContain("min-h-tap");
      expect(classes).toContain("min-w-tap");
    },
  );

  it("stretches only when asked", () => {
    expect(buttonClasses().split(" ")).not.toContain("w-full");
    expect(buttonClasses({ fullWidth: true }).split(" ")).toContain("w-full");
  });
});

describe("Button", () => {
  it("is a plain button by default, so it never submits a form by accident", () => {
    expect(render(<Button>Add</Button>)).toContain('type="button"');
  });

  it("adds extra classes after its own", () => {
    const html = render(<Button className="mt-4">Add</Button>);
    expect(html).toMatch(/class="[^"]*min-h-tap[^"]* mt-4"/);
  });
});

describe("SampleTag", () => {
  it("says Sample in the page's language", () => {
    expect(render(<SampleTag />, "en")).toContain(">Sample<");
    expect(render(<SampleTag />, "hi")).toContain(">सैंपल<");
  });
});

describe("cn", () => {
  it("skips empty values", () => {
    expect(cn("a", false, null, undefined, "b")).toBe("a b");
  });
});

describe("ProductCard", () => {
  it("shows both names, the pack, the GST-inclusive price and the Sample tag", async () => {
    const { ProductCard } = await import("@/components/product/product-card");
    const html = render(
      <ProductCard
        href="/products/haldi"
        name="SAMPLE-Haldi"
        altName="Turmeric"
        packLabel="100 g"
        price={14900}
        priceFrom
        isSample
      />,
    );
    expect(html).toContain("SAMPLE-Haldi");
    expect(html).toContain("(Turmeric)");
    expect(html).toContain("100 g");
    expect(html).toContain("From");
    expect(html).toContain("₹149.00");
    expect(html).toContain("Incl. of all taxes");
    expect(html).toContain(">Sample<");
    expect(html).toContain('href="/en/products/haldi"');
  });
});
