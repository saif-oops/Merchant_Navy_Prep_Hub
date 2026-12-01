import type { Metadata } from "next";
import { Book3D } from "@/components/books/Book3D";
import { BooksShowcase } from "@/components/books/BooksShowcase";
import { Container, Notice, Pill, SectionIntro } from "@/components/ui/primitives";
import { getPlannedBooks } from "@/lib/data";

export const metadata: Metadata = {
  title: "Books",
  description:
    "Printed Merchant Navy preparation books are coming soon, for everyone. Till then, go through our study materials.",
};

export default async function BooksPage() {
  const books = await getPlannedBooks();
  return (
    <>
      <div className="pt-24">
        <BooksShowcase books={books} headingLevel="h1" showBooksLink={false} />
      </div>

      <section aria-labelledby="planned-title" className="py-20">
        <Container>
          <SectionIntro
            id="planned-title"
            title="Books we are preparing"
            text="Titles may change before release. Prices and ordering will appear here when each book is ready."
            align="left"
          />
          <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {books.map((book, i) => (
              <li key={book.slug} className="glass lift flex flex-col items-center rounded-3xl p-6 text-center">
                <Book3D book={book} tilt={i % 2 ? 18 : -18} className="w-[62%] text-[12px]" />
                <h3 className="mt-6 font-display text-lg font-semibold text-ink">{book.title}</h3>
                <Pill tone="dashed" className="mt-2">
                  Coming soon
                </Pill>
              </li>
            ))}
          </ul>
          <div className="mt-12">
            <Notice title="Till then, go through our study materials">
              <p>Our mock test series for IMU-CET and six sponsorship companies are available in Study Material.</p>
            </Notice>
          </div>
        </Container>
      </section>
    </>
  );
}
