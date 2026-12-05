import "server-only";
import { randomUUID, timingSafeEqual } from "node:crypto";
import { courseLabel } from "@/lib/auth";
import type { ObjectId } from "mongodb";
import { getDb, type SheetRow, type StudentDoc } from "./db";

const LOCK_MS = 60_000;
const QUEUE_TRIES = 3;

/** Sheets treats a value starting with = + - @ (or a tab/return) as a formula; a leading ' keeps it as text. */
export function sheetText(v: string): string {
  return /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
}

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
  await requeuePendingStudents();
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
    name: sheetText(student.name),
    phone: student.phone,
    email: sheetText(student.email),
    course: courseLabel(student.course),
  };
  const { sheetQueue, students } = await getDb();
  for (let attempt = 1; attempt <= QUEUE_TRIES; attempt++) {
    try {
      await sheetQueue.insertOne({ row, attempts: 0, lastError: "", lockedUntil: new Date(0), createdAt: new Date() });
      return true;
    } catch (err) {
      console.error(`[sheet-sync] ERROR queue insert failed (try ${attempt}/${QUEUE_TRIES}) for student ${student._id}`, err);
      if (attempt < QUEUE_TRIES) await new Promise((r) => setTimeout(r, 250 * attempt));
    }
  }
  try {
    await students.updateOne({ _id: student._id }, { $set: { sheetPending: true, sheetRow: row } });
    console.error(`[sheet-sync] ERROR row kept on student ${student._id} (sheetPending) for a later retry`);
  } catch (err) {
    console.error(`[sheet-sync] ERROR could not keep the row on student ${student._id}; row lost:`, row, err);
  }
  return false;
}

/** Move rows that could not be queued at registration (sheetPending on the student) into the queue. */
async function requeuePendingStudents(): Promise<void> {
  const { sheetQueue, students } = await getDb();
  for (let i = 0; i < 50; i++) {
    const s = await students.findOneAndUpdate(
      { sheetPending: true },
      { $unset: { sheetPending: "" } },
      { projection: { sheetRow: 1 } },
    );
    if (!s) return;
    if (!s.sheetRow) continue;
    try {
      await sheetQueue.insertOne({ row: s.sheetRow, attempts: 0, lastError: "", lockedUntil: new Date(0), createdAt: new Date() });
      await students.updateOne({ _id: s._id }, { $unset: { sheetRow: "" } });
    } catch (err) {
      await students.updateOne({ _id: s._id }, { $set: { sheetPending: true } });
      console.error(`[sheet-sync] ERROR could not requeue row of student ${s._id}`, err);
      return;
    }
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
