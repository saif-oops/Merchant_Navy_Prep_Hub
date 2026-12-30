import { NextResponse, type NextRequest } from "next/server";
import { adminGuard, adminOrDenied, noStore } from "@/lib/server/admin-guard";
import { logAdmin } from "@/lib/server/admin";
import { adminMessages, setMessageStatus } from "@/lib/server/contact";
import { fail, readJson, str } from "@/lib/server/request";

/** ?filter=new|all&page=1 (30 a page) */
export async function GET(req: NextRequest) {
  const denied = await adminGuard(req);
  if (denied) return denied;
  const filter = req.nextUrl.searchParams.get("filter") === "all" ? "all" : "new";
  const page = Number(req.nextUrl.searchParams.get("page") ?? 1);
  return NextResponse.json({ ok: true, value: await adminMessages(filter, page) }, noStore);
}

/** { id, status: "new" | "done" } */
export async function PATCH(req: NextRequest) {
  const { admin, denied } = await adminOrDenied(req);
  if (denied) return denied;
  const body = await readJson(req);
  const id = str(body.id);
  const status = str(body.status) === "new" ? "new" : "done";
  if (!(await setMessageStatus(id, status))) return fail("We could not find this message.", 404);
  await logAdmin(admin, `message.${status}`, id);
  return NextResponse.json({ ok: true, value: { id, status } }, noStore);
}
