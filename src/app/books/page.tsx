import type { Metadata } from "next";
import { BooksShowcase } from "@/components/books/BooksShowcase";
import { Container, Notice } from "@/components/ui/primitives";
import { getPlannedBooks } from "@/lib/data";

export const metadata: Metadata = {
  title: "Books",
  description:
    "Gateway to IMUCET Exam (Edition 1), our printed IMU-CET preparation book based on the latest exam pattern, is launching soon. Till then, go through our study materials.",
};

export default async function BooksPage() {
  const [book] = await getPlannedBooks();
  return (
    <>
      <div className="pt-24">
        <BooksShowcase book={book} headingLevel="h1" showBooksLink={false} />
      </div>

      <section aria-label="Before the book launches" className="pb-20">
        <Container>
          <Notice title="Till then, go through our study materials">
            <p>
              The price and ordering will appear here when the book launches. Our mock test series for IMU-CET and six
              sponsorship companies are available in Study Material.
            </p>
          </Notice>
        </Container>
      </section>
    </>
  );
}
