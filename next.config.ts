import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";

/**
 * Everything the site loads comes from its own address, except Cloudflare Turnstile. KaTeX and the page styles need inline styles;
 * Next.js writes inline scripts, and pages are prerendered (Cache Components), so script nonces are not used.
 * `next dev` also needs eval for fast refresh.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://checkout.razorpay.com${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.razorpay.com",
  "font-src 'self' data:",
  "connect-src 'self' https://challenges.cloudflare.com https://*.razorpay.com",
  // Cloudflare Turnstile (security check on Register and Forgot password) runs in a frame.
  "frame-src https://challenges.cloudflare.com https://api.razorpay.com https://checkout.razorpay.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  async headers() {
    const common = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      // Full screen stays allowed for the test screen; nothing else is needed.
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self \"https://api.razorpay.com\" \"https://checkout.razorpay.com\"), usb=()" },
      // No other site may show our pages in a frame (clickjacking, screen-capturing the tests).
      { key: "X-Frame-Options", value: "DENY" },
      // Browsers use HTTPS only for this site from now on (ignored over plain http, e.g. localhost).
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
    ];
    return [
      { source: "/:path*", headers: common },
      // Pages get the full policy; the test-media route sets its own, stricter one.
      { source: "/((?!api/test-media/).*)", headers: [{ key: "Content-Security-Policy", value: contentSecurityPolicy }] },
    ];
  },
  // Product pages moved from /study-material/<slug> to /test-series/<slug>.
  async redirects() {
    return [{ source: "/study-material/:slug", destination: "/test-series/:slug", permanent: true }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
