import "server-only";
import { randomUUID, timingSafeEqual } from "node:crypto";
import { courseLabel } from "@/lib/auth";
import type { ObjectId } from "mongodb";
import { getDb, type SheetRow, type StudentDoc } from "./db";

const LOCK_MS = 60_000;

/** "DD-MM-YYYY HH:mm" in India time. */
function indiaTime(d: Date): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return `${p.day}-${p.month}-${p.year} ${p.hour}:${p.minute}`;
}

export function sheetSecretMatches(given: unknown): boolean {
  const secret = process.env.GOOGLE_SHEET_SECRET;
  if (!secret || typeof given !== "string") return false;
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function post(row: SheetRow): Promise<void> {
  const url = process.env.GOOGLE_SHEET_WEBHOOK_URL;
  const secret = process.env.GOOGLE_SHEET_SECRET;
  if (!url || !secret) throw new Error("GOOGLE_SHEET_WEBHOOK_URL or GOOGLE_SHEET_SECRET is not set.");
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret, ...row }),
    redirect: "follow",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Sheet webhook returned ${res.status}`);
  const text = await res.text();
  let data: { ok?: boolean } | null = null;
  try {
    data = JSON.parse(text);
  } catch {
    // A wrong URL often returns an HTML page with status 200; treat that as a failure.
  }
  if (!data || typeof data !== "object" || data.ok !== true) {
    throw new Error(`Sheet webhook did not confirm: ${text.slice(0, 200)}`);
  }
}

/** Retry queued rows. Returns how many were sent, how many remain, and the error if sending failed. */
export async function flushSheetQueue(limit = 20): Promise<{ sent: number; remaining: number; error: string | null }> {
  const { sheetQueue } = await getDb();
  let sent = 0;
  let error: string | null = null;
  const failed: ObjectId[] = [];
  for (let i = 0; i < limit; i++) {
    const now = new Date();
    // Skip rows that already failed in this run, so one bad row never blocks the others.
    const item = await sheetQueue.findOneAndUpdate(
      { lockedUntil: { $lte: now }, _id: { $nin: failed } },
      { $set: { lockedUntil: new Date(now.getTime() + LOCK_MS) } },
      { sort: { createdAt: 1 } },
    );
    if (!item) break;
    try {
      await post(item.row);
      await sheetQueue.deleteOne({ _id: item._id });
      sent++;
    } catch (err) {
      error = String(err).slice(0, 300);
      await sheetQueue.updateOne({ _id: item._id }, { $inc: { attempts: 1 }, $set: { lastError: error, lockedUntil: new Date(0) } });
      failed.push(item._id!);
    }
  }
  return { sent, remaining: await sheetQueue.countDocuments(), error };
}

/** Queue a new registration before the response is sent, so the row survives a crash. Never throws. */
export async function queueRegistration(student: StudentDoc): Promise<boolean> {
  const row: SheetRow = {
    id: randomUUID(),
    registeredAt: indiaTime(student.createdAt),
    name: student.name,
    phone: student.phone,
    email: student.email,
    course: courseLabel(student.course),
  };
  try {
    const { sheetQueue } = await getDb();
    await sheetQueue.insertOne({ row, attempts: 0, lastError: "", lockedUntil: new Date(0), createdAt: new Date() });
    return true;
  } catch (err) {
    console.error("[sheet-sync] could not queue row", row, err);
    return false;
  }
}

/** Send queued rows (oldest first, including the newest registration). Never throws. */
export async function syncQueuedRegistrations(): Promise<void> {
  try {
    await flushSheetQueue();
  } catch (err) {
    console.error("[sheet-sync] queue flush failed", err);
  }
}
