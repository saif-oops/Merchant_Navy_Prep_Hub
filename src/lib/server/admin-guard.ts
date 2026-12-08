import "server-only";
import type { NextRequest } from "next/server";
import { requireAdmin } from "./admin";
import { fail } from "./request";
import { getSessionStudent } from "./session";

/** Null for an admin; otherwise the response to send (401 logged out, 404 not an admin). */
export async function adminGuard(req: NextRequest) {
  if (await requireAdmin(req)) return null;
  return (await getSessionStudent(req)) ? fail("Not found.", 404) : fail("Not logged in.", 401);
}

export const noStore = { headers: { "Cache-Control": "no-store" } };
