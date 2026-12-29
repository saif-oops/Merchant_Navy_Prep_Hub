import "server-only";
import type { NextRequest, NextResponse } from "next/server";
import type { StudentDoc } from "./db";
import { requireAdmin } from "./admin";
import { fail } from "./request";
import { getSessionStudent } from "./session";

/** Null for an admin; otherwise the response to send (401 logged out, 404 not an admin). */
export async function adminGuard(req: NextRequest) {
  if (await requireAdmin(req)) return null;
  return (await getSessionStudent(req)) ? fail("Not found.", 404) : fail("Not logged in.", 401);
}

/** The signed-in admin, or the response to send instead (same answers as adminGuard). */
export async function adminOrDenied(req: NextRequest): Promise<{ admin: StudentDoc; denied: null } | { admin: null; denied: NextResponse }> {
  const admin = await requireAdmin(req);
  if (admin) return { admin, denied: null };
  return { admin: null, denied: (await getSessionStudent(req)) ? fail("Not found.", 404) : fail("Not logged in.", 401) };
}

export const noStore = { headers: { "Cache-Control": "no-store" } };
