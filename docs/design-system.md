# Design system (task F2)

The building blocks every shop page uses. They are built mobile first for a
**360 px wide** phone, with **48 px tap targets**, and look the same in Hindi
and English.

See them live at **http://localhost:3000/en/design-system** and
**/hi/design-system** (hidden from search engines). Check your page there or
in Chrome's device toolbar at 360 px before opening a pull request.

## Rules

1. **Mobile first.** Base classes are for 360 px. Add `sm:` (640 px), `md:` and `lg:` for bigger screens.
2. **48 px tap targets.** Anything tappable gets `min-h-tap` (and `min-w-tap` if it can be narrow). `Button`, `ButtonLink`, `FooterLink` and the header already do this.
3. **Tokens, not hex.** Use the colour utilities below (`bg-accent`, `text-muted`). New colours go in `src/styles/globals.css`, never inline.
4. **Text through messages.** Every word on screen comes from `messages/en.json` and `messages/hi.json`, with the same keys in both (a unit test checks this).
5. **Links keep the language.** Use `Link` from `@/i18n/navigation` (or `ButtonLink` / `FooterLink`), not `next/link`.
6. **Sample tag.** Anything showing a sample value carries `<SampleTag />`. `ProductCard` has `isSample`; the footer always shows the tag.
7. **Honest prices.** Prices are GST inclusive, in paise, formatted with `formatInr`. No fake "was" prices or countdowns.

## Tokens

Defined in `src/styles/globals.css`.

| Utility | Use |
| --- | --- |
| `bg-background` | Page background (warm cream) |
| `bg-surface` | Cards, header, footer |
| `bg-surface-muted` | Image placeholders, quiet panels |
| `border-border` | Borders and dividers |
| `text-foreground` | Body text |
| `text-muted` | Secondary text (6.7:1 contrast on the page background) |
| `bg-accent` / `text-accent` | Chilli red: primary buttons and links. White text on it passes WCAG AA |
| `bg-accent-strong` | Hover and pressed |
| `bg-accent-soft` | Tinted backgrounds |
| `turmeric` | Decoration only, never text |
| `leaf` | Success, veg mark |
| `danger` | Errors |
| `sample-bg` / `sample-fg` | The Sample tag |
| `min-h-tap`, `min-w-tap` | 48 px |
| `h-header` | 64 px header height (the page scrolls anchors below it) |

Spacing, radius and type sizes are Tailwind's defaults. Common choices: page
side padding `px-4`, card radius `rounded-2xl`, button radius `rounded-xl`,
headings `text-2xl font-bold` (page) and `text-xl font-bold` (section).

## Font: Devanagari subset

`src/styles/fonts.ts` loads **Noto Sans Devanagari** with Next.js's built-in
font loader (no extra package), **Devanagari and Latin subsets only**.

- One font for both languages, and one line height (1.6, set on `html`), so switching between Hindi and English never moves the layout.
- Files are downloaded at build time and served from our own site; the browser never calls Google. The first `npm run dev` or `npm run build` needs internet.
- `display: "optional"`: the font is used only if it arrives within about 100 ms (it is preloaded), otherwise that page view keeps the system font. Text never swaps font while someone reads it, so Hindi renders without a layout jump. On Android the system font is usually Noto Sans Devanagari anyway.
- Size: about 120 KB for the Devanagari file and 25 KB for Latin. Both are preloaded on every page, because the rupee sign ₹ lives in the Devanagari file. Task 6.1 can tune this.

## Components

### `Button`, `ButtonLink`, `buttonClasses` (`src/components/ui/button.tsx`)

```tsx
<Button onClick={add}>Add to cart</Button>                    // primary, 48 px
<Button variant="secondary">See lab report</Button>
<Button variant="ghost">Cancel</Button>
<Button size="lg" fullWidth>Pay now</Button>                  // 56 px, full width
<ButtonLink href="/checkout" size="lg" fullWidth>Checkout</ButtonLink>
```

- `variant`: `primary` (one per screen), `secondary`, `ghost`.
- `size`: `md` 48 px (default), `lg` 56 px.
- `Button` defaults to `type="button"`; pass `type="submit"` in forms.
- Extra `className` goes after the built-in classes. Don't pass a different height or colour; pick a size or variant (or add one here).

### `SiteHeader` (`src/components/layout/site-header.tsx`)

Sticky, 64 px. Logo and brand name (links home), an `actions` slot, and the
language switch. Already in `src/app/[locale]/layout.tsx`.

- **Task 1.4 (menu)** and **2.x (cart)**: pass your buttons through `actions`. Each must be 48 x 48 (`min-h-tap min-w-tap`). At 360 px there is room for about two icon buttons; the brand name shortens with an ellipsis.
- Has a "Skip to content" link for keyboard users. Give each page's `<main>` `id="main"`.

### `LanguageSwitch` (`src/components/layout/language-switch.tsx`)

One tap opens the same page in the other language. It shows the target
language in its own script ("हिंदी" on English pages, "English" on Hindi
pages). It is in the header on every shop page.

**Task 6.3:**

- **Remembers the choice:** choosing a language stores it in the `NEXT_LOCALE` cookie for a year (`localeCookie` in `src/i18n/routing.ts`). A later visit to `/` opens in that language. English stays the default for a first visit with no cookie, unless the browser asks for Hindi.
- **Marked for search engines:** every shop page sets `alternates: languageAlternates(locale, "/your/path")` from `@/i18n/alternates` in its metadata. That adds the canonical address and hreflang links for `en`, `hi` and `x-default`, made absolute from `SITE_URL`. **Add it to every new shop page** (product, combo, cart, checkout, lab reports, policies). Pages hidden from search engines (such as `/design-system`) don't need it. The middleware also sends the same links as an HTTP `Link` header.
- **Both names:** product names follow product-manager-2's Hindi text doc (draft for task 6.4): the everyday name with the English name in brackets, "Haldi (Turmeric)" on English pages and "हल्दी (Turmeric)" on Hindi pages. Garam Masala, Chaat Masala and Kitchen King have one name. In `ProductCard`, pass the first part as `name` and the bracketed part as `altName`.
- **Hindi text:** draft Hindi for every key page is in product-manager-2's doc "Hindi text and review rules (draft)", with keys like `cart.empty`. Use it for the Hindi side of your page's messages. It avoids claims (no "organic", "pure" or health benefits); keep it that way.

### `SiteFooter`, `FooterSection`, `FooterLink` (`src/components/layout/site-footer.tsx`)

The footer always ends with the brand, the tagline and the sample notice.
Add content as `FooterSection` children: one column on phones, two from `sm`.

```tsx
<SiteFooter>
  <FooterSection title={t("policies")}>
    <ul>
      <li><FooterLink href="/privacy">{t("privacy")}</FooterLink></li>
    </ul>
  </FooterSection>
</SiteFooter>
```

**Task 4.2** adds the contact, business details and grievance officer
sections (`FooterBusinessDetails`, inside `<Suspense>` in the layout). They
come from SiteSetting rows through `getBusinessDetails()` in
`src/lib/legal/business-details.ts`, and `BusinessDetailList` shows the same
fields on `/contact`. A sample value carries the Sample tag, and sample phone
numbers and emails are never made tappable. **4.1** adds the policy links
(privacy at `/privacy`).

### `ProductCard` (`src/components/product/product-card.tsx`)

```tsx
<ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
  <li className="flex">
    <ProductCard
      className="w-full"
      href="/products/haldi"
      name="Haldi"
      altName="Turmeric"         // shown as "Haldi (Turmeric)"
      packLabel="100 g"
      price={14900}              // paise, GST included
      priceFrom                   // "From ₹149.00" when there are several packs
      image={{ src, alt }}        // optional; a placeholder shows without it
      isSample
      action={<Button variant="secondary" fullWidth>Add to cart</Button>}
    />
  </li>
</ul>
```

The whole card is one tap target that opens the product page. `action` sits
above that link, so tapping it doesn't open the page. Names wrap to two lines,
then cut, so cards in a row line up.

### `SampleTag`, `Container`, `LogoMark`, `cn` (`src/components/ui/`)

- `SampleTag`: the "Sample" / "नमूना" pill.
- `Container`: page width wrapper, `px-4`, max 768 px, used by header, footer and pages.
- `LogoMark`: the SAMPLE logo, `size="md"` (40 px) or `"sm"` (32 px). Replace before production.
- `cn(...)`: joins class names, skipping empty ones.

## Tests

- `tests/unit/design-system.test.tsx`: tap-target classes, button defaults, Sample tag text, product card content.
- `tests/unit/messages.test.ts`: English and Hindi have the same message keys.
- `tests/unit/language-switch.test.ts`: the cookie lasts a year, search-engine language links.
- `tests/e2e/language-switch.spec.ts`: the switch keeps the page, the choice is remembered on the next visit, hreflang links are in the page.
- `tests/e2e/design-system.spec.ts` (Playwright, 360 px, both languages): no sideways scrolling, every link and button at least 48 x 48, the language switch keeps the page, sample tags show, and no layout shift on the Hindi page.
