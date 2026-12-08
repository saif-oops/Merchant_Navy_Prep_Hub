import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { adminGuard, noStore } from "@/lib/server/admin-guard";
import { ARTICLES_TAG, deleteArticle, listArticles, saveArticle } from "@/lib/server/articles";
import { fail, readJson, str } from "@/lib/server/request";

export async function GET(req: NextRequest) {
  const denied = await adminGuard(req);
  if (denied) return denied;
  return NextResponse.json({ ok: true, value: await listArticles() }, noStore);
}

/** Create or update (with id) an update or article. */
export async function POST(req: NextRequest) {
  const denied = await adminGuard(req);
  if (denied) return denied;
  const r = await saveArticle(await readJson(req));
  if (!r.ok) return fail(r.error, 400);
  // The site shows the change on the next visit.
  revalidateTag(ARTICLES_TAG, { expire: 0 });
  return NextResponse.json({ ok: true, value: r.value }, noStore);
}

/** { id } */
export async function DELETE(req: NextRequest) {
  const denied = await adminGuard(req);
  if (denied) return denied;
  const id = str((await readJson(req)).id);
  if (!(await deleteArticle(id))) return fail("This article no longer exists.", 404);
  revalidateTag(ARTICLES_TAG, { expire: 0 });
  return NextResponse.json({ ok: true, value: { id } }, noStore);
}
