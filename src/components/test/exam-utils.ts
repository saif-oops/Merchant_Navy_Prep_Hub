import type { AttemptView, OptionKey } from "@/lib/test-types";

export type QStatus = "not-visited" | "not-answered" | "answered" | "marked" | "answered-marked";

export interface LocalAnswer {
  selected: OptionKey | null;
  marked: boolean;
  visited: boolean;
}

export const STATUS_LABEL: Record<QStatus, string> = {
  "not-visited": "Not visited",
  "not-answered": "Not answered",
  answered: "Answered",
  marked: "Marked for review",
  "answered-marked": "Answered & marked for review",
};

export const STATUS_ORDER: QStatus[] = ["answered", "not-answered", "marked", "answered-marked", "not-visited"];

/** Palette colours: the usual CBT colours (green answered, red not answered, violet marked). */
export const STATUS_CLASS: Record<QStatus, string> = {
  "not-visited": "bg-white text-ink-muted ring-1 ring-inset ring-line-strong",
  "not-answered": "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-300",
  answered: "bg-emerald-500 text-white",
  marked: "bg-violet-600 text-white",
  "answered-marked": "bg-violet-600 text-white",
};

/** Solid colour for each status, used by progress bars and the track under the header. */
export const STATUS_BAR: Record<QStatus, string> = {
  "not-visited": "bg-slate-300",
  "not-answered": "bg-rose-400",
  answered: "bg-emerald-500",
  marked: "bg-violet-500",
  "answered-marked": "bg-violet-500",
};

export function statusOf(a: LocalAnswer | undefined): QStatus {
  if (!a) return "not-visited";
  if (a.selected && a.marked) return "answered-marked";
  if (a.marked) return "marked";
  if (a.selected) return "answered";
  return a.visited ? "not-answered" : "not-visited";
}

export function countStatuses(qNos: number[], answers: Record<number, LocalAnswer>): Record<QStatus, number> {
  const out: Record<QStatus, number> = { "not-visited": 0, "not-answered": 0, answered: 0, marked: 0, "answered-marked": 0 };
  qNos.forEach((q) => out[statusOf(answers[q])]++);
  return out;
}

/** Question numbers grouped by section (sectioned) or one group (mixed), in display order. */
export function groupsOf(view: AttemptView): { label: string; qNos: number[] }[] {
  if (view.displayMode === "mixed") return [{ label: "All questions", qNos: view.questions.map((q) => q.qNo) }];
  return [...view.sections]
    .sort((a, b) => a.order - b.order)
    .map((s) => ({ label: s.subject, qNos: view.questions.filter((q) => q.subject === s.subject).map((q) => q.qNo) }))
    .filter((g) => g.qNos.length > 0);
}

export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export const fmt2 = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
