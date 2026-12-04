/**
 * The real catalogue: companies, courses, exams, free tests, products (owner's names, counts and prices)
 * and planned books. Exam patterns come from ./exam-patterns.
 * Unknown values are null and shown as "to be announced".
 */
import type {
  Company,
  Course,
  Exam,
  ExamPattern,
  FreeTest,
  PatternStatus,
  Product,
  PlannedBook,
} from "./types";
import { EXAM_DEFS, markingText } from "./exam-patterns";

export const companies: Company[] = [
  { slug: "anglo-eastern", name: "Anglo-Eastern", officialUrl: "https://www.aema.edu.in/", logo: "/images/companies/anglo-eastern-mark.png" },
  { slug: "synergy", name: "Synergy", officialUrl: null, logo: "/images/companies/synergy.jpg" },
  { slug: "great-eastern", name: "Great Eastern", officialUrl: null, logo: "/images/companies/great-eastern.webp" },
  { slug: "msc", name: "MSC", officialUrl: null, logo: "/images/companies/msc.png" },
  { slug: "fleet", name: "Fleet", officialUrl: null, logo: "/images/companies/fleet.png" },
  { slug: "torm", name: "TORM", officialUrl: null, logo: "/images/companies/torm.png" },
];

export const courses: Course[] = [
  {
    slug: "dns",
    name: "Diploma in Nautical Science",
    shortName: "DNS",
    summary:
      "A pre-sea course for deck cadets. Entry is commonly through a shipping company's sponsorship selection.",
  },
  {
    slug: "bsc-nautical-science",
    name: "B.Sc. Nautical Science",
    shortName: "B.Sc. Nautical Science",
    summary: "A degree route for deck officers. Admission to IMU and affiliated institutes is through IMU-CET.",
  },
  {
    slug: "btech-marine-engineering",
    name: "B.Tech Marine Engineering",
    shortName: "B.Tech Marine Engg.",
    summary: "A degree route for marine engineers. Admission to IMU and affiliated institutes is through IMU-CET.",
  },
  {
    slug: "gp-rating",
    name: "General Purpose (GP) Rating",
    shortName: "GP Rating",
    summary: "A pre-sea course for ratings who work on deck and in the engine room.",
  },
];

/** Exam patterns for the marketing pages, from the single source in src/lib/exam-patterns.ts. */
const patterns: Record<string, ExamPattern | null> = Object.fromEntries(
  EXAM_DEFS.map(({ slug, pattern: p }) => [
    slug,
    p && {
      questions: p.questions,
      minutes: p.minutes,
      totalMarks: p.totalMarks,
      marking: markingText(p),
      sections: p.subjects.map(([name, questions]) => ({ name, questions })),
      cutoff: p.cutoff?.text ?? null,
    },
  ]),
);
const patternStatusOf = (slug: string): PatternStatus => (patterns[slug] ? "verified" : "verification-pending");

export const exams: Exam[] = [
  {
    slug: "imu-cet",
    name: "IMU-CET",
    conductedBy: "Indian Maritime University",
    officialUrl: "https://www.imu.edu.in/",
    companySlug: null,
    pattern: patterns["imu-cet"],
    patternStatus: patternStatusOf("imu-cet"),
    logo: "/images/companies/imu-cet.png",
  },
  ...companies.map<Exam>((c) => ({
    slug: c.slug,
    name: `${c.name} selection test`,
    conductedBy: c.name,
    officialUrl: c.officialUrl,
    companySlug: c.slug,
    pattern: patterns[c.slug] ?? null,
    patternStatus: patternStatusOf(c.slug),
    logo: c.logo,
  })),
];

export const freeTests: FreeTest[] = [
  {
    slug: "imu-cet-free-1",
    testCode: "IMUCET-FREE-01",
    title: "IMU-CET Free Mock Test 1",
    examSlug: "imu-cet",
    questions: patterns["imu-cet"]!.questions,
    durationMinutes: patterns["imu-cet"]!.minutes,
    patternStatus: "verified",
  },
  {
    slug: "imu-cet-free-2",
    testCode: "IMUCET-FREE-02",
    title: "IMU-CET Free Mock Test 2",
    examSlug: "imu-cet",
    questions: patterns["imu-cet"]!.questions,
    durationMinutes: patterns["imu-cet"]!.minutes,
    patternStatus: "verified",
  },
  {
    slug: "anglo-eastern-free-1",
    testCode: "ANGLO-FREE-01",
    title: "Anglo-Eastern Free Mock Test",
    examSlug: "anglo-eastern",
    questions: patterns["anglo-eastern"]!.questions,
    durationMinutes: patterns["anglo-eastern"]!.minutes,
    patternStatus: "verified",
  },
];

const seriesHighlights = (exam: string) => [
  `Practice tests modelled on the ${exam} pattern`,
  "Worked solution for every question",
  "Section-wise score analysis",
];

const companySeries = (
  slug: string,
  name: string,
  priceInr: number,
): Product => ({
  slug: `${slug}-mock-test-series`,
  title: `${name} Mock Test Series`,
  kind: "test-series",
  examSlug: slug,
  testsCount: 5,
  priceInr,
  includes: [],
  highlights: seriesHighlights(`${name} selection test`),
  validity: null,
  attemptsPerTest: null,
  label: null,
});

export const products: Product[] = [
  {
    slug: "imu-cet-mock-test-series",
    title: "IMU-CET Mock Test Series",
    kind: "test-series",
    examSlug: "imu-cet",
    testsCount: 10,
    priceInr: 888,
    includes: [],
    highlights: seriesHighlights("IMU-CET"),
    validity: null,
    attemptsPerTest: null,
    label: null,
  },
  companySeries("anglo-eastern", "Anglo-Eastern", 555),
  companySeries("synergy", "Synergy", 777),
  companySeries("great-eastern", "Great Eastern", 555),
  companySeries("msc", "MSC", 444),
  companySeries("fleet", "Fleet", 444),
  companySeries("torm", "TORM", 555),
  {
    slug: "all-six-sponsorship-companies",
    title: "All Six Sponsorship Companies",
    kind: "bundle",
    examSlug: null,
    testsCount: 30,
    priceInr: 1444,
    includes: [
      "anglo-eastern-mock-test-series",
      "synergy-mock-test-series",
      "great-eastern-mock-test-series",
      "msc-mock-test-series",
      "fleet-mock-test-series",
      "torm-mock-test-series",
    ],
    highlights: [
      "5 tests each for Anglo-Eastern, Synergy, Great Eastern, MSC, Fleet and TORM",
      "Worked solution for every question",
      "Section-wise score analysis",
    ],
    validity: null,
    attemptsPerTest: null,
    label: "All six companies",
  },
  {
    slug: "imu-cet-and-all-six-sponsorship",
    title: "IMU-CET + All Six Sponsorship Companies",
    kind: "bundle",
    examSlug: null,
    testsCount: 40,
    priceInr: 1999,
    includes: ["imu-cet-mock-test-series", "all-six-sponsorship-companies"],
    highlights: [
      "10 IMU-CET tests",
      "30 sponsorship tests across six companies",
      "Worked solution for every question",
    ],
    validity: null,
    attemptsPerTest: null,
    label: "Most complete",
  },
];

/**
 * The one printed book (owner-supplied cover). Shown as "coming soon";
 * no price until it goes on sale.
 */
export const plannedBooks: PlannedBook[] = [
  {
    slug: "gateway-to-imucet-exam",
    title: "Gateway to IMUCET Exam",
    edition: "Edition 1",
    exam: "IMU-CET",
    summary: "Our printed IMU-CET preparation book, based on the latest IMU-CET exam pattern.",
    highlights: [
      "Based on the latest IMU-CET exam pattern",
      "Designed by PGT teachers and verified by officers",
      "Enough questions to clear the IMU-CET exam",
    ],
    cover: {
      src: "/images/books/gateway-to-imucet-v2.webp",
      width: 755,
      height: 1016,
      alt: "Cover of Gateway to IMUCET Exam, Edition 1, by Merchant Navy Prep Hub",
    },
  },
];
