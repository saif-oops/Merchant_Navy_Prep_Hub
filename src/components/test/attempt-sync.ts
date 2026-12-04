import type { AnswerChange, ResultSummary, SavePayload, Visit } from "@/lib/test-types";

export type SaveStatus = "saved" | "saving" | "offline";
type PendingVisit = Visit & { qNo: number };
interface Backup {
  changes: AnswerChange[];
  visits: PendingVisit[];
}

const backupKey = (id: string) => `mnph-attempt:${id}`;
const nowIso = () => new Date().toISOString();
const rid = () => Math.random().toString(36).slice(2, 12) + Date.now().toString(36);

/** Thrown by submit() when the login has expired; the caller should stop retrying. */
export class SubmitLoggedOutError extends Error {
  constructor() {
    super("logged-out");
  }
}

export function readBackup(id: string): Backup | null {
  try {
    const raw = localStorage.getItem(backupKey(id));
    return raw ? (JSON.parse(raw) as Backup) : null;
  } catch {
    return null;
  }
}

/**
 * Autosave for one attempt: keeps unsent changes and question visits, sends them (debounced, with retry),
 * and mirrors them to localStorage so nothing is lost if the tab closes or the network drops.
 */
export class AttemptSync {
  private changes = new Map<number, AnswerChange>();
  private visits = new Map<string, PendingVisit>();
  private open: { id: string; qNo: number; enteredAt: string } | null = null;
  private currentQNo: number;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private inFlight = false;
  private again = false;
  private failures = 0;
  private stopped = false;
  /** serverTime - Date.now(), so the countdown follows the server clock. */
  offsetMs = 0;

  constructor(
    private id: string,
    currentQNo: number,
    backup: Backup | null,
    private onStatus: (s: SaveStatus) => void,
    private onEnded: (reason: "submitted" | "logged-out") => void,
  ) {
    this.currentQNo = currentQNo;
    backup?.changes.forEach((c) => this.changes.set(c.qNo, c));
    backup?.visits.forEach((v) => this.visits.set(v.id, v));
  }

  setServerNow(serverNow: string) {
    this.offsetMs = Date.parse(serverNow) - Date.now();
  }

  /** The current time on the server's clock, for stamping answer changes. */
  serverNowIso() {
    return new Date(Date.now() + this.offsetMs).toISOString();
  }

  hasPending() {
    return this.changes.size > 0 || this.visits.size > 0;
  }

  record(change: AnswerChange) {
    this.changes.set(change.qNo, change);
    this.persist();
    this.schedule(700);
  }

  /** Close the visit to the previous question and open one for `qNo`. */
  enter(qNo: number) {
    this.closeOpen();
    this.open = { id: rid(), qNo, enteredAt: nowIso() };
    this.currentQNo = qNo;
    this.persist();
    this.schedule(400);
  }

  /** Pause the visit clock (e.g. while the result is shown). */
  closeOpen() {
    if (this.open) this.visits.set(this.open.id, { ...this.open, leftAt: nowIso() });
    this.open = null;
  }

  private payload(): SavePayload {
    const visits = [...this.visits.values()];
    if (this.open) visits.push({ ...this.open, leftAt: nowIso() });
    return { changes: [...this.changes.values()], visits, currentQNo: this.currentQNo };
  }

  private persist() {
    try {
      const p = this.payload();
      localStorage.setItem(backupKey(this.id), JSON.stringify({ changes: p.changes, visits: p.visits }));
    } catch {
      /* storage full or disabled: the server copy still works */
    }
  }

  schedule(ms: number) {
    if (this.stopped) return;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), ms);
  }

  async flush(): Promise<void> {
    if (this.stopped) return;
    if (this.inFlight) {
      this.again = true;
      return;
    }
    this.inFlight = true;
    const sentChanges = new Map(this.changes);
    const sentVisits = new Map(this.visits);
    this.onStatus("saving");
    try {
      const res = await fetch(`/api/attempts/${this.id}/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(this.payload()),
        signal: AbortSignal.timeout(15_000),
      });
      if (res.status === 401) return this.end("logged-out");
      const data = (await res.json()) as { ok: boolean; value?: { status: string; serverNow: string } };
      if (!res.ok || !data.ok || !data.value) throw new Error("save failed");
      sentChanges.forEach((c, k) => this.changes.get(k) === c && this.changes.delete(k));
      sentVisits.forEach((v, k) => this.visits.get(k) === v && this.visits.delete(k));
      this.persist();
      this.setServerNow(data.value.serverNow);
      this.failures = 0;
      if (data.value.status === "submitted") return this.end("submitted");
      this.onStatus(this.hasPending() ? "saving" : "saved");
    } catch {
      this.failures++;
      this.onStatus("offline");
      this.schedule(Math.min(30_000, 2000 * 2 ** Math.min(this.failures - 1, 4)));
    } finally {
      this.inFlight = false;
      if (this.again && !this.stopped) {
        this.again = false;
        this.schedule(100);
      }
    }
  }

  /** Send everything that is left and submit. Throws if the server could not be reached. */
  async submit(reason: "manual" | "time-up"): Promise<ResultSummary> {
    this.closeOpen();
    const res = await fetch(`/api/attempts/${this.id}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...this.payload(), reason }),
      signal: AbortSignal.timeout(20_000),
    });
    if (res.status === 401) {
      this.end("logged-out");
      throw new SubmitLoggedOutError();
    }
    const data = (await res.json()) as { ok: boolean; value?: ResultSummary };
    if (!res.ok || !data.ok || !data.value) throw new Error("submit failed");
    this.stop();
    localStorage.removeItem(backupKey(this.id));
    return data.value;
  }

  private end(reason: "submitted" | "logged-out") {
    this.stop();
    if (reason === "submitted") localStorage.removeItem(backupKey(this.id));
    this.onEnded(reason);
  }

  start() {
    this.stopped = false;
  }

  stop() {
    this.stopped = true;
    if (this.timer) clearTimeout(this.timer);
  }
}
