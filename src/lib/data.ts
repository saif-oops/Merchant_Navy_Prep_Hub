/**
 * Data layer. Every page gets its data from these functions.
 *
 * Today they read sample data. In the backend phase their bodies are replaced
 * with API calls that return the same shapes (see ./types.ts), so pages and
 * components do not change.
 */
import * as sample from "./sample-data";
import type {
  BlogPost,
  CartProduct,
  Company,
  Course,
  Exam,
  FreeTest,
  FreeTestView,
  PlannedBook,
  PolicyOutline,
  Product,
  ProductView,
  Update,
  Video,
} from "./types";

/** Logo of the exam a single series prepares for, with readable alt text. */
function logoFor(examSlug: string | null): { src: string; alt: string } | null {
  const exam = sample.exams.find((e) => e.slug === examSlug);
  if (!exam?.logo) return null;
  const owner = exam.companySlug ? exam.conductedBy : "Indian Maritime University";
  return { src: exam.logo, alt: `${owner} logo` };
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
  return sample.products.map((p) => toView(p, sample.products));
}

export async function getProduct(slug: string): Promise<ProductView | null> {
  const product = sample.products.find((p) => p.slug === slug);
  return product ? toView(product, sample.products) : null;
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
  const exam = sample.exams.find((e) => e.slug === test.examSlug);
  return { ...test, examName: exam?.name ?? test.examSlug, logo: exam?.logo ?? null };
}

export async function getFreeTests(): Promise<FreeTestView[]> {
  return sample.freeTests.map(toFreeTestView);
}

export async function getFreeTestsForExam(examSlug: string): Promise<FreeTestView[]> {
  return sample.freeTests.filter((t) => t.examSlug === examSlug).map(toFreeTestView);
}

/** IMU-CET and the six companies with their logos, for the "exams covered" band. */
export async function getExamBrands(): Promise<{ slug: string; name: string; logo: string | null }[]> {
  return [
    { slug: "imu-cet", name: "IMU-CET", logo: sample.exams.find((e) => e.slug === "imu-cet")?.logo ?? null },
    ...sample.companies.map((c) => ({ slug: c.slug, name: c.name, logo: c.logo })),
  ];
}

export async function getUpdates(): Promise<Update[]> {
  return sample.updates;
}

export async function getUpdate(slug: string): Promise<Update | null> {
  return sample.updates.find((u) => u.slug === slug) ?? null;
}

export async function getPosts(): Promise<BlogPost[]> {
  return sample.posts;
}

export async function getPost(slug: string): Promise<BlogPost | null> {
  return sample.posts.find((p) => p.slug === slug) ?? null;
}

export async function getCompanies(): Promise<Company[]> {
  return sample.companies;
}

export async function getCompany(slug: string): Promise<Company | null> {
  return sample.companies.find((c) => c.slug === slug) ?? null;
}

export async function getCourses(): Promise<Course[]> {
  return sample.courses;
}

export async function getCourse(slug: string): Promise<Course | null> {
  return sample.courses.find((c) => c.slug === slug) ?? null;
}

export async function getExam(slug: string): Promise<Exam | null> {
  return sample.exams.find((e) => e.slug === slug) ?? null;
}

export async function getPolicy(slug: string): Promise<PolicyOutline> {
  const policy = sample.policies.find((p) => p.slug === slug);
  if (!policy) throw new Error(`Unknown policy ${slug}`);
  return policy;
}

export async function getVideos(): Promise<Video[]> {
  return sample.videos;
}

export async function getPlannedBooks(): Promise<PlannedBook[]> {
  return sample.plannedBooks;
}

/** Catalogue for the cart: price and which single series each product covers. */
export async function getCartCatalogue(): Promise<CartProduct[]> {
  return sample.products.map((p) => ({
    slug: p.slug,
    title: p.title,
    priceInr: p.priceInr,
    testsCount: p.testsCount,
    kind: p.kind,
    covers: leafSlugs(p, sample.products),
  }));
}
