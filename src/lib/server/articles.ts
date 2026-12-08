import "server-only";
import { ObjectId } from "mongodb";
import { cacheLife, cacheTag } from "next/cache";
import { UPDATE_CATEGORIES, type AdminArticle, type ArticleKind } from "@/lib/admin-panel-types";
import { getDb, type ArticleDoc } from "./db";

/** Cache tag for the public pages that show updates and articles; saving in /admin expires it. */
export const ARTICLES_TAG = "articles";

/** A published update or article as the public pages need it (plain data, safe to cache). */
export interface PublicArticle {
  kind: ArticleKind;
  slug: string;
  title: string;
  summary: string;
  body: string[];
  category: ArticleDoc["category"];
  sourceUrl: string | null;
  sourceLabel: string | null;
  verifiedOn: string | null;
  validUntil: string | null;
  author: string | null;
  publishedOn: string | null;
}

/**
 * Published articles of one kind, newest first. Null when they cannot be read (during the build, which has
 * no database, or if the database is down): the site then shows its built-in sample articles.
 */
export async function publishedArticles(kind: ArticleKind): Promise<PublicArticle[] | null> {
  "use cache";
  cacheTag(ARTICLES_TAG);
  cacheLife("minutes");
  if (process.env.NEXT_PHASE === "phase-production-build") return null;
  try {
    const { articles } = await getDb();
    const list = await articles.find({ kind, published: true }).sort({ publishedOn: -1, updatedAt: -1 }).limit(200).toArray();
    return list.map((a) => ({
      kind: a.kind,
      slug: a.slug,
      title: a.title,
      summary: a.summary,
      body: a.body,
      category: a.category,
      sourceUrl: a.sourceUrl,
      sourceLabel: a.sourceLabel,
      verifiedOn: a.verifiedOn,
      validUntil: a.validUntil,
      author: a.author,
      publishedOn: a.publishedOn,
    }));
  } catch (err) {
    console.error("[articles] could not read:", err instanceof Error ? err.message : err);
    return null;
  }
}

/* --------------------------------- Admin side --------------------------------- */

function toAdmin(a: ArticleDoc & { _id: ObjectId }): AdminArticle {
  return {
    id: String(a._id),
    kind: a.kind,
    slug: a.slug,
    title: a.title,
    summary: a.summary,
    body: a.body.join("\n\n"),
    published: a.published,
    category: a.category,
    sourceUrl: a.sourceUrl ?? "",
    sourceLabel: a.sourceLabel ?? "",
    verifiedOn: a.verifiedOn ?? "",
    validUntil: a.validUntil ?? "",
    author: a.author ?? "",
    publishedOn: a.publishedOn ?? "",
    updatedAt: a.updatedAt.toISOString(),
  };
}

export async function listArticles(): Promise<AdminArticle[]> {
  const { articles } = await getDb();
  const list = await articles.find({}).sort({ updatedAt: -1 }).limit(500).toArray();
  return list.map((a) => toAdmin(a as ArticleDoc & { _id: ObjectId }));
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const optional = (v: unknown, max: number) => text(v, max) || null;

function slugify(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70)
    .replace(/-+$/, "");
}

/** Create or update an article from the admin form. Returns the saved article or an error for the form. */
export async function saveArticle(input: Record<string, unknown>): Promise<{ ok: true; value: AdminArticle } | { ok: false; error: string }> {
  const kind: ArticleKind = input.kind === "post" ? "post" : "update";
  const title = text(input.title, 160);
  const summary = text(input.summary, 400);
  const body = text(input.body, 20_000)
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
  const published = input.published === true;
  if (title.length < 5) return { ok: false, error: "Write a title (at least 5 letters)." };
  if (summary.length < 10) return { ok: false, error: kind === "update" ? "Write a short summary (one or two lines)." : "Write a short excerpt (one or two lines)." };
  if (published && body.length === 0) return { ok: false, error: "Write the article before publishing it." };

  const sourceUrl = optional(input.sourceUrl, 500);
  if (sourceUrl && !/^https:\/\/[^\s]+$/i.test(sourceUrl)) return { ok: false, error: "The official source link must start with https://" };
  const verifiedOn = optional(input.verifiedOn, 10);
  const validUntil = optional(input.validUntil, 10);
  const publishedOn = optional(input.publishedOn, 10);
  for (const d of [verifiedOn, validUntil, publishedOn]) if (d && !DATE.test(d)) return { ok: false, error: "Use dates from the date picker." };
  const category = kind === "update" ? (UPDATE_CATEGORIES.find((c) => c === input.category) ?? "News") : null;

  let slug = slugify(text(input.slug, 80) || title);
  if (!slug) slug = `${kind}-${Date.now().toString(36)}`;

  const { articles } = await getDb();
  const id = typeof input.id === "string" && ObjectId.isValid(input.id) ? new ObjectId(input.id) : null;
  const clash = await articles.findOne({ kind, slug, ...(id ? { _id: { $ne: id } } : {}) }, { projection: { _id: 1 } });
  if (clash) return { ok: false, error: `Another ${kind === "update" ? "update" : "article"} already uses the link "${slug}". Change the title or the link.` };

  const today = new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
  const fields = {
    kind,
    slug,
    title,
    summary,
    body,
    published,
    category,
    sourceUrl: kind === "update" ? sourceUrl : null,
    sourceLabel: kind === "update" ? optional(input.sourceLabel, 120) : null,
    verifiedOn: kind === "update" ? verifiedOn : null,
    validUntil: kind === "update" ? validUntil : null,
    author: kind === "post" ? optional(input.author, 80) : null,
    // The date shown on the page: the one chosen, else the day it was first published.
    publishedOn: publishedOn ?? (published ? today : null),
    updatedAt: new Date(),
  };
  if (id) {
    const saved = await articles.findOneAndUpdate({ _id: id }, { $set: fields }, { returnDocument: "after" });
    if (!saved) return { ok: false, error: "This article no longer exists. Reload the page." };
    return { ok: true, value: toAdmin(saved as ArticleDoc & { _id: ObjectId }) };
  }
  const doc: ArticleDoc = { ...fields, createdAt: new Date() };
  const { insertedId } = await articles.insertOne(doc);
  return { ok: true, value: toAdmin({ ...doc, _id: insertedId }) };
}

export async function deleteArticle(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;
  const { articles } = await getDb();
  return (await articles.deleteOne({ _id: new ObjectId(id) })).deletedCount === 1;
}
