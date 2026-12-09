"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Play, Unlock } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useLoginHref } from "@/components/auth/useLoginHref";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/format";
import { useCart } from "./CartProvider";

/**
 * Paid test series button.
 * - Bought (on its own or inside a package): "Attempt Now" opens the dashboard, where its tests are listed.
 * - Not bought: "Unlock Now". It adds the series to the cart (visitors log in first); if a package in the
 *   cart already contains it, it opens the cart instead and a small line says which package.
 * - This exact product in the cart: "In cart · view cart".
 */
export function AddToCartButton({
  slug,
  variant = "primary",
  size = "lg",
  className,
}: {
  slug: string;
  variant?: "primary" | "white" | "navy";
  size?: "md" | "lg";
  className?: string;
}) {
  const cart = useCart();
  const { user } = useAuth();
  const router = useRouter();
  const loginHref = useLoginHref();
  const [message, setMessage] = useState<string | null>(null);
  const product = cart.catalogue.find((p) => p.slug === slug);
  const bought = user?.purchases ?? [];
  const ownedSeries = new Set(bought.flatMap((s) => cart.catalogue.find((p) => p.slug === s)?.covers ?? []));
  const owned = !!product && product.covers.length > 0 && product.covers.every((c) => ownedSeries.has(c));
  const inCart = cart.has(slug);
  const parent = inCart ? null : cart.coveredBy(slug);
  const note = cn("mt-2 text-center text-xs", variant === "white" ? "text-white/85" : "text-ink-muted");

  if (owned) {
    return (
      <div className={cn("w-full", className)}>
        <Button variant={variant === "white" ? "white" : "navy"} size={size} className="w-full" onClick={() => router.push("/dashboard?tab=tests")}>
          <Play className="size-4" aria-hidden />
          Attempt Now
        </Button>
        <p className={note}>You have this series. Its tests are on your dashboard.</p>
      </div>
    );
  }

  if (inCart) {
    return (
      <div className={cn("w-full", className)}>
        <Button variant={variant === "white" ? "white" : "navy"} size={size} className="w-full" onClick={cart.open}>
          <Check className="size-4" aria-hidden />
          In cart · view cart
        </Button>
      </div>
    );
  }

  return (
    <div className={cn("w-full", className)}>
      <Button
        variant={variant}
        size={size}
        className="w-full"
        onClick={() => {
          // Buying needs an account: send visitors to log in, then back here.
          if (!user) return router.push(loginHref);
          // Already coming with a package in the cart: show the cart rather than adding it twice.
          if (parent) return cart.open();
          const result = cart.add(slug);
          setMessage(result.message);
          if (result.added) cart.open();
        }}
      >
        <Unlock className="size-4" aria-hidden />
        Unlock Now
      </Button>
      {parent ? (
        <p className={note}>Already in your cart with {parent.title}.</p>
      ) : (
        <p className="sr-only" aria-live="polite">
          {message}
        </p>
      )}
    </div>
  );
}
