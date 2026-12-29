import { ObjectId } from "mongodb";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sameSlugs, slugsToRevoke } from "@/lib/cart-plan";
import type { CartProduct } from "@/lib/types";

// orders.ts and admin-panels.ts read the database and the catalogue; both are replaced here.
const fakeOrders: Record<string, unknown>[] = [];
const insertOne = vi.fn();
vi.mock("../db", () => ({
  getDb: async () => ({
    orders: {
      find: () => ({ sort: () => ({ limit: () => ({ toArray: async () => fakeOrders }) }) }),
      insertOne,
      updateOne: vi.fn(),
    },
  }),
}));
const catalogue: CartProduct[] = [
  { slug: "a", title: "A", priceInr: 555, testsCount: 5, kind: "test-series", covers: ["a"] },
  { slug: "b", title: "B", priceInr: 444, testsCount: 5, kind: "test-series", covers: ["b"] },
];
vi.mock("@/lib/data", () => ({ getCartCatalogue: async () => catalogue }));
const createPaymentRequest = vi.fn();
vi.mock("../instamojo", async (orig) => ({ ...(await orig<typeof import("../instamojo")>()), createPaymentRequest: (...a: unknown[]) => createPaymentRequest(...a) }));

describe("refund: which products to take away", () => {
  it("removes the refunded order's products", () => {
    expect(slugsToRevoke([{ slug: "a" }, { slug: "b" }], [])).toEqual(["a", "b"]);
  });
  it("keeps a product the student also has through another paid order", () => {
    expect(slugsToRevoke([{ slug: "ab" }, { slug: "a" }], [{ items: [{ slug: "a" }] }])).toEqual(["ab"]);
    expect(slugsToRevoke([{ slug: "a" }], [{ items: [{ slug: "b" }] }, { items: [{ slug: "a" }] }])).toEqual([]);
  });
});

describe("sameSlugs", () => {
  it("ignores order and repeats", () => {
    expect(sameSlugs([{ slug: "a" }, { slug: "b" }], [{ slug: "b" }, { slug: "a" }, { slug: "a" }])).toBe(true);
    expect(sameSlugs([{ slug: "a" }], [{ slug: "a" }, { slug: "b" }])).toBe(false);
  });
});

describe("startOrder reuses a young unpaid order for the same cart", () => {
  const env = { ...process.env };
  const student = { _id: new ObjectId(), name: "S", phone: "9876543210", email: "s@example.com", purchases: [] as string[] };
  beforeEach(() => {
    process.env.INSTAMOJO_API_KEY = "test_key";
    process.env.INSTAMOJO_AUTH_TOKEN = "test_token";
    delete process.env.PAYMENT_PROVIDER;
    delete process.env.SITE_MODE;
    fakeOrders.length = 0;
    insertOne.mockReset();
    createPaymentRequest.mockReset();
  });
  afterEach(() => {
    process.env = { ...env };
  });

  it("returns the stored Instamojo page instead of making a second payment request", async () => {
    const { startOrder } = await import("../orders");
    fakeOrders.push({
      _id: new ObjectId(),
      studentId: student._id,
      source: "instamojo",
      status: "created",
      testMode: true,
      items: [{ slug: "b", title: "B", priceInr: 444 }, { slug: "a", title: "A", priceInr: 555 }],
      amountPaise: 99900,
      instamojoLongUrl: "https://test.instamojo.com/@x/abc",
      createdAt: new Date(),
    });
    const r = await startOrder(student as never, ["a", "b"], "http://localhost:3000");
    expect(r.ok && r.value.provider === "instamojo" && r.value.paymentUrl).toBe("https://test.instamojo.com/@x/abc");
    expect(createPaymentRequest).not.toHaveBeenCalled();
    expect(insertOne).not.toHaveBeenCalled();
  });

  it("does not reuse an order for a different cart", async () => {
    const { startOrder } = await import("../orders");
    fakeOrders.push({ source: "instamojo", status: "created", testMode: true, items: [{ slug: "a" }], amountPaise: 55500, instamojoLongUrl: "https://x", createdAt: new Date() });
    insertOne.mockResolvedValue({ insertedId: new ObjectId() });
    createPaymentRequest.mockRejectedValue(new Error("offline"));
    const r = await startOrder(student as never, ["a", "b"], "http://localhost:3000");
    expect(insertOne).toHaveBeenCalledTimes(1); // order saved before the gateway call
    expect(r.ok).toBe(false);
  });

  it("refuses to start on the live site without a public site address", async () => {
    const { startOrder } = await import("../orders");
    process.env.SITE_MODE = "live";
    process.env.INSTAMOJO_MODE = "live";
    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const r = await startOrder(student as never, ["a"], "https://evil.example");
    expect(r.ok).toBe(false);
    expect(insertOne).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe("students CSV", () => {
  it("writes the phone without the formula-guard apostrophe, but still guards other cells", async () => {
    const { csvCell, csvPhone } = await import("../admin-panels");
    expect(csvCell(csvPhone("9876543210"))).toBe("919876543210");
    expect(csvCell("+91 9876543210")).toBe("'+91 9876543210");
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
  });
});
