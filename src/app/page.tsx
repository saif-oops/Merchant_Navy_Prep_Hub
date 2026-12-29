import { BooksShowcase } from "@/components/books/BooksShowcase";
import { FreeTestCard, PostCard, UpdateCard } from "@/components/cards/cards";
import { Bento, ExamMarquee, Hero, Packages, Routes } from "@/components/home/HomeSections";
import { VideoSection } from "@/components/home/VideoSection";
import { Container, SectionIntro } from "@/components/ui/primitives";
import {
  getBundles,
  getCourses,
  getExamBrands,
  getFreeTests,
  getPlannedBooks,
  getPosts,
  getProducts,
  getSingleSeries,
  getUpdates,
  getVideos,
} from "@/lib/data";

/**
 * Homepage: hero with "Start free mock test" first, then highlights, exams covered, test series
 * packages, the book (launching soon), free mock tests, videos, courses, updates and guides.
 */
export default async function HomePage() {
  const [freeTests, bundles, singles, products, updates, posts, courses, brands, videos, books] = await Promise.all([
    getFreeTests(),
    getBundles(),
    getSingleSeries(),
    getProducts(),
    getUpdates(),
    getPosts(),
    getCourses(),
    getExamBrands(),
    getVideos(),
    getPlannedBooks(),
  ]);

  const complete = bundles.reduce((a, b) => (b.testsCount > a.testsCount ? b : a));

  return (
    <>
      <Hero complete={complete} firstFreeTest={freeTests[0]} packageCount={products.length} firstBook={books[0]} />
      <Bento
        updates={updates.map(({ slug, title, category }) => ({ slug, title, category }))}
        book={books[0]}
      />
      <ExamMarquee brands={brands} />

      <Packages bundles={bundles} singles={singles} />

      <div className="pt-14 sm:pt-20">
        <BooksShowcase book={books[0]} />
      </div>

      <section aria-labelledby="free-title" className="py-14 sm:py-20">
        <Container>
          <SectionIntro
            id="free-title"
            title="Try our study material free"
            text="Register once to take two free IMU-CET mock tests and one free Anglo-Eastern mock test, with worked solutions."
          />
          <div className="grid gap-4 md:grid-cols-3">
            {freeTests.map((test) => (
              <FreeTestCard key={test.slug} test={test} />
            ))}
          </div>
        </Container>
      </section>

      <VideoSection videos={videos} />

      <Routes courses={courses} />

      <section aria-labelledby="updates-title" className="pb-14 sm:pb-20">
        <Container>
          <SectionIntro
            id="updates-title"
            title="Admission news, checked against the official source"
            align="left"
            action={{ label: "All updates", href: "/updates" }}
          />
          <div className="grid gap-4 md:grid-cols-2">
            {updates.slice(0, 4).map((update) => (
              <UpdateCard key={update.slug} update={update} />
            ))}
          </div>
        </Container>
      </section>

      <section aria-labelledby="blog-title" className="pb-14 sm:pb-20">
        <Container>
          <SectionIntro
            id="blog-title"
            title="Guides for students and parents"
            align="left"
            action={{ label: "All articles", href: "/blog" }}
          />
          <div className="grid gap-4 md:grid-cols-3">
            {posts.slice(0, 3).map((post) => (
              <PostCard key={post.slug} post={post} />
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}
