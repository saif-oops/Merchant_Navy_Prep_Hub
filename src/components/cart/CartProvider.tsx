"use client";

import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import type { CartProduct } from "@/lib/types";

const STORAGE_KEY = "mnph-cart-v1";
const CHANGE_EVENT = "mnph-cart-change";

/* The cart lives in localStorage; these helpers let React read it as an external store. */
function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}
function readRaw(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}
function writeSlugs(slugs: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(slugs));
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

interface CartState {
  catalogue: CartProduct[];
  /** Products in the cart, in the order they were added. */
  items: CartProduct[];
  count: number;
  totalInr: number;
  isOpen: boolean;
  open: () => void;
  close: () => void;
  has: (slug: string) => boolean;
  /** The package in the cart that already contains this product, if any. */
  coveredBy: (slug: string) => CartProduct | null;
  /** Adds a product. A package replaces any single series it contains. */
  add: (slug: string) => { added: boolean; message: string };
  remove: (slug: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartState | null>(null);

/**
 * Cart for digital test series. Stored in this browser only (localStorage).
 * Checkout is connected in the backend phase.
 */
export function CartProvider({ catalogue, children }: { catalogue: CartProduct[]; children: ReactNode }) {
  const raw = useSyncExternalStore(subscribe, readRaw, () => "[]");
  const [isOpen, setOpen] = useState(false);

  const slugs = useMemo(() => {
    try {
      const saved: unknown = JSON.parse(raw);
      return Array.isArray(saved) ? saved.filter((s): s is string => catalogue.some((p) => p.slug === s)) : [];
    } catch {
      return [];
    }
  }, [raw, catalogue]);

  const find = useCallback((slug: string) => catalogue.find((p) => p.slug === slug) ?? null, [catalogue]);
  const items = useMemo(() => slugs.map(find).filter((p): p is CartProduct => p !== null), [slugs, find]);

  const coveredBy = useCallback(
    (slug: string) => items.find((i) => i.slug !== slug && i.kind === "bundle" && find(slug)?.covers.every((c) => i.covers.includes(c))) ?? null,
    [items, find],
  );

  const add = useCallback(
    (slug: string) => {
      const product = find(slug);
      if (!product) return { added: false, message: "This product is not available." };
      if (slugs.includes(slug)) return { added: false, message: `${product.title} is already in your cart.` };
      const parent = coveredBy(slug);
      if (parent) return { added: false, message: `Already included in ${parent.title}.` };

      // Remove anything this product fully contains.
      const replaced = items.filter((i) => i.slug !== slug && i.covers.every((c) => product.covers.includes(c)));
      writeSlugs([...slugs.filter((s) => !replaced.some((r) => r.slug === s)), slug]);
      const note = replaced.length ? ` It replaces ${replaced.map((r) => r.title).join(", ")}.` : "";
      return { added: true, message: `${product.title} added to cart.${note}` };
    },
    [find, slugs, coveredBy, items],
  );

  const value: CartState = {
    catalogue,
    items,
    count: items.length,
    totalInr: items.reduce((sum, i) => sum + i.priceInr, 0),
    isOpen,
    open: () => setOpen(true),
    close: () => setOpen(false),
    has: (slug) => slugs.includes(slug),
    coveredBy,
    add,
    remove: (slug) => writeSlugs(slugs.filter((s) => s !== slug)),
    clear: () => writeSlugs([]),
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
