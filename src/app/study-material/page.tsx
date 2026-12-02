import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, BookOpen, ClipboardCheck, Layers } from "lucide-react";
import { IconTile } from "@/components/cards/cards";
import { Container, PageHero, Pill, panel } from "@/components/ui/primitives";
import { getFreeTests, getPlannedBooks, getProducts } from "@/lib/data";
import { cn, formatInr } from "@/lib/format";

export const metadata: Metadata = {
  title: "Study Material",
  description:
    "Everything to prepare for IMU-CET and sponsorship selection: paid test series, free mock tests and our printed IMU-CET book (launching soon).",
};

/** Overview of all study material. Each area has its own page, so nothing is repeated here. */
export default async function StudyMaterialPage() {
  const [products, freeTests, books] = await Promise.all([getProducts(), getFreeTests(), getPlannedBooks()]);
  const from = Math.min(...products.map((p) => p.priceInr));

  const areas = [
    {
      href: "/test-series",
      icon: Layers,
      title: "Test series",
      text: "Full mock test series for IMU-CET and six sponsorship companies, with worked solutions.",
      meta: `${products.length} packages · from ${formatInr(from)}`,
      status: null,
    },
    {
      href: "/mock-tests",
      icon: ClipboardCheck,
      title: "Free mock tests",
      text: "Try the pattern before you buy: two IMU-CET tests and one Anglo-Eastern test.",
      meta: `${freeTests.length} tests · free with registration`,
      status: null,
    },
    {
      href: "/books",
      icon: BookOpen,
      title: "IMU-CET book",
      text: `${books[0].title}: our printed IMU-CET book, based on the latest exam pattern.`,
      meta: `${books[0].edition} · launching soon`,
      status: "Coming soon",
    },
  ];

  return (
    <>
      <PageHero
        title="Study material"
        intro="Everything you need to prepare for IMU-CET and sponsorship selection, in one place."
      />
      <Container className="py-16">
        <ul className="grid gap-5 md:grid-cols-3">
          {areas.map(({ href, icon: Icon, title, text, meta, status }) => (
            <li key={href}>
              <Link href={href} className={cn(panel, "lift sheen group flex h-full flex-col justify-between gap-8 p-7")}>
                <div>
                  <div className="flex items-start justify-between">
                    <IconTile icon={<Icon className="size-6" />} className="size-14 rounded-2xl" />
                    <ArrowUpRight
                      className="size-5 text-brand transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </div>
                  <h2 className="mt-6 flex flex-wrap items-center gap-2 font-display text-2xl font-semibold text-ink">
                    {title}
                    {status && <Pill tone="dashed">{status}</Pill>}
                  </h2>
                  <p className="mt-2 text-ink-muted">{text}</p>
                </div>
                <p className="text-sm font-semibold text-brand">{meta}</p>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </>
  );
}
