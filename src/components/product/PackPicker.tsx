"use client";

import { useId, useState } from "react";
import { formatInr } from "@/lib/money/gst";

export interface PickerPack {
  id: string;
  sku: string;
  grams: number;
  pricePaise: number;
  mrpPaise: number;
  per100gPaise: number;
  savingPaise: number;
  inStock: boolean;
}

export interface PickerLabels {
  packSize: string;
  /** Text with {amount}, {grams} filled in by the picker. */
  grams: string;
  mrp: string;
  inclTaxes: string;
  per100g: string;
  save: string;
  addToCart: string;
  soldOut: string;
  sampleTag: string;
}

/** Event the cart (task 2.1) listens for. */
export const ADD_TO_CART_EVENT = "masala:add-to-cart";
export interface AddToCartDetail {
  packSizeId: string;
  sku: string;
  quantity: number;
}

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
}

/**
 * Pack-size picker, price block and sticky Add to cart bar (task 1.1).
 * Works from the data it is given; no price is written in the code.
 */
export function PackPicker({
  packs,
  labels,
  locale,
  isSample,
}: {
  packs: PickerPack[];
  labels: PickerLabels;
  locale: "en" | "hi";
  isSample: boolean;
}) {
  const groupId = useId();
  const firstInStock = packs.find((p) => p.inStock) ?? packs[0];
  const [selectedId, setSelectedId] = useState(firstInStock?.id);
  const selected = packs.find((p) => p.id === selectedId) ?? firstInStock;
  if (!selected) return null;

  const money = (paise: number) => formatInr(paise, locale);
  const tag = isSample ? (
    // Same look as the design system's SampleTag (F2).
    <span
      className="ms-2 inline-flex items-center rounded-full bg-sample-bg px-2.5 py-0.5 align-middle text-xs font-semibold text-sample-fg"
      data-sample-tag=""
    >
      {labels.sampleTag}
    </span>
  ) : null;

  function addToCart() {
    if (!selected?.inStock) return;
    window.dispatchEvent(
      new CustomEvent<AddToCartDetail>(ADD_TO_CART_EVENT, {
        detail: { packSizeId: selected.id, sku: selected.sku, quantity: 1 },
      }),
    );
  }

  return (
    <>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 font-semibold">{labels.packSize}</legend>
        <div className="flex flex-wrap gap-2">
          {packs.map((pack) => (
            <label
              key={pack.id}
              className={`flex min-h-12 min-w-20 cursor-pointer items-center justify-center rounded-md border px-4 font-medium has-[:checked]:border-2 has-[:checked]:border-current ${
                pack.inStock ? "" : "opacity-50 line-through"
              }`}
            >
              <input
                className="sr-only"
                type="radio"
                name={groupId}
                value={pack.id}
                checked={pack.id === selected.id}
                disabled={!pack.inStock}
                onChange={() => setSelectedId(pack.id)}
              />
              {fill(labels.grams, { grams: String(pack.grams) })}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-1" aria-live="polite" data-testid="price-block">
        <p className="text-2xl font-bold" data-testid="price">
          {money(selected.pricePaise)}
          {tag}
        </p>
        <p className="text-sm">
          <span className={selected.savingPaise > 0 ? "line-through" : ""} data-testid="mrp">
            {fill(labels.mrp, { amount: money(selected.mrpPaise) })}
          </span>{" "}
          ({labels.inclTaxes})
          {selected.savingPaise > 0 ? ` · ${fill(labels.save, { amount: money(selected.savingPaise) })}` : ""}
        </p>
        <p className="text-sm" data-testid="per-100g">
          {fill(labels.per100g, { amount: money(selected.per100gPaise) })}
        </p>
      </div>

      {/*
        On phones the bar is fixed to the bottom of the screen, so Add to cart
        stays in reach however far the page scrolls. (position: sticky only
        held it while its place in the page was below the screen, so it
        scrolled away.) globals.css leaves room for it, so it covers neither
        the end of the page nor the WhatsApp button. From sm up it sits in
        the page as usual.
      */}
      <div
        data-sticky-cart=""
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface px-4 pt-3 pb-[calc(0.75rem_+_env(safe-area-inset-bottom))] shadow-[0_-2px_8px_rgb(0_0_0/0.08)] sm:static sm:z-auto sm:border-0 sm:p-0 sm:shadow-none"
      >
        <button
          type="button"
          onClick={addToCart}
          disabled={!selected.inStock}
          className="min-h-12 w-full rounded-md bg-accent px-6 text-lg font-semibold text-white disabled:opacity-50 sm:w-auto"
        >
          {selected.inStock ? labels.addToCart : labels.soldOut}
        </button>
      </div>
    </>
  );
}
