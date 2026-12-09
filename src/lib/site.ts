/**
 * Site-wide settings. Values set to null are not decided yet and are not
 * shown on the site until they are filled in.
 */

export type SiteMode = "preview" | "live";

export const site = {
  name: "Merchant Navy Prep Hub",
  description:
    "Study material and mock test series for IMU-CET and Merchant Navy sponsorship exams, a printed IMU-CET book launching soon, plus admission updates and career guidance for Indian aspirants.",
  /**
   * "preview" shows a banner and asks search engines not to index the site.
   * Set NEXT_PUBLIC_SITE_MODE=live only once the backend is connected.
   */
  mode: (process.env.NEXT_PUBLIC_SITE_MODE === "live" ? "live" : "preview") as SiteMode,
  /**
   * Public address of the site, for the sitemap, robots.txt and share previews.
   * Set NEXT_PUBLIC_SITE_URL (e.g. https://www.merchantnavyprephub.com) once the domain is bought.
   */
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  copyrightYear: 2026,
  contact: {
    email: "merchantnavyprephub@gmail.com" as string | null,
    phone: null as string | null,
    whatsapp: null as string | null,
    address: null as string | null,
  },
  grievanceOfficer: null as { name: string; email: string } | null,
  /**
   * Who legally runs the site. Shown on the policy pages once filled in.
   * ownerName: the proprietor's name as on the Udyam certificate.
   * udyam: the Udyam Registration Number (UDYAM-XX-00-0000000).
   * city: courts of this city handle disputes (usually the city of the business address).
   */
  legal: {
    ownerName: null as string | null,
    businessType: "sole proprietorship",
    udyam: null as string | null,
    city: null as string | null,
  },
  social: {
    youtube: null as string | null,
    instagram: null as string | null,
    telegram: null as string | null,
  },
  disclaimer:
    "Merchant Navy Prep Hub is an independent preparation platform. It is not affiliated with the Indian Maritime University, the Directorate General of Shipping or any shipping company named on this site. Logos are trademarks of their respective owners and are shown only to identify the exam each test prepares for. Always confirm dates and eligibility on official websites.",
};

export const mailtoHref = (email: string) => `mailto:${email}`;
/** tel: link from a display number such as "+91 92351 09357". */
export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

export interface NavItem {
  label: string;
  href: string;
  note?: string;
  /** Short line shown under the label in the dropdown. */
  description?: string;
  /** Pages grouped under this item: a dropdown on desktop, indented in the phone menu. */
  children?: NavItem[];
}

export const mainNav: NavItem[] = [
  {
    label: "Study Material",
    href: "/study-material",
    children: [
      { label: "Test Series", href: "/test-series", description: "Paid mock test series and packages" },
      { label: "Free Mock Tests", href: "/mock-tests", description: "Three free tests with registration" },
    ],
  },
  { label: "Books", href: "/books", note: "Soon" },
  { label: "Updates", href: "/updates" },
  { label: "Guidance", href: "/guidance" },
];

export const footerNav: { title: string; links: NavItem[] }[] = [
  {
    title: "Study material",
    links: [
      { label: "All study material", href: "/study-material" },
      { label: "Test series", href: "/test-series" },
      { label: "Free mock tests", href: "/mock-tests" },
      { label: "Books", href: "/books" },
    ],
  },
  {
    title: "Learn",
    links: [
      { label: "Admission updates", href: "/updates" },
      { label: "Guidance", href: "/guidance" },
      { label: "Blog", href: "/blog" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About us", href: "/about" },
      { label: "Contact us", href: "/contact" },
      { label: "Grievance redressal", href: "/grievance" },
    ],
  },
  {
    title: "Policies",
    links: [
      { label: "Privacy policy", href: "/privacy" },
      { label: "Terms & conditions", href: "/terms" },
      { label: "Refund & cancellation", href: "/refund-policy" },
      { label: "Shipping & delivery", href: "/shipping-policy" },
      { label: "Disclaimer", href: "/disclaimer" },
    ],
  },
];
