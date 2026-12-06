import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { planCart } from "@/lib/cart-plan";
import type { CartProduct } from "@/lib/types";
import { checkoutSignatureValid, webhookSignatureValid } from "../razorpay";

const series = (slug: string, priceInr: number): CartProduct => ({ slug, title: slug, priceInr, testsCount: 5, kind: "test-series", covers: [slug] });
const catalogue: CartProduct[] = [
  series("a", 555),
  series("b", 444),
  series("imu", 888),
  { slug: "ab", title: "ab", priceInr: 800, testsCount: 10, kind: "bundle", covers: ["a", "b"] },
];

describe("planCart", () => {
  it("prices from the catalogue in paise", () => {
    const plan = planCart(["a", "imu"], catalogue, []);
    expect(plan).toEqual({ ok: true, items: [{ slug: "a", title: "a", priceInr: 555 }, { slug: "imu", title: "imu", priceInr: 888 }], amountPaise: 144300 });
  });
  it("refuses unknown products and junk", () => {
    expect(planCart(["zzz"], catalogue, []).ok).toBe(false);
    expect(planCart([{ slug: "a", priceInr: 1 }], catalogue, []).ok).toBe(false);
    expect(planCart("a", catalogue, []).ok).toBe(false);
    expect(planCart([], catalogue, []).ok).toBe(false);
  });
  it("does not charge a series twice when its package is also in the cart", () => {
    const plan = planCart(["a", "ab", "a"], catalogue, []);
    expect(plan.ok && plan.items.map((i) => i.slug)).toEqual(["ab"]);
    expect(plan.ok && plan.amountPaise).toBe(80000);
  });
  it("refuses what the student already owns, directly or through a package", () => {
    expect(planCart(["a"], catalogue, ["a"]).ok).toBe(false);
    expect(planCart(["b"], catalogue, ["ab"]).ok).toBe(false);
    expect(planCart(["ab"], catalogue, ["a"]).ok).toBe(true);
  });
});

describe("Razorpay signatures", () => {
  const secret = "test_secret";
  it("checks the checkout signature (order_id|payment_id)", () => {
    const good = createHmac("sha256", secret).update("order_1|pay_1").digest("hex");
    expect(checkoutSignatureValid("order_1", "pay_1", good, secret)).toBe(true);
    expect(checkoutSignatureValid("order_1", "pay_2", good, secret)).toBe(false);
    expect(checkoutSignatureValid("order_1", "pay_1", good.slice(0, -2), secret)).toBe(false);
    expect(checkoutSignatureValid("order_1", "pay_1", "zz", secret)).toBe(false);
  });
  it("checks the webhook signature over the raw body", () => {
    const body = '{"event":"payment.captured"}';
    const good = createHmac("sha256", secret).update(body).digest("hex");
    expect(webhookSignatureValid(body, good, secret)).toBe(true);
    expect(webhookSignatureValid(body + " ", good, secret)).toBe(false);
  });
});
