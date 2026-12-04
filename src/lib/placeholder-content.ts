/**
 * Placeholder content until real articles exist: admission updates, blog posts and explainer videos.
 * Everything here is labelled "sample" on the site. Replace entries with real, checked content.
 */
import type {
  BlogPost,
  Update,
  Video,
} from "./types";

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

