import { ArrowRight, BadgeCheck, ClipboardList, GraduationCap } from "lucide-react";
import { IconTile } from "@/components/cards/cards";
import { ButtonLink } from "@/components/ui/Button";
import { Container, Pill } from "@/components/ui/primitives";
import type { PlannedBook } from "@/lib/types";
import { BookCover } from "./BookCover";

const highlightIcons = [ClipboardList, GraduationCap, BadgeCheck];

/** Homepage and Books-page feature: our one printed book, launching soon. */
export function BooksShowcase({
  book,
  headingLevel = "h2",
  showBooksLink = true,
}: {
  book: PlannedBook;
  headingLevel?: "h1" | "h2";
  showBooksLink?: boolean;
}) {
  const Heading = headingLevel;

  return (
    <section aria-labelledby="books-title" className="bg-mesh relative overflow-hidden py-14 sm:py-20">
      <div className="bg-chart-grid absolute inset-0" aria-hidden />
      <Container className="relative grid items-center gap-14 lg:grid-cols-[1fr_1.05fr]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Pill tone="solid">Launching soon</Pill>
            <Pill tone="outline">{book.edition}</Pill>
          </div>
          <Heading id="books-title" className="mt-4 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
            {book.title}
          </Heading>
          <p className="mt-4 max-w-xl text-base text-ink-muted sm:text-lg">
            {book.summary} It will be available to order on this website for everyone. Till then, go through our study
            materials.
          </p>
          <ul className="mt-7 space-y-3">
            {book.highlights.map((text, i) => {
              const Icon = highlightIcons[i % highlightIcons.length];
              return (
                <li key={text} className="flex items-center gap-3 text-ink">
                  <IconTile icon={<Icon className="size-5" />} className="size-10 rounded-xl" />
                  {text}
                </li>
              );
            })}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/study-material" size="lg">
              Go to study material <ArrowRight className="size-4" aria-hidden />
            </ButtonLink>
            {showBooksLink && (
              <ButtonLink href="/books" variant="glass" size="lg">
                About the book
              </ButtonLink>
            )}
          </div>
        </div>

        {/* The book, floating over a soft glossy orb */}
        <div className="relative mx-auto w-full max-w-[460px]">
          <div className="absolute inset-[8%] flex items-center justify-center" aria-hidden>
            <div className="orb animate-float-slow aspect-square w-full rounded-full opacity-25 blur-[2px]" />
          </div>
          <BookCover
            book={book}
            priority={headingLevel === "h1"}
            floating
            className="relative mx-auto w-[78%]"
          />
        </div>
      </Container>
    </section>
  );
}
