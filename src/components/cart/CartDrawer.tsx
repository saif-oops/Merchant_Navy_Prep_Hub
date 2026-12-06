"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { Info, Layers, Loader2, Lock, ShoppingBag, Trash2, X } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { formatInr } from "@/lib/format";
import { useAuth } from "@/components/auth/AuthProvider";
import { useLoginHref } from "@/components/auth/useLoginHref";
import { useCart } from "./CartProvider";
import { useCheckout } from "./useCheckout";

/** Slide-in cart panel. Opens from the header cart button. */
export function CartDrawer() {
  const cart = useCart();
  const { user } = useAuth();
  const loginHref = useLoginHref();
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const { isOpen, close } = cart;
  const checkout = useCheckout({
    onPaid: () => {
      cart.clear();
      close();
    },
  });
  const busy = checkout.stage !== "idle";
  // Single series the student already has, so a package can say which of its series they own.
  const ownedSeries = new Set((user?.purchases ?? []).flatMap((s) => cart.catalogue.find((p) => p.slug === s)?.covers ?? []));
  const ownedTitles = (covers: string[]) =>
    covers.filter((c) => ownedSeries.has(c)).map((c) => cart.catalogue.find((p) => p.slug === c)?.title ?? c);
  // Focus starts on the close button, stays inside the drawer, and returns to the cart button on close.
  useFocusTrap(panelRef, isOpen, closeRef);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, close]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70]">
      <button type="button" aria-label="Close cart" onClick={close} className="absolute inset-0 bg-navy/40 backdrop-blur-sm" />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-[-30px_0_60px_-20px_rgb(2_30_78/0.4)]"
      >
        <header className="flex items-center justify-between border-b border-line px-6 py-5">
          <h2 id="cart-title" className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
            <ShoppingBag className="size-5 text-brand" aria-hidden />
            Your cart
            <span className="text-base font-normal text-ink-muted">({cart.count})</span>
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            className="flex size-10 items-center justify-center rounded-full text-ink hover:bg-ice"
            aria-label="Close cart"
          >
            <X className="size-5" aria-hidden />
          </button>
        </header>

        {cart.count === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
            <span className="icon-3d flex size-16 items-center justify-center rounded-2xl" aria-hidden>
              <ShoppingBag className="size-7" />
            </span>
            <p className="font-display text-lg font-semibold text-ink">Your cart is empty</p>
            <p className="text-sm text-ink-muted">Add a test series or a package to see it here.</p>
            <Link href="/test-series" onClick={close} className={buttonClasses("primary", "md")}>
              Browse test series
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-6">
              {cart.items.map((item) => (
                <li key={item.slug} className="flex items-start gap-4 py-5">
                  <span className="icon-3d mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-xl" aria-hidden>
                    <Layers className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/test-series/${item.slug}`}
                      onClick={close}
                      className="font-semibold leading-snug text-ink hover:text-brand hover:underline"
                    >
                      {item.title}
                    </Link>
                    <p className="mt-0.5 text-sm text-ink-muted">{item.testsCount} mock tests</p>
                    {item.kind === "bundle" && ownedTitles(item.covers).length > 0 && (
                      <p className="mt-1.5 rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-900 ring-1 ring-inset ring-amber-200">
                        You already have {ownedTitles(item.covers).join(", ")}. This package includes it again at the same price.
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="font-display font-semibold text-ink tabular-nums">{formatInr(item.priceInr)}</span>
                    <button
                      type="button"
                      onClick={() => cart.remove(item.slug)}
                      className="flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-ink-muted hover:bg-ice hover:text-ink"
                    >
                      <Trash2 className="size-3.5" aria-hidden />
                      Remove<span className="sr-only"> {item.title}</span>
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <footer className="border-t border-line bg-surface-2 px-6 py-5">
              <dl className="flex items-baseline justify-between">
                <dt className="text-ink-muted">Total</dt>
                <dd className="font-display text-2xl font-semibold text-ink tabular-nums">{formatInr(cart.totalInr)}</dd>
              </dl>
              {user ? (
                <Button
                  size="lg"
                  className="mt-4 w-full"
                  disabled={busy}
                  onClick={() => checkout.pay(cart.items.map((i) => i.slug))}
                  data-testid="cart-pay"
                >
                  {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Lock className="size-4" aria-hidden />}
                  {checkout.stage === "confirming" ? "Confirming payment…" : busy ? "Opening payment…" : `Pay ${formatInr(cart.totalInr)}`}
                </Button>
              ) : (
                <Link href={loginHref} onClick={close} className={buttonClasses("primary", "lg", "mt-4 w-full")}>
                  Log in to check out
                </Link>
              )}
              {checkout.error && (
                <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-inset ring-red-200">
                  {checkout.error}
                </p>
              )}
              <p className="mt-3 flex items-start gap-1.5 text-xs text-ink-muted">
                <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                Secure payment by Razorpay: UPI, cards, net banking and wallets. Your tests unlock right after payment.
              </p>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}
