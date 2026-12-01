"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, LogIn, ShoppingBag } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useLoginHref } from "@/components/auth/useLoginHref";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/format";
import { useCart } from "./CartProvider";

/** Adds a test series or package to the cart, then offers to open the cart. */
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
        {user ? <ShoppingBag className="size-4" aria-hidden /> : <LogIn className="size-4" aria-hidden />}
        {user ? "Add to cart" : "Log in to buy"}
      </Button>
      <p className="sr-only" aria-live="polite">
        {message}
      </p>
    </div>
  );
}
