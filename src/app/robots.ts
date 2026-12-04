import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

/** Preview builds stay out of search engines; the live site hides only private and API paths. */
export default function robots(): MetadataRoute.Robots {
  if (site.mode === "preview") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/dashboard", "/test/", "/report/", "/admin", "/login"],
    },
    sitemap: new URL("/sitemap.xml", site.url).toString(),
  };
}
