"use client";

import { ShoppingBag } from "lucide-react";
import { useCart } from "./CartProvider";

/** Header cart button with an item count. */
export function CartButton() {
  const { count, open } = useCart();
  return (
    <button
      type="button"
      onClick={open}
      className="relative flex size-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-ice"
      aria-label={count ? `Open cart, ${count} item${count > 1 ? "s" : ""}` : "Open cart, empty"}
    >
      <ShoppingBag className="size-5" aria-hidden />
      {count > 0 && (
        <span className="gloss-brand absolute top-1 right-1 flex min-w-5 items-center justify-center rounded-full px-1 text-[11px] leading-5 font-bold text-white" aria-hidden>
          {count}
        </span>
      )}
    </button>
  );
}
