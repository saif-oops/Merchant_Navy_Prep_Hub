/**
 * Shared data shapes for Merchant Navy Prep Hub.
 *
 * These types are the contract between the frontend and the future backend.
 * Pages read data only through `src/lib/data.ts`, which returns these shapes.
 * When the backend is built, its API must return the same shapes.
 */

/** Where a piece of content stands in the editorial workflow. */
export type ContentStatus = "sample" | "draft" | "verified";

/** Status of an exam-pattern check against official sources. */
export type PatternStatus = "verification-pending" | "verified";

export interface Company {
  slug: string;
  /** Name as used on this site (descriptive use only; no affiliation). */
  name: string;
  /** Official website, filled in only after it has been confirmed. */
  officialUrl: string | null;
  /** Logo image path. Logos belong to their owners and identify the exam only. */
  logo: string | null;
}

export interface Course {
  slug: string;
  name: string;
  shortName: string;
  summary: string;
}

/** Exam pattern as given by the business owner. */
export interface ExamPattern {
  questions: number;
  minutes: number;
  totalMarks: number;
  /** e.g. "+1 for a correct answer, −0.25 for a wrong one". */
  marking: string;
  /** Subjects with their question counts; `questions` is null when the subjects are mixed through the paper. */
  sections: { name: string; questions: number | null }[];
  /** Expected cut-off in words, e.g. "120 to 130 marks (60–65%)". */
  cutoff: string | null;
}

export interface Exam {
  slug: string;
  /** Null until the pattern is known. */
  pattern: ExamPattern | null;
  name: string;
  /** Organisation that conducts the exam. */
  conductedBy: string;
  officialUrl: string | null;
  companySlug: string | null;
  patternStatus: PatternStatus;
  logo: string | null;
}

export interface FreeTest {
  slug: string;
  /** Code of the test in the mock test engine; opens /test/<testCode>. */
  testCode: string;
  title: string;
  examSlug: string;
  /** Null until the pattern is verified. */
  questions: number | null;
  durationMinutes: number | null;
  patternStatus: PatternStatus;
}

/** Free test as shown to visitors, with the exam's name and logo. */
export interface FreeTestView extends FreeTest {
  examName: string;
  logo: string | null;
}

export type ProductKind = "test-series" | "bundle";

export interface Product {
  slug: string;
  title: string;
  kind: ProductKind;
  /** Exam the series prepares for (single series only). */
  examSlug: string | null;
  testsCount: number;
  /** Selling price in whole rupees, as set by the business owner. */
  priceInr: number;
  /** For bundles: slugs of the individual products included. */
  includes: string[];
  /** Factual description lines. No unverified claims. */
  highlights: string[];
  /** Null until the business decides it. */
  validity: string | null;
  attemptsPerTest: number | null;
  /** Neutral, factual label shown on the card, if any. */
  label: string | null;
}

/** Product as shown to visitors, with figures derived by the data layer. */
export interface ProductView extends Product {
  /** For bundles: real total of the included products bought separately. */
  separateTotalInr: number | null;
  savingsInr: number | null;
  pricePerTestInr: number;
  /** Logos of the exams covered (one for a single series, several for a bundle). */
  logos: { src: string; alt: string }[];
  /** 16:9 cover image (1280×720) for a single series, if one has been made. */
  banner: { src: string; alt: string } | null;
}

export type UpdateCategory = "IMU-CET" | "Sponsorship" | "Admissions" | "News";

export interface Update {
  slug: string;
  title: string;
  category: UpdateCategory;
  summary: string;
  body: string[];
  status: ContentStatus;
  /** Official source the update was checked against. */
  sourceUrl: string | null;
  sourceLabel: string | null;
  /** ISO date (YYYY-MM-DD) the update was last checked. */
  verifiedOn: string | null;
  /** ISO date after which the update is archived. */
  validUntil: string | null;
  companySlug: string | null;
}

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  status: ContentStatus;
  author: string | null;
  /** ISO date of publication. */
  publishedOn: string | null;
  body: string[];
}

export type VideoStatus = "coming-soon" | "published";

export interface Video {
  slug: string;
  title: string;
  /** Short headline written over the thumbnail, YouTube style. */
  thumbnailText: { line: string; highlight: string };
  /** Background photo (licensed) until the real video thumbnail exists. */
  thumbnail: string;
  photoCredit: { name: string; url: string };
  status: VideoStatus;
  /** YouTube link, filled in when the video is published. */
  youtubeUrl: string | null;
  /** e.g. "12:40", filled in when published. */
  duration: string | null;
  /** Short topic labels shown under the title, e.g. ["Career guide", "For beginners"]. */
  tags: string[];
}

/** A printed book planned for the store. Not on sale yet. */
export interface PlannedBook {
  slug: string;
  title: string;
  edition: string;
  /** Exam the book prepares for. */
  exam: string;
  summary: string;
  /** Key points shown next to the cover. */
  highlights: string[];
  /** Photo of the book (background removed), with its pixel size. */
  cover: { src: string; width: number; height: number; alt: string };
}

/** What the cart needs to know about a product. */
export interface CartProduct {
  slug: string;
  title: string;
  priceInr: number;
  testsCount: number;
  kind: ProductKind;
  /** Single series contained in this product (itself for a single series). */
  covers: string[];
}
