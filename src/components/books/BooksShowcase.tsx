import { ArrowRight, BookOpen, Layers, PackageCheck } from "lucide-react";
import { IconTile } from "@/components/cards/cards";
import { ButtonLink } from "@/components/ui/Button";
import { Container, Pill } from "@/components/ui/primitives";
import type { PlannedBook } from "@/lib/types";
import { Book3D } from "./Book3D";

const points = [
  { icon: BookOpen, text: "Printed books for IMU-CET and sponsorship preparation" },
  { icon: Layers, text: "Made to work alongside our study material" },
  { icon: PackageCheck, text: "Available to order on this website once launched" },
];

/** Homepage and Books-page feature: planned printed books shown as 3D covers. */
export function BooksShowcase({
  books,
  headingLevel = "h2",
  showBooksLink = true,
}: {
  books: PlannedBook[];
  headingLevel?: "h1" | "h2";
  showBooksLink?: boolean;
}) {
  const Heading = headingLevel;
  const stack = books.slice(0, 3);

  return (
    <section aria-labelledby="books-title" className="bg-mesh relative overflow-hidden py-14 sm:py-20">
      <div className="bg-chart-grid absolute inset-0" aria-hidden />
      <Container className="relative grid items-center gap-14 lg:grid-cols-[1fr_1.05fr]">
        <div>
          <Pill tone="solid">Coming soon</Pill>
          <Heading id="books-title" className="mt-4 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
            Our books are on the way
          </Heading>
          <p className="mt-4 max-w-xl text-base text-ink-muted sm:text-lg">
            Printed Merchant Navy preparation books will be available here for everyone. Till then, go through our study
            materials.
          </p>
          <ul className="mt-7 space-y-3">
            {points.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-ink">
                <IconTile icon={<Icon className="size-5" />} className="size-10 rounded-xl" />
                {text}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/study-material" size="lg">
              Go to study material <ArrowRight className="size-4" aria-hidden />
            </ButtonLink>
            {showBooksLink && (
              <ButtonLink href="/books" variant="glass" size="lg">
                About our books
              </ButtonLink>
            )}
          </div>
        </div>

        {/* Three overlapping 3D book covers */}
        <div className="relative mx-auto h-[360px] w-full max-w-[520px] sm:h-[440px]">
          <div className="absolute top-[12%] left-1/2 -translate-x-1/2" aria-hidden>
            <div className="orb animate-float-slow size-64 rounded-full opacity-25 blur-[2px] sm:size-80" />
          </div>
          {stack[1] && (
            <Book3D book={stack[1]} tilt={22} className="animate-float absolute top-[14%] left-0 w-[33%] text-[11px] [animation-delay:-3s] sm:text-[13px]" />
          )}
          {stack[2] && (
            <Book3D book={stack[2]} tilt={-26} className="animate-float absolute top-[18%] right-0 w-[33%] text-[11px] [animation-delay:-5s] sm:text-[13px]" />
          )}
          {stack[0] && (
            <Book3D book={stack[0]} tilt={-10} className="animate-float absolute top-[2%] left-[31%] z-10 w-[38%] text-[13px] sm:text-[15px]" />
          )}
          <div className="absolute inset-x-[10%] bottom-[4%] h-8 rounded-[50%] bg-navy/20 blur-xl" aria-hidden />
        </div>
      </Container>
    </section>
  );
}
