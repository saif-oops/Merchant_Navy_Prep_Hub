import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { CartProvider } from "@/components/cart/CartProvider";
import { ScrollReveal } from "@/components/layout/ScrollReveal";
import { HideOnDashboards } from "@/components/layout/HideOnDashboards";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getCartCatalogue } from "@/lib/data";
import { site } from "@/lib/site";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: `${site.name} — Study material, books and guidance for Merchant Navy aspirants`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  metadataBase: new URL(site.url),
  openGraph: { siteName: site.name, locale: "en_IN", type: "website" },
  // Keep the preview build out of search results until launch.
  robots: site.mode === "preview" ? { index: false, follow: false } : undefined,
};

export const viewport = { themeColor: "#eff4f8" };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const catalogue = await getCartCatalogue();
  return (
    <html lang="en-IN" data-scroll-behavior="smooth" className={`${inter.variable} ${grotesk.variable}`}>
      <body className="flex min-h-screen flex-col">
        <a
          href="#main"
          className="sr-only z-[60] rounded-full bg-ice px-4 py-2 font-semibold text-navy focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <AuthProvider>
        <CartProvider catalogue={catalogue}>
        <HideOnDashboards>
          <SiteHeader />
        </HideOnDashboards>
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter />
        <CartDrawer />
        <ScrollReveal />
        </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
