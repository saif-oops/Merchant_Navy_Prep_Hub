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
 * - Not bought: "Unlock Now" adds it to the cart (visitors log in first).
 * - Bought (on its own or inside a package): "Attempt Now".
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
  const parent = cart.coveredBy(slug);
  const inCart = cart.has(slug);

  // Bought already, on its own or inside a package: the student can attempt it.
  const product = cart.catalogue.find((p) => p.slug === slug);
  const bought = user?.purchases ?? [];
  const owned =
    bought.includes(slug) ||
    (!!product &&
      cart.catalogue.some((p) => bought.includes(p.slug) && product.covers.every((c) => p.covers.includes(c))));

  if (owned) {
    return (
      <div className={cn("w-full", className)}>
        <Button
          variant={variant === "white" ? "white" : "navy"}
          size={size}
          className="w-full"
          onClick={() => setMessage("Your tests open at launch.")}
        >
          <Play className="size-4" aria-hidden />
          Attempt Now
        </Button>
        <p className={cn("mt-2 text-center text-sm empty:hidden", variant === "white" ? "text-white/85" : "text-ink-muted")} aria-live="polite">
          {message}
        </p>
      </div>
    );
  }

  if (inCart || parent) {
    return (
      <div className={cn("w-full", className)}>
        <Button variant={variant === "white" ? "white" : "navy"} size={size} className="w-full" onClick={cart.open}>
          <Check className="size-4" aria-hidden />
          {inCart ? "In cart · view cart" : `Included in ${parent!.title}`}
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
          const result = cart.add(slug);
          setMessage(result.message);
          if (result.added) cart.open();
        }}
      >
        <Unlock className="size-4" aria-hidden />
        Unlock Now
      </Button>
      <p className="sr-only" aria-live="polite">
        {message}
      </p>
    </div>
  );
}
