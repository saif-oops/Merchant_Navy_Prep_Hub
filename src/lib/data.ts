/**
 * Data layer. Every page gets its data from these functions.
 *
 * Today they read ./catalogue (real products and exams) and ./placeholder-content (sample articles).
 * In the backend phase their bodies are replaced
 * with API calls that return the same shapes (see ./types.ts), so pages and
 * components do not change.
 */
import * as catalogue from "./catalogue";
import * as placeholder from "./placeholder-content";
import { publishedArticles, type PublicArticle } from "./server/articles";
import type {
  BlogPost,
  CartProduct,
  Company,
  Course,
  Exam,
  FreeTest,
  FreeTestView,
  PlannedBook,
  Product,
  ProductView,
  Update,
  Video,
} from "./types";

/** Logo of the exam a single series prepares for, with readable alt text. */
function logoFor(examSlug: string | null): { src: string; alt: string } | null {
  const exam = catalogue.exams.find((e) => e.slug === examSlug);
  if (!exam?.logo) return null;
  const owner = exam.companySlug ? exam.conductedBy : "Indian Maritime University";
  return { src: exam.logo, alt: `${owner} logo` };
}

/** Exams that have a series cover image in /public/images/series/<exam>.webp. */
const SERIES_BANNERS = new Set(["imu-cet", "anglo-eastern", "synergy", "great-eastern", "msc", "fleet", "torm"]);

function bannerFor(product: Product): { src: string; alt: string } | null {
  if (product.kind !== "test-series" || !product.examSlug || !SERIES_BANNERS.has(product.examSlug)) return null;
  return { src: `/images/series/${product.examSlug}.webp`, alt: `${product.title}: ${product.testsCount} full mock tests with solutions` };
}

function toView(product: Product, all: Product[]): ProductView {
  let separateTotalInr: number | null = null;
  if (product.kind === "bundle") {
    separateTotalInr = sumOfParts(product, all);
  }
  return {
    ...product,
    separateTotalInr,
    savingsInr: separateTotalInr === null ? null : separateTotalInr - product.priceInr,
    pricePerTestInr: Math.round((product.priceInr / product.testsCount) * 10) / 10,
    logos: leafSlugs(product, all)
      .map((slug) => logoFor(all.find((p) => p.slug === slug)?.examSlug ?? null))
      .filter((l): l is { src: string; alt: string } => l !== null),
    banner: bannerFor(product),
  };
}

/** Real price of a bundle's contents when each single series is bought separately. */
function sumOfParts(product: Product, all: Product[]): number {
  return product.includes.reduce((total, slug) => {
    const part = all.find((p) => p.slug === slug);
    if (!part) throw new Error(`Bundle ${product.slug} includes unknown product ${slug}`);
    return total + (part.kind === "bundle" ? sumOfParts(part, all) : part.priceInr);
  }, 0);
}

export async function getProducts(): Promise<ProductView[]> {
  return catalogue.products.map((p) => toView(p, catalogue.products));
}

export async function getProduct(slug: string): Promise<ProductView | null> {
  const product = catalogue.products.find((p) => p.slug === slug);
  return product ? toView(product, catalogue.products) : null;
}

export async function getBundles(): Promise<ProductView[]> {
  return (await getProducts()).filter((p) => p.kind === "bundle").reverse();
}

export async function getSingleSeries(): Promise<ProductView[]> {
  return (await getProducts()).filter((p) => p.kind === "test-series");
}

/** The single series and bundles a given product contains, one level deep. */
export async function getIncludedProducts(product: Product): Promise<ProductView[]> {
  const all = await getProducts();
  return product.includes
    .map((slug) => all.find((p) => p.slug === slug))
    .filter((p): p is ProductView => Boolean(p));
}

/** Products that contain tests for an exam: its own series plus bundles. */
export async function getProductsForExam(examSlug: string): Promise<ProductView[]> {
  const all = await getProducts();
  const single = all.filter((p) => p.examSlug === examSlug);
  const singleSlugs = new Set(single.map((p) => p.slug));
  const bundles = all.filter(
    (p) => p.kind === "bundle" && leafSlugs(p, all).some((slug) => singleSlugs.has(slug)),
  );
  return [...single, ...bundles];
}

/** Slugs of the single series inside a product, expanding nested bundles. */
function leafSlugs(product: Product, all: Product[]): string[] {
  if (product.kind !== "bundle") return [product.slug];
  return product.includes.flatMap((slug) => {
    const part = all.find((p) => p.slug === slug);
    return part ? leafSlugs(part, all) : [];
  });
}

function toFreeTestView(test: FreeTest): FreeTestView {
  const exam = catalogue.exams.find((e) => e.slug === test.examSlug);
  return { ...test, examName: exam?.name ?? test.examSlug, logo: exam?.logo ?? null };
}

export async function getFreeTests(): Promise<FreeTestView[]> {
  return catalogue.freeTests.map(toFreeTestView);
}

export async function getFreeTestsForExam(examSlug: string): Promise<FreeTestView[]> {
  return catalogue.freeTests.filter((t) => t.examSlug === examSlug).map(toFreeTestView);
}

/** IMU-CET and the six companies with their logos, for the "exams covered" band. */
export async function getExamBrands(): Promise<{ slug: string; name: string; logo: string | null }[]> {
  return [
    { slug: "imu-cet", name: "IMU-CET", logo: catalogue.exams.find((e) => e.slug === "imu-cet")?.logo ?? null },
    ...catalogue.companies.map((c) => ({ slug: c.slug, name: c.name, logo: c.logo })),
  ];
}

/*
 * Updates and articles: the ones written in /admin once at least one of that kind is published,
 * until then the built-in samples. A source link and a checked date mark an update as verified.
 */
function fromAdminUpdate(a: PublicArticle): Update {
  return {
    slug: a.slug,
    title: a.title,
    category: a.category ?? "News",
    summary: a.summary,
    body: a.body,
    status: a.sourceUrl && a.verifiedOn ? "verified" : "draft",
    sourceUrl: a.sourceUrl,
    sourceLabel: a.sourceLabel,
    verifiedOn: a.verifiedOn,
    validUntil: a.validUntil,
    companySlug: null,
  };
}

function fromAdminPost(a: PublicArticle): BlogPost {
  return { slug: a.slug, title: a.title, excerpt: a.summary, status: "draft", author: a.author, publishedOn: a.publishedOn, body: a.body };
}

export async function getUpdates(): Promise<Update[]> {
  const written = await publishedArticles("update");
  return written?.length ? written.map(fromAdminUpdate) : placeholder.updates;
}

export async function getUpdate(slug: string): Promise<Update | null> {
  return (await getUpdates()).find((u) => u.slug === slug) ?? null;
}

export async function getPosts(): Promise<BlogPost[]> {
  const written = await publishedArticles("post");
  return written?.length ? written.map(fromAdminPost) : placeholder.posts;
}

export async function getPost(slug: string): Promise<BlogPost | null> {
  return (await getPosts()).find((p) => p.slug === slug) ?? null;
}

export async function getCompanies(): Promise<Company[]> {
  return catalogue.companies;
}

export async function getCompany(slug: string): Promise<Company | null> {
  return catalogue.companies.find((c) => c.slug === slug) ?? null;
}

export async function getCourses(): Promise<Course[]> {
  return catalogue.courses;
}

export async function getCourse(slug: string): Promise<Course | null> {
  return catalogue.courses.find((c) => c.slug === slug) ?? null;
}

export async function getExam(slug: string): Promise<Exam | null> {
  return catalogue.exams.find((e) => e.slug === slug) ?? null;
}


export async function getVideos(): Promise<Video[]> {
  return placeholder.videos;
}

export async function getPlannedBooks(): Promise<PlannedBook[]> {
  return catalogue.plannedBooks;
}

/** Catalogue for the cart: price and which single series each product covers. */
export async function getCartCatalogue(): Promise<CartProduct[]> {
  return catalogue.products.map((p) => ({
    slug: p.slug,
    title: p.title,
    priceInr: p.priceInr,
    testsCount: p.testsCount,
    kind: p.kind,
    covers: leafSlugs(p, catalogue.products),
  }));
}
