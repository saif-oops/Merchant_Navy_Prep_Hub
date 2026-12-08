import { NextResponse, type NextRequest } from "next/server";
import { adminGuard, noStore } from "@/lib/server/admin-guard";
import { changeAccess } from "@/lib/server/admin-panels";
import { fail, readJson, str } from "@/lib/server/request";

/** Give or remove a test series: { phone, slug, action: "give" | "remove", amountInr, note } */
export async function POST(req: NextRequest) {
  const denied = await adminGuard(req);
  if (denied) return denied;
  const body = await readJson(req);
  const r = await changeAccess({
    phone: str(body.phone),
    slug: str(body.slug),
    action: body.action === "remove" ? "remove" : "give",
    amountInr: Number(body.amountInr ?? 0),
    note: str(body.note),
  });
  if (!r.ok) return fail(r.error, r.status);
  return NextResponse.json({ ok: true, value: r.value }, noStore);
}
