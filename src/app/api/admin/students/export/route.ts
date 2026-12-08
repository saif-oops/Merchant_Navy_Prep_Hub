import type { NextRequest } from "next/server";
import { adminGuard } from "@/lib/server/admin-guard";
import { studentsCsv } from "@/lib/server/admin-panels";

/** CSV of students for Excel or Google Sheets: ?q=search&filter=all|buyers */
export async function GET(req: NextRequest) {
  const denied = await adminGuard(req);
  if (denied) return denied;
  const p = req.nextUrl.searchParams;
  const csv = await studentsCsv(p.get("q") ?? "", p.get("filter") === "buyers" ? "buyers" : "all");
  const day = new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="students-${day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
