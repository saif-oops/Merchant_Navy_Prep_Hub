import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/server/db";
import { SESSION_COOKIE, clearSessionCookie, sessionId } from "@/lib/server/session";

export async function POST(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (token) {
    const { sessions } = await getDb();
    await sessions.deleteOne({ _id: sessionId(token) });
  }
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
