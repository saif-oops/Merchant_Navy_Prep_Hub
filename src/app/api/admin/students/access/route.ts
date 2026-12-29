import { NextResponse, type NextRequest } from "next/server";
import { logAdmin } from "@/lib/server/admin";
import { adminOrDenied, noStore } from "@/lib/server/admin-guard";
import { changeAccess } from "@/lib/server/admin-panels";
import { fail, readJson, str } from "@/lib/server/request";

/** Give or remove a test series: { phone, slug, action: "give" | "remove", amountInr, note } */
export async function POST(req: NextRequest) {
  const { admin, denied } = await adminOrDenied(req);
  if (denied) return denied;
  const body = await readJson(req);
  const input = {
    phone: str(body.phone),
    slug: str(body.slug),
    action: body.action === "remove" ? ("remove" as const) : ("give" as const),
    amountInr: Number(body.amountInr ?? 0),
    note: str(body.note),
  };
  const r = await changeAccess(input);
  if (!r.ok) return fail(r.error, r.status);
  await logAdmin(admin, input.action === "give" ? "access.give" : "access.remove", input.phone, {
    slug: input.slug,
    name: r.value.name,
    ...(input.action === "give" ? { amountInr: Math.round(input.amountInr || 0), note: input.note.slice(0, 200) } : {}),
  });
  return NextResponse.json({ ok: true, value: r.value }, noStore);
}
