import "server-only";
import { randomUUID } from "node:crypto";
import { MongoServerError } from "mongodb";
import { getDb } from "./db";

export interface Reservation {
  key: string;
  id: string;
}

/**
 * Atomically record one hit for `key` if fewer than `limit` hits fall inside the window.
 * One document per key, changed by a single update, so parallel requests cannot overshoot.
 */
export async function reserve(key: string, limit: number, windowMs: number): Promise<Reservation | null> {
  const { rateLimits } = await getDb();
  const id = randomUUID();
  const now = new Date();
  const cutoff = new Date(now.getTime() - windowMs);
  const pipeline = [
    {
      $set: {
        hits: { $filter: { input: { $ifNull: ["$hits", []] }, cond: { $gt: ["$$this.t", cutoff] } } },
      },
    },
    {
      $set: {
        hits: {
          $cond: [{ $lt: [{ $size: "$hits" }, limit] }, { $concatArrays: ["$hits", [{ t: now, id }]] }, "$hits"],
        },
        expiresAt: new Date(now.getTime() + windowMs),
      },
    },
  ];
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const doc = await rateLimits.findOneAndUpdate({ _id: key }, pipeline, { upsert: true, returnDocument: "after" });
      return doc?.hits.some((h) => h.id === id) ? { key, id } : null;
    } catch (err) {
      // Two first-time upserts for the same key race on _id; the loser simply retries.
      if (!(err instanceof MongoServerError && err.code === 11000)) throw err;
    }
  }
  throw new Error(`Rate limit update kept conflicting for ${key}`);
}

/** Forget every hit for `key` (e.g. failed logins after a successful one). */
export async function clearLimit(key: string): Promise<void> {
  const { rateLimits } = await getDb();
  await rateLimits.deleteOne({ _id: key });
}

/** Give a hit back (used when the SMS could not be sent). */
export async function release(r: Reservation | null): Promise<void> {
  if (!r) return;
  const { rateLimits } = await getDb();
  await rateLimits.updateOne({ _id: r.key }, { $pull: { hits: { id: r.id } } });
}
