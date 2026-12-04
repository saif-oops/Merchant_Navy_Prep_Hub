/**
 * Sample data used until the backend exists.
 *
 * Rules:
 * - Product names, test counts and prices are the business owner's figures.
 * - Nothing here states an exam date, pattern detail, statistic or claim that
 *   has not been verified. Unknown values are null and shown as "to be announced".
 * - Content marked "sample" is labelled on the site.
 */
import type {
  BlogPost,
  Company,
  Course,
  Exam,
  ExamPattern,
  FreeTest,
  PatternStatus,
  Product,
  PlannedBook,
  Update,
  Video,
} from "./types";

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

const mixed = (...names: string[]) => names.map((name) => ({ name, questions: null }));

/** Exam patterns given by the business owner (December 2026). Great Eastern is still to come. */
const patterns: Record<string, ExamPattern | null> = {
  "imu-cet": {
    questions: 200,
    minutes: 180,
    totalMarks: 200,
    marking: "+1 for a correct answer, −0.25 for a wrong one",
    sections: [
      { name: "Physics", questions: 50 },
      { name: "Mathematics", questions: 50 },
      { name: "English", questions: 40 },
      { name: "General Knowledge", questions: 20 },
      { name: "Quantitative Aptitude & Reasoning", questions: 20 },
      { name: "Chemistry", questions: 20 },
    ],
    cutoff: "120 to 130 marks (60–65%)",
  },
  fleet: {
    questions: 50,
    minutes: 30,
    totalMarks: 100,
    marking: "+2 for a correct answer, no negative marking",
    sections: mixed("Physics", "Chemistry", "Mathematics", "English", "Geography", "General Awareness", "Static GK"),
    cutoff: "75%",
  },
  msc: {
    questions: 50,
    minutes: 90,
    totalMarks: 50,
    marking: "+1 for a correct answer, no negative marking",
    sections: [
      { name: "English", questions: 15 },
      { name: "Physics", questions: 13 },
      { name: "Mathematics", questions: 12 },
      { name: "General Knowledge", questions: 10 },
    ],
    cutoff: "47 to 49 marks",
  },
  "anglo-eastern": {
    questions: 100,
    minutes: 120,
    totalMarks: 100,
    marking: "+1 for a correct answer, −0.33 for a wrong one",
    sections: mixed("Physics", "Chemistry", "Mathematics", "Geography", "English", "Quantitative Aptitude"),
    cutoff: "60+ marks",
  },
  torm: {
    questions: 50,
    minutes: 12,
    totalMarks: 50,
    marking: "+1 for a correct answer, no negative marking",
    sections: [{ name: "Reasoning", questions: 50 }],
    cutoff: "45+ marks",
  },
  synergy: {
    questions: 200,
    minutes: 180,
    totalMarks: 200,
    marking: "+1 for a correct answer, −0.25 for a wrong one",
    sections: [
      { name: "Physics", questions: 34 },
      { name: "Mathematics", questions: 33 },
      { name: "Chemistry", questions: 33 },
      { name: "Numerical Reasoning & Data Interpretation", questions: 25 },
      { name: "Verbal Reasoning", questions: 25 },
      { name: "Non-verbal Reasoning", questions: 25 },
      { name: "English", questions: 25 },
    ],
    cutoff: "120+ marks",
  },
  "great-eastern": null,
};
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

export const updates: Update[] = [
  {
    slug: "imu-cet-2027-notification-awaited",
    title: "IMU-CET 2027: official notification awaited",
    category: "IMU-CET",
    summary:
      "Application and exam dates for the 2027 admission cycle will be posted here once the Indian Maritime University publishes them.",
    body: [
      "The Indian Maritime University announces IMU-CET dates on its official website. We will publish the application window, exam date and eligibility here after checking the official notice.",
      "Until then, please treat any dates you see on social media as unconfirmed.",
    ],
    status: "sample",
    sourceUrl: "https://www.imu.edu.in/",
    sourceLabel: "Indian Maritime University",
    verifiedOn: null,
    validUntil: null,
    companySlug: null,
  },
  {
    slug: "sponsorship-application-windows-2027",
    title: "Sponsorship applications for 2027 batches",
    category: "Sponsorship",
    summary:
      "Each shipping company runs its own application window and selection test. We will list confirmed windows here, with links to each official page.",
    body: [
      "Companies such as Anglo-Eastern, Synergy, Great Eastern, MSC, Fleet and TORM publish cadet sponsorship openings on their own websites.",
      "Confirmed windows will be added here with the official source and the date we checked it.",
    ],
    status: "sample",
    sourceUrl: null,
    sourceLabel: null,
    verifiedOn: null,
    validUntil: null,
    companySlug: null,
  },
];

const draftBody = [
  "This article is being written by the Merchant Navy Prep Hub team and will be published at launch.",
];

export const posts: BlogPost[] = [
  {
    slug: "how-to-join-merchant-navy-in-india",
    title: "How to join the Merchant Navy in India",
    excerpt: "The main routes into a career at sea, explained step by step for beginners.",
    status: "sample",
    author: null,
    publishedOn: null,
    body: draftBody,
  },
  {
    slug: "how-to-join-merchant-navy-after-class-12",
    title: "How to join the Merchant Navy after Class 12",
    excerpt: "What to study, which exams to take and when to apply after Class 12.",
    status: "sample",
    author: null,
    publishedOn: null,
    body: draftBody,
  },
  {
    slug: "dns-vs-bsc-nautical-science",
    title: "DNS vs B.Sc. Nautical Science: which suits you?",
    excerpt: "Duration, entry routes and career paths of the two deck-officer courses compared.",
    status: "sample",
    author: null,
    publishedOn: null,
    body: draftBody,
  },
];


/**
 * Explainer videos. None are published yet; cards show their topic tags.
 * Thumbnails use free-licence Unsplash photos until real thumbnails exist.
 * To publish one: set status "published", youtubeUrl and duration.
 */
const unsplash = (name: string, path: string) => ({ name, url: `https://unsplash.com/photos/${path}` });

export const videos: Video[] = [
  {
    slug: "how-to-join-merchant-navy-in-india",
    title: "How to join Merchant Navy in India?",
    thumbnailText: { line: "Join Merchant Navy", highlight: "in India" },
    thumbnail: "/images/videos/join-merchant-navy-india.jpg",
    photoCredit: unsplash("Nathan Cima", "a-large-ship-in-the-water-2JNNpq4nGls"),
    status: "coming-soon",
    youtubeUrl: null,
    duration: null,
    tags: ["Career guide", "For beginners"],
  },
  {
    slug: "how-to-join-merchant-navy-after-class-12",
    title: "How to join Merchant Navy after Class 12?",
    thumbnailText: { line: "Merchant Navy", highlight: "after Class 12" },
    thumbnail: "/images/videos/after-class-12.jpg",
    photoCredit: unsplash("Alim", "workers-on-a-ship-deck-overlooking-the-ocean-ENO4xnfsPFo"),
    status: "coming-soon",
    youtubeUrl: null,
    duration: null,
    tags: ["Career guide", "After Class 12"],
  },
  {
    slug: "dns-vs-bsc-nautical-science",
    title: "DNS vs B.Sc. Nautical Science: which is the best?",
    thumbnailText: { line: "DNS vs B.Sc.", highlight: "Which is best?" },
    thumbnail: "/images/videos/dns-vs-bsc.jpg",
    photoCredit: unsplash("Denise Jans", "round-brass-colored-compass-on-map-IJy2ZUex0-Y"),
    status: "coming-soon",
    youtubeUrl: null,
    duration: null,
    tags: ["Course comparison", "DNS · B.Sc."],
  },
  {
    slug: "how-long-to-become-a-ship-captain",
    title: "How much time does it take to become a ship captain?",
    thumbnailText: { line: "Ship Captain", highlight: "How many years?" },
    thumbnail: "/images/videos/ship-captain.jpg",
    photoCredit: unsplash("Alexandros Sarakasidis", "an-older-man-steers-a-boat-from-the-bridge-iXUx8yyE8J0"),
    status: "coming-soon",
    youtubeUrl: null,
    duration: null,
    tags: ["Career path", "Officer ranks"],
  },
  {
    slug: "how-to-start-sponsorship-preparation",
    title: "How to start preparation for sponsorship?",
    thumbnailText: { line: "Sponsorship", highlight: "Start preparing" },
    thumbnail: "/images/videos/sponsorship-preparation.jpg",
    photoCredit: unsplash("Jeswin Thomas", "student-writing-at-classroom-desk--hgJu2ykh4E"),
    status: "coming-soon",
    youtubeUrl: null,
    duration: null,
    tags: ["Sponsorship", "Preparation plan"],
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
