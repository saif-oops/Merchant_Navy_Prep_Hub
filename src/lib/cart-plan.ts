import type { CartProduct } from "@/lib/types";

export type CartPlan =
  | { ok: true; items: { slug: string; title: string; priceInr: number }[]; amountPaise: number }
  | { ok: false; error: string };

/** Most products in one order; the catalogue has nine, so this only stops junk. */
const MAX_ITEMS = 20;

/**
 * Turn the slugs sent by the browser into what will be charged, using catalogue prices only.
 * Unknown slugs are refused; a product fully covered by another in the same cart is dropped;
 * a product the student already owns (directly or through a bundle) is refused.
 */
export function planCart(slugs: unknown, catalogue: CartProduct[], purchases: string[]): CartPlan {
  if (!Array.isArray(slugs) || slugs.length === 0) return { ok: false, error: "Your cart is empty." };
  if (slugs.length > MAX_ITEMS) return { ok: false, error: "Too many items in the cart." };
  const wanted = [...new Set(slugs)];
  const products: CartProduct[] = [];
  for (const slug of wanted) {
    const p = typeof slug === "string" ? catalogue.find((c) => c.slug === slug) : undefined;
    if (!p) return { ok: false, error: "Something in your cart is no longer sold. Remove it and try again." };
    products.push(p);
  }

  const owned = new Set(purchases.flatMap((s) => catalogue.find((c) => c.slug === s)?.covers ?? []));
  for (const p of products) {
    if (p.covers.length > 0 && p.covers.every((c) => owned.has(c))) {
      return { ok: false, error: `You already have ${p.title}. Remove it from your cart.` };
    }
  }

  // A single series inside a package in the same cart is not charged twice.
  const kept = products.filter(
    (p) => !products.some((other) => other !== p && other.covers.length > p.covers.length && p.covers.every((c) => other.covers.includes(c))),
  );
  const items = kept.map((p) => ({ slug: p.slug, title: p.title, priceInr: p.priceInr }));
  const amountPaise = items.reduce((t, i) => t + Math.round(i.priceInr * 100), 0);
  if (!Number.isInteger(amountPaise) || amountPaise < 100) return { ok: false, error: "The order total must be at least ₹1." };
  return { ok: true, items, amountPaise };
}
