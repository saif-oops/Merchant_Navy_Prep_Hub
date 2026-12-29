/** Payment data shared by the API routes, the cart and the dashboard. */

export type OrderStatus = "created" | "paid" | "failed" | "refunded";

/** What the browser needs to take the student to the payment gateway for one order. */
export type CheckoutOrder = RazorpayCheckout | InstamojoCheckout;

/** Instamojo: the browser simply goes to Instamojo's payment page. */
export interface InstamojoCheckout {
  provider: "instamojo";
  paymentUrl: string;
  amountPaise: number;
  items: { slug: string; title: string; priceInr: number }[];
  testMode: boolean;
}

/** Razorpay Standard Checkout (kept for when Razorpay is switched back on). */
export interface RazorpayCheckout {
  provider: "razorpay";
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
