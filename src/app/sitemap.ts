import type { MetadataRoute } from "next";
import { getPosts, getCompanies, getCourses, getProducts, getUpdates } from "@/lib/data";
import { site } from "@/lib/site";

/** Public pages for search engines. Sample articles are left out until real ones replace them. */
const STATIC_PATHS = [
  "/",
  "/study-material",
  "/test-series",
  "/mock-tests",
  "/books",
  "/updates",
  "/guidance",
  "/blog",
  "/exams/imu-cet",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
  "/refund-policy",
  "/shipping-policy",
  "/disclaimer",
  "/grievance",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, companies, courses, updates, posts] = await Promise.all([
    getProducts(),
    getCompanies(),
    getCourses(),
    getUpdates(),
    getPosts(),
  ]);
  const paths = [
    ...STATIC_PATHS,
    ...products.map((p) => `/test-series/${p.slug}`),
    ...companies.map((c) => `/sponsorship/${c.slug}`),
    ...courses.map((c) => `/courses/${c.slug}`),
    ...updates.filter((u) => u.status !== "sample").map((u) => `/updates/${u.slug}`),
    ...posts.filter((p) => p.status !== "sample").map((p) => `/blog/${p.slug}`),
  ];
  return paths.map((path) => ({ url: new URL(path, site.url).toString() }));
}
