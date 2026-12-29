import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { logAdmin } from "@/lib/server/admin";
import { adminGuard, adminOrDenied, noStore } from "@/lib/server/admin-guard";
import { ARTICLES_TAG, deleteArticle, listArticles, saveArticle } from "@/lib/server/articles";
import { fail, readJson, str } from "@/lib/server/request";

export async function GET(req: NextRequest) {
  const denied = await adminGuard(req);
  if (denied) return denied;
  return NextResponse.json({ ok: true, value: await listArticles() }, noStore);
}

/** Create or update (with id) an update or article. */
export async function POST(req: NextRequest) {
  const { admin, denied } = await adminOrDenied(req);
  if (denied) return denied;
  const body = await readJson(req);
  const r = await saveArticle(body);
  if (!r.ok) return fail(r.error, 400);
  await logAdmin(admin, str(body.id) ? "article.edit" : "article.create", r.value.id, {
    kind: r.value.kind,
    slug: r.value.slug,
    title: r.value.title,
    published: r.value.published,
  });
  // The site shows the change on the next visit.
  revalidateTag(ARTICLES_TAG, { expire: 0 });
  return NextResponse.json({ ok: true, value: r.value }, noStore);
}

/** { id } */
export async function DELETE(req: NextRequest) {
  const { admin, denied } = await adminOrDenied(req);
  if (denied) return denied;
  const id = str((await readJson(req)).id);
  if (!(await deleteArticle(id))) return fail("This article no longer exists.", 404);
  await logAdmin(admin, "article.delete", id);
  revalidateTag(ARTICLES_TAG, { expire: 0 });
  return NextResponse.json({ ok: true, value: { id } }, noStore);
}
