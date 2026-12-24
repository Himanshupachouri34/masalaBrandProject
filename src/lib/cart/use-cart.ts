"use client";

import { useMemo, useSyncExternalStore } from "react";
import { parseCartLines, withAdded, withoutItem, withQuantity } from "./lines";
import type { CartLine } from "./pricing";

/**
 * The cart lives in the shopper's browser (no sign-up needed), as item ids
 * and quantities only. Prices are never stored here: the server prices the
 * cart from the catalogue every time.
 */
const STORAGE_KEY = "masala-cart-v1";
const EMPTY = "[]";
const listeners = new Set<() => void>();

function readRaw(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? EMPTY;
  } catch {
    return EMPTY;
  }
}

function write(lines: CartLine[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  } catch {
    // Private mode or full storage: the cart simply doesn't persist.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const current = () => parseCartLines(readRaw());

/** For the product page's Add to cart button (task 1.1). */
export function addToCart(skuId: string, quantity = 1): void {
  write(withAdded(current(), skuId, quantity));
}

export function setCartQuantity(skuId: string, quantity: number): void {
  write(withQuantity(current(), skuId, quantity));
}

export function removeFromCart(skuId: string): void {
  write(withoutItem(current(), skuId));
}

/** Replaces the whole cart, for a saved cart reopened from a link. */
export function replaceCart(lines: CartLine[]): void {
  write(parseCartLines(JSON.stringify(lines)));
}

export function clearCart(): void {
  write([]);
}

/** The cart's lines, kept in step across tabs. Empty while rendering on the server. */
export function useCartLines(): CartLine[] {
  const raw = useSyncExternalStore(subscribe, readRaw, () => EMPTY);
  return useMemo(() => parseCartLines(raw), [raw]);
}
