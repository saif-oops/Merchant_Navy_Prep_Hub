/** Payment data shared by the API routes, the cart and the dashboard. */

export type OrderStatus = "created" | "paid";

/** What the browser needs to open Razorpay Checkout for one order. */
export interface CheckoutOrder {
  keyId: string;
  razorpayOrderId: string;
  amountPaise: number;
  currency: "INR";
  /** Products being bought, after dropping any the student already owns. */
  items: { slug: string; title: string; priceInr: number }[];
  testMode: boolean;
  prefill: { name: string; email: string; contact: string };
}

export interface OrderSummary {
  id: string;
  receipt: string;
  items: { slug: string; title: string; priceInr: number }[];
  amountInr: number;
  status: OrderStatus;
  createdAt: string;
  paidAt: string | null;
  testMode: boolean;
}
