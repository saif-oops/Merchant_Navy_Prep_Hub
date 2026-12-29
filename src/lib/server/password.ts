import "server-only";
import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

/**
 * Passwords are stored only as scrypt hashes: "scrypt$N$r$p$salt$hash" (salt and hash in base64url).
 * A leaked database does not reveal any password.
 */
// New hashes: N=2^17, r=8, p=1 (about 128 MiB of memory per hash). Older hashes keep the parameters they
// were made with (stored in the hash) and still verify; a successful login upgrades them (needsRehash).
const N = 2 ** 17;
const R = 8;
const P = 1;
const KEY_LEN = 64;
// Refuse stored parameters that would need more than 256 MiB (128 * N * r bytes).
const MAX_MEM = 256 * 1024 * 1024;

function derive(password: string, salt: Buffer, n: number, r: number, p: number): Promise<Buffer> {
  // scrypt needs about 128 * N * r bytes; allow twice that so Node never refuses a valid hash.
  const options: ScryptOptions = { N: n, r, p, maxmem: 2 * 128 * n * r + 1024 * 1024 };
  return new Promise((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, KEY_LEN, options, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt, N, R, P);
  return ["scrypt", N, R, P, salt.toString("base64url"), key.toString("base64url")].join("$");
}

export async function verifyPassword(password: string, stored: string | null | undefined): Promise<boolean> {
  const parts = stored?.split("$") ?? [];
  if (parts.length !== 6 || parts[0] !== "scrypt") {
    // Same amount of work when there is no hash, so the response time does not tell whether the account exists.
    await derive(password, randomBytes(16), N, R, P);
    return false;
  }
  const [, n, r, p, salt, hash] = parts;
  const [cost, block, par] = [Number(n), Number(r), Number(p)];
  // A damaged hash must not make the server spend unbounded memory or time.
  if (!(cost >= 2 && block >= 1 && par >= 1 && par <= 16 && 128 * cost * block <= MAX_MEM)) return false;
  const expected = Buffer.from(hash, "base64url");
  const key = await derive(password, Buffer.from(salt, "base64url"), cost, block, par);
  return key.length === expected.length && timingSafeEqual(key, expected);
}

/** True when a stored hash was made with weaker parameters than new hashes use. */
export function needsRehash(stored: string | null | undefined): boolean {
  const parts = stored?.split("$") ?? [];
  return parts.length !== 6 || parts[0] !== "scrypt" || Number(parts[1]) < N || Number(parts[2]) < R || Number(parts[3]) < P;
}

/** A readable one-time password for an admin reset, e.g. "Kp7m-Qx3r-Tz9w". */
export function temporaryPassword(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const bytes = randomBytes(12);
  const chars = [...bytes].map((b) => alphabet[b % alphabet.length]);
  return [chars.slice(0, 4), chars.slice(4, 8), chars.slice(8, 12)].map((g) => g.join("")).join("-");
}
