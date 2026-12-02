import "server-only";
import { timingSafeEqual } from "node:crypto";
import { courseLabel } from "@/lib/auth";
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
  try {
    if ((JSON.parse(text) as { ok?: boolean }).ok === false) throw new Error(`Sheet webhook refused: ${text.slice(0, 200)}`);
  } catch (err) {
    if (err instanceof SyntaxError) return;
    throw err;
  }
}

/** Retry queued rows. Returns how many were sent and how many remain. */
export async function flushSheetQueue(limit = 20): Promise<{ sent: number; remaining: number }> {
  const { sheetQueue } = await getDb();
  let sent = 0;
  for (let i = 0; i < limit; i++) {
    const now = new Date();
    const item = await sheetQueue.findOneAndUpdate(
      { lockedUntil: { $lte: now } },
      { $set: { lockedUntil: new Date(now.getTime() + LOCK_MS) } },
      { sort: { createdAt: 1 } },
    );
    if (!item) break;
    try {
      await post(item.row);
      await sheetQueue.deleteOne({ _id: item._id });
      sent++;
    } catch (err) {
      await sheetQueue.updateOne(
        { _id: item._id },
        { $inc: { attempts: 1 }, $set: { lastError: String(err).slice(0, 300), lockedUntil: new Date(0) } },
      );
      break;
    }
  }
  return { sent, remaining: await sheetQueue.countDocuments() };
}

/** Copy a new registration to the Google Sheet. Never throws; failures are queued. */
export async function syncRegistration(student: StudentDoc): Promise<void> {
  const row: SheetRow = {
    registeredAt: indiaTime(student.createdAt),
    name: student.name,
    phone: student.phone,
    email: student.email,
    course: courseLabel(student.course),
  };
  try {
    await flushSheetQueue();
  } catch (err) {
    console.error("[sheet-sync] queue flush failed", err);
  }
  try {
    await post(row);
  } catch (err) {
    try {
      const { sheetQueue } = await getDb();
      await sheetQueue.insertOne({
        row,
        attempts: 1,
        lastError: String(err).slice(0, 300),
        lockedUntil: new Date(0),
        createdAt: new Date(),
      });
    } catch (qErr) {
      console.error("[sheet-sync] could not queue row", qErr);
    }
  }
}
