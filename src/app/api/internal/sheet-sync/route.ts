import { NextResponse, type NextRequest } from "next/server";
import { fail, readJson } from "@/lib/server/request";
import { flushSheetQueue, sheetSecretMatches } from "@/lib/server/sheet-sync";

/** Retry queued Google Sheet rows. Send the secret as header x-sheet-secret or JSON {secret}. */
export async function POST(req: NextRequest) {
  const body = await readJson(req);
  if (!sheetSecretMatches(req.headers.get("x-sheet-secret") ?? body.secret)) return fail("Forbidden.", 403);
  const { sent, remaining, error } = await flushSheetQueue(100);
  if (error) return NextResponse.json({ ok: false, sent, remaining, error }, { status: 503 });
  return NextResponse.json({ ok: true, sent, remaining });
}
