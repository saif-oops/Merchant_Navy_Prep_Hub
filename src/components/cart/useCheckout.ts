"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import type { StudentProfile } from "@/lib/auth";
import type { CheckoutOrder } from "@/lib/payment-types";

const SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";

interface RazorpaySuccess {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}
interface RazorpayInstance {
  open: () => void;
  on: (event: "payment.failed", cb: (r: { error?: { description?: string } }) => void) => void;
}
type RazorpayCtor = new (options: Record<string, unknown>) => RazorpayInstance;

let scriptPromise: Promise<RazorpayCtor> | null = null;

/** Load Razorpay's checkout.js once, on first use. */
function loadRazorpay(): Promise<RazorpayCtor> {
  const w = window as unknown as { Razorpay?: RazorpayCtor };
  if (w.Razorpay) return Promise.resolve(w.Razorpay);
  scriptPromise ??= new Promise<RazorpayCtor>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => (w.Razorpay ? resolve(w.Razorpay) : reject(new Error("Razorpay did not load.")));
    s.onerror = () => reject(new Error("Razorpay did not load."));
    document.body.appendChild(s);
  }).catch((err) => {
    scriptPromise = null;
    throw err;
  });
  return scriptPromise;
}

async function postJson<T>(url: string, body: unknown): Promise<{ value?: T; error?: string }> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const out = (await res.json().catch(() => ({}))) as { value?: T; error?: string };
    return res.ok && out.value ? { value: out.value } : { error: out.error ?? "Something went wrong. Please try again." };
  } catch {
    return { error: "Could not connect. Check your internet and try again." };
  }
}

export type CheckoutStage = "idle" | "starting" | "paying" | "confirming";

/**
 * Checkout for the cart. The server prices the cart and opens an order with the active gateway:
 * - Instamojo: the browser goes to Instamojo's payment page; Instamojo sends the student back to
 *   /api/payments/instamojo/return, where the server checks the payment and unlocks the products.
 * - Razorpay: Standard Checkout opens here; the server checks the signature and unlocks the products.
 */
export function useCheckout({ onPaid }: { onPaid: () => void }) {
  const { signIn } = useAuth();
  const router = useRouter();
  const [stage, setStage] = useState<CheckoutStage>("idle");
  const [error, setError] = useState<string | null>(null);

  // Back from Instamojo's page: the browser may restore this page as it was ("Opening payment…"), so reset it.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setStage("idle");
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const pay = useCallback(
    async (slugs: string[]) => {
      setError(null);
      setStage("starting");
      const order = await postJson<CheckoutOrder>("/api/payments/order", { slugs });
      if (!order.value) {
        setStage("idle");
        return setError(order.error ?? "Could not start the payment.");
      }
      const o = order.value;
      if (o.provider === "instamojo") {
        // Leave the site for Instamojo's secure page; the cart is cleared once the order is paid.
        setStage("paying");
        window.location.assign(o.paymentUrl);
        return;
      }
      const Razorpay = await loadRazorpay().catch(() => null);
      if (!Razorpay) {
        setStage("idle");
        return setError("The payment window could not load. Check your internet or turn off any ad blocker, then try again.");
      }
      const rzp = new Razorpay({
        key: o.keyId,
        order_id: o.razorpayOrderId,
        amount: o.amountPaise,
        currency: o.currency,
        name: "Merchant Navy Prep Hub",
        description: o.items.map((i) => i.title).join(", ").slice(0, 250),
        image: `${window.location.origin}/icon.png`,
        prefill: o.prefill,
        theme: { color: "#0A4FA3" },
        modal: {
          ondismiss: () => {
            setStage((s) => (s === "paying" ? "idle" : s));
            setError((e) => e ?? "Payment cancelled. Nothing was charged.");
          },
        },
        handler: async (r: RazorpaySuccess) => {
          setStage("confirming");
          const done = await postJson<StudentProfile>("/api/payments/verify", r);
          setStage("idle");
          if (!done.value) return setError(`${done.error ?? "We could not confirm the payment."} Payment ID: ${r.razorpay_payment_id}`);
          signIn(done.value);
          onPaid();
          router.push("/dashboard?paid=1");
        },
      });
      rzp.on("payment.failed", (r) => {
        setError(`Payment failed: ${r.error?.description ?? "please try again"}. You can try again or use another method.`);
      });
      setStage("paying");
      rzp.open();
    },
    [onPaid, router, signIn],
  );

  return { pay, stage, error, clearError: () => setError(null) };
}
