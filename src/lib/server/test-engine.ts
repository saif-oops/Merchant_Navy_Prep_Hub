import "server-only";
import { MongoServerError, ObjectId } from "mongodb";
import { getCartCatalogue } from "@/lib/data";
import {
  OPTION_KEYS,
  VIOLATION_TYPES,
  type ViolationType,
  type AttemptView,
  type OptionKey,
  type ResultSummary,
  type SavePayload,
  type ScoreLine,
  type SubmitReason,
  type TestOverview,
} from "@/lib/test-types";
import { getDb, type StudentDoc } from "./db";
import type { AnswerDoc, AttemptDoc, AttemptResult, QuestionDoc, QuestionResult, TestDoc } from "./test-models";

/** In-flight saves that arrive just after the deadline are still applied (times are clamped). */
export const SAVE_GRACE_MS = 10_000;
/** Browser timestamps follow the server clock; allow this much drift at the deadline. */
const CLOCK_DRIFT_MS = 2_000;
const MAX_VISITS_PER_QUESTION = 300;

export const demoTestsEnabled = () => process.env.DEMO_TESTS === "true";

/** A test students may see: demo only with DEMO_TESTS=true, never when its exam is draft. */
export async function loadTest(code: string): Promise<TestDoc | null> {
  if (!/^[A-Z0-9-]{3,40}$/.test(code)) return null;
  const { tests, exams } = await getDb();
  const test = await tests.findOne({ code });
  if (!test) return null;
  if (test.isDemo) return demoTestsEnabled() ? test : null;
  const exam = await exams.findOne({ slug: test.examSlug }, { projection: { status: 1 } });
  return exam?.status === "active" ? test : null;
}

/** Free tests: any student. Paid: the product itself or a bundle containing it was purchased. */
export async function hasAccess(student: StudentDoc, test: TestDoc): Promise<boolean> {
  if (test.access === "free") return true;
  if (!test.productSlug) return false;
  const catalogue = await getCartCatalogue();
  return student.purchases.some((slug) => catalogue.find((p) => p.slug === slug)?.covers.includes(test.productSlug!));
}

/* ---------------- scoring ---------------- */

const cents = (n: number) => Math.round(n * 100);

function clampedSeconds(a: AnswerDoc, from: Date, to: Date): number {
  let ms = 0;
  for (const v of a.visits) {
    const start = Math.max(new Date(v.enteredAt).getTime(), from.getTime());
    const end = Math.min(new Date(v.leftAt).getTime(), to.getTime());
    if (end > start) ms += end - start;
  }
  return ms / 1000;
}

function emptyLine(): ScoreLine {
  return { totalQuestions: 0, attempted: 0, correct: 0, wrong: 0, skipped: 0, marks: 0, timeSpentSeconds: 0 };
}

export function scoreAttempt(a: AttemptDoc, test: Pick<TestDoc, "totalMarks" | "durationMinutes">, submittedAt: Date): AttemptResult {
  const answers = new Map(a.answers.map((x) => [x.qNo, x]));
  const overall = emptyLine();
  let overallCents = 0;
  const subjects = new Map<string, ScoreLine & { cents: number }>();
  const questions: QuestionResult[] = a.questionSnapshot.map((q) => {
    const ans = answers.get(q.qNo);
    const selected = ans?.selected ?? null;
    const status = selected === null ? "skipped" : selected === q.correctOption ? "correct" : "wrong";
    const awarded = status === "correct" ? cents(q.marks) : status === "wrong" ? -cents(q.negativeMarks) : 0;
    const time = ans ? clampedSeconds(ans, a.startedAt, submittedAt) : 0;
    const s = subjects.get(q.subject) ?? { ...emptyLine(), cents: 0 };
    for (const line of [overall, s]) {
      line.totalQuestions++;
      line.timeSpentSeconds += time;
      if (status === "skipped") line.skipped++;
      else {
        line.attempted++;
        line[status]++;
      }
    }
    s.cents += awarded;
    overallCents += awarded;
    subjects.set(q.subject, s);
    return {
      qNo: q.qNo,
      subject: q.subject,
      selected,
      correctOption: q.correctOption,
      status,
      marksAwarded: awarded / 100,
      timeSpentSeconds: time,
      visits: ans?.visits.length ?? 0,
      firstAnsweredAt: ans?.firstAnsweredAt ?? null,
      lastChangedAt: ans?.lastChangedAt ?? null,
    };
  });
  overall.marks = overallCents / 100;
  const timeUsedSeconds = Math.max(0, (submittedAt.getTime() - a.startedAt.getTime()) / 1000);
  return {
    totalMarks: test.totalMarks,
    overall: {
      ...overall,
      percentage: test.totalMarks ? (overall.marks / test.totalMarks) * 100 : 0,
      accuracy: overall.attempted ? (overall.correct / overall.attempted) * 100 : 0,
      attemptRate: overall.totalQuestions ? (overall.attempted / overall.totalQuestions) * 100 : 0,
      timeUsedSeconds,
      unusedSeconds: Math.max(0, test.durationMinutes * 60 - timeUsedSeconds),
    },
    subjects: [...subjects].map(([subject, { cents: c, ...line }]) => ({ subject, ...line, marks: c / 100 })),
    questions,
  };
}

/** Submit once. Retries if a save changed the attempt while scoring, so no answer is missed. */
export async function submitAttempt(id: ObjectId, reason: SubmitReason): Promise<AttemptDoc | null> {
  const { attempts, tests } = await getDb();
  for (let i = 0; i < 5; i++) {
    const a = await attempts.findOne({ _id: id });
    if (!a || a.status === "submitted") return a;
    const test = await tests.findOne({ code: a.testCode });
    if (!test) return null;
    const now = new Date();
    const timeUp = now >= a.deadlineAt;
    const submittedAt = timeUp ? a.deadlineAt : now;
    const finalReason: SubmitReason = timeUp ? "time-up" : reason === "time-up" ? "manual" : reason;
    const done = await attempts.findOneAndUpdate(
      { _id: id, status: "in-progress", rev: a.rev },
      {
        $set: {
          status: "submitted",
          submittedAt,
          submitReason: finalReason,
          result: scoreAttempt(a, test, submittedAt),
        },
        $inc: { rev: 1 },
      },
      { returnDocument: "after" },
    );
    if (done) return done;
  }
  throw new Error(`Could not submit attempt ${id}`);
}

/** Any attempt past its deadline counts as submitted, even if the browser was closed. */
export async function finalizeExpired(studentId: ObjectId): Promise<void> {
  const { attempts } = await getDb();
  const expired = await attempts
    .find({ studentId, status: "in-progress", deadlineAt: { $lte: new Date() } }, { projection: { _id: 1 } })
    .toArray();
  for (const a of expired) await submitAttempt(a._id, "time-up");
}

/* ---------------- overview & start ---------------- */

export async function testOverview(student: StudentDoc, test: TestDoc): Promise<TestOverview> {
  const { attempts, exams, questions } = await getDb();
  await finalizeExpired(student._id);
  const [list, exam, questionCount, access] = await Promise.all([
    attempts
      .find({ studentId: student._id, testCode: test.code }, { projection: { status: 1, submittedAt: 1 } })
      .sort({ attemptNo: -1 })
      .toArray(),
    exams.findOne({ slug: test.examSlug }),
    questions.countDocuments({ testCode: test.code }),
    hasAccess(student, test),
  ]);
  const inProgress = list.find((a) => a.status === "in-progress") ?? null;
  const lastSubmitted = list.find((a) => a.status === "submitted") ?? null;
  const live = test.status === "live" && questionCount > 0;
  // Demo tests (development only) can be retaken any number of times.
  return {
    code: test.code,
    title: test.title,
    examName: exam?.name ?? "Demo",
    durationMinutes: test.durationMinutes,
    totalQuestions: test.totalQuestions,
    totalMarks: test.totalMarks,
    displayMode: test.displayMode,
    sections: test.sections,
    instructions: test.instructions,
    expectedCutoff: exam?.expectedCutoff ?? null,
    attemptsAllowed: test.attemptsAllowed,
    attemptsUsed: list.length,
    maxViolations: test.maxViolations,
    // A test already started can always be finished, even if it was unpublished meanwhile; a taken one shows its result.
    access: inProgress
      ? "ok"
      : !live
        ? lastSubmitted
          ? "used"
          : "unavailable"
        : !access
          ? "buy"
          : test.isDemo || list.length < test.attemptsAllowed
            ? "ok"
            : "used",
    productSlug: test.productSlug,
    inProgressAttemptId: inProgress ? String(inProgress._id) : null,
    lastSubmittedAttemptId: lastSubmitted ? String(lastSubmitted._id) : null,
  };
}

export type StartResult = { ok: true; attemptId: string } | { ok: false; code: TestOverview["access"]; error: string };

export async function startAttempt(student: StudentDoc, test: TestDoc): Promise<StartResult> {
  const overview = await testOverview(student, test);
  if (overview.inProgressAttemptId && overview.access === "ok") return { ok: true, attemptId: overview.inProgressAttemptId };
  if (overview.access === "unavailable") return { ok: false, code: "unavailable", error: "This test is not available yet." };
  if (overview.access === "buy") return { ok: false, code: "buy", error: "Buy this test series to take this test." };
  if (overview.access === "used") return { ok: false, code: "used", error: "You have used all attempts for this test." };

  const { attempts, questions } = await getDb();
  const snapshot = await questions.find({ testCode: test.code }, { projection: { _id: 0 } }).sort({ qNo: 1 }).toArray();
  const now = new Date();
  const doc: AttemptDoc = {
    _id: new ObjectId(),
    studentId: student._id,
    testCode: test.code,
    examSlug: test.examSlug,
    attemptNo: overview.attemptsUsed + 1,
    startedAt: now,
    deadlineAt: new Date(now.getTime() + test.durationMinutes * 60_000),
    submittedAt: null,
    submitReason: null,
    status: "in-progress",
    currentQNo: snapshot[0].qNo,
    questionSnapshot: snapshot as QuestionDoc[],
    answers: snapshot.map((q) => ({
      qNo: q.qNo,
      selected: null,
      markedForReview: false,
      visits: [],
      firstAnsweredAt: null,
      lastChangedAt: null,
    })),
    violations: [],
    result: null,
    rev: 0,
  };
  try {
    await attempts.insertOne(doc);
    return { ok: true, attemptId: String(doc._id) };
  } catch (err) {
    // Two parallel starts: the other one created this attempt number; resume it.
    if (!(err instanceof MongoServerError && err.code === 11000)) throw err;
    const again = await testOverview(student, test);
    if (again.inProgressAttemptId) return { ok: true, attemptId: again.inProgressAttemptId };
    return { ok: false, code: "used", error: "You have used all attempts for this test." };
  }
}

/* ---------------- attempt read / save ---------------- */

/**
 * The student's own attempt; expired attempts are submitted first.
 * Save/submit pass `graceMs` so a final payload sent right at time-up is applied before scoring.
 */
export async function loadOwnAttempt(student: StudentDoc, id: string, graceMs = 0): Promise<AttemptDoc | null> {
  if (!/^[a-f0-9]{24}$/.test(id)) return null;
  const { attempts } = await getDb();
  const a = await attempts.findOne({ _id: new ObjectId(id), studentId: student._id });
  if (!a) return null;
  if (a.status === "in-progress" && Date.now() >= a.deadlineAt.getTime() + graceMs) return submitAttempt(a._id, "time-up");
  return a;
}

/** Questions without correct answers or solutions. */
export async function attemptView(a: AttemptDoc, student: StudentDoc): Promise<AttemptView> {
  const { tests } = await getDb();
  const test = await tests.findOne({ code: a.testCode }, { projection: { title: 1, displayMode: 1, sections: 1, maxViolations: 1 } });
  return {
    id: String(a._id),
    testCode: a.testCode,
    title: test?.title ?? a.testCode,
    studentName: student.name,
    studentPhoneLast4: student.phone.slice(-4),
    maxViolations: test?.maxViolations ?? DEFAULT_MAX_VIOLATIONS,
    violationCount: a.violations.length,
    status: a.status,
    displayMode: test?.displayMode ?? "mixed",
    sections: test?.sections ?? [],
    startedAt: a.startedAt.toISOString(),
    deadlineAt: a.deadlineAt.toISOString(),
    serverNow: new Date().toISOString(),
    currentQNo: a.currentQNo,
    questions: a.questionSnapshot.map((q) => ({
      qNo: q.qNo,
      subject: q.subject,
      text: q.text,
      image: q.image,
      options: q.options,
      marks: q.marks,
      negativeMarks: q.negativeMarks,
    })),
    answers: a.answers.map((x) => ({
      qNo: x.qNo,
      selected: x.selected,
      markedForReview: x.markedForReview,
      visits: x.visits,
      firstAnsweredAt: x.firstAnsweredAt?.toISOString() ?? null,
      lastChangedAt: x.lastChangedAt?.toISOString() ?? null,
    })),
  };
}

function parseTime(v: unknown, min: number, max: number): number | null {
  if (typeof v !== "string" || v.length > 40) return null;
  const t = Date.parse(v);
  return Number.isFinite(t) ? Math.min(Math.max(t, min), max) : null;
}

/** Validate a save from the browser and merge it into the attempt. Returns the latest attempt. */
export async function applySave(a: AttemptDoc, raw: unknown): Promise<AttemptDoc | null> {
  const { attempts } = await getDb();
  const body = (raw && typeof raw === "object" ? raw : {}) as Partial<SavePayload>;
  const changes = Array.isArray(body.changes) ? body.changes.slice(0, 500) : [];
  const visits = Array.isArray(body.visits) ? body.visits.slice(0, 500) : [];

  // Times in the payload come from the browser and cannot be trusted on their own. The server's receive time
  // bounds them: no change can have happened after the server received it, nor before the attempt started.
  const receivedAt = Date.now();
  for (let i = 0; i < 5; i++) {
    const now = Date.now();
    if (a.status !== "in-progress") return a;
    // Received after deadline + grace: rejected whatever changedAt the browser claims.
    if (receivedAt > a.deadlineAt.getTime() + SAVE_GRACE_MS) return submitAttempt(a._id, "time-up");
    const min = a.startedAt.getTime();
    const max = Math.min(receivedAt, a.deadlineAt.getTime());
    const answers = new Map(a.answers.map((x) => [x.qNo, { ...x, visits: [...x.visits] }]));

    // A change made after time ran out is ignored (small allowance for clock drift), not moved back to the deadline.
    // The claimed time is first capped at the receive time, so a browser clock running ahead cannot drop a change
    // that really arrived before the deadline. A change received after the grace window never gets here (see above).
    const latest = a.deadlineAt.getTime() + CLOCK_DRIFT_MS;
    const sorted = changes
      .filter((c) => {
        const raw = typeof c?.changedAt === "string" ? Date.parse(c.changedAt) : NaN;
        return Number.isFinite(raw) && Math.min(raw, receivedAt) <= latest;
      })
      .map((c) => ({ c, t: parseTime(c?.changedAt, min, max) }))
      .filter((x): x is { c: NonNullable<typeof x.c>; t: number } => x.t !== null)
      .sort((x, y) => x.t - y.t);
    for (const { c, t } of sorted) {
      const ans = answers.get(Number(c.qNo));
      const selected = c.selected === null ? null : OPTION_KEYS.includes(c.selected as OptionKey) ? (c.selected as OptionKey) : undefined;
      if (!ans || selected === undefined || typeof c.markedForReview !== "boolean") continue;
      if (ans.lastChangedAt && t < ans.lastChangedAt.getTime()) continue; // stale retry
      const at = new Date(t);
      if (selected !== null && !ans.firstAnsweredAt) ans.firstAnsweredAt = at;
      ans.selected = selected;
      ans.markedForReview = c.markedForReview;
      ans.lastChangedAt = at;
    }

    for (const v of visits) {
      const ans = answers.get(Number(v?.qNo));
      const enteredAt = parseTime(v?.enteredAt, min, max);
      const leftAt = parseTime(v?.leftAt, min, max);
      if (!ans || typeof v.id !== "string" || v.id.length > 40 || enteredAt === null || leftAt === null || leftAt < enteredAt) continue;
      const existing = ans.visits.find((x) => x.id === v.id);
      if (existing) {
        if (leftAt > Date.parse(existing.leftAt)) existing.leftAt = new Date(leftAt).toISOString();
      } else if (ans.visits.length < MAX_VISITS_PER_QUESTION) {
        ans.visits.push({ id: v.id, enteredAt: new Date(enteredAt).toISOString(), leftAt: new Date(leftAt).toISOString() });
      }
    }

    const currentQNo = answers.has(Number(body.currentQNo)) ? Number(body.currentQNo) : a.currentQNo;
    const updated = await attempts.findOneAndUpdate(
      { _id: a._id, status: "in-progress", rev: a.rev },
      { $set: { answers: [...answers.values()], currentQNo }, $inc: { rev: 1 } },
      { returnDocument: "after" },
    );
    if (updated) {
      return now >= updated.deadlineAt.getTime() ? submitAttempt(updated._id, "time-up") : updated;
    }
    const fresh = await attempts.findOne({ _id: a._id });
    if (!fresh) return null;
    a = fresh;
  }
  throw new Error(`Could not save attempt ${a._id}`);
}

/* ---------------- violations ---------------- */

export const DEFAULT_MAX_VIOLATIONS = 3;
/** Events closer together than this are one event (e.g. window blur + tab hidden from one Alt+Tab). */
const VIOLATION_DEDUPE_MS = 1500;
/** Events right after the start are ignored (the full-screen switch itself can fire blur). */
const VIOLATION_START_GRACE_MS = 2000;

export type ViolationOutcome = { attempt: AttemptDoc; counted: boolean; max: number };

/**
 * Record one anti-cheating event. Atomic: the attempt is only changed if no other write happened in between,
 * so two events at once cannot both slip under the limit. Reaching the limit submits the attempt.
 */
export async function recordViolation(a: AttemptDoc, rawType: unknown): Promise<ViolationOutcome | null> {
  const { attempts, tests } = await getDb();
  const type = VIOLATION_TYPES.includes(rawType as ViolationType) ? (rawType as ViolationType) : null;
  const test = await tests.findOne({ code: a.testCode }, { projection: { maxViolations: 1 } });
  const max = Math.max(1, test?.maxViolations ?? DEFAULT_MAX_VIOLATIONS);
  if (!type) return { attempt: a, counted: false, max };

  for (let i = 0; i < 5; i++) {
    if (a.status !== "in-progress") return { attempt: a, counted: false, max };
    const now = new Date();
    const last = a.violations.at(-1);
    const tooSoon =
      now.getTime() - a.startedAt.getTime() < VIOLATION_START_GRACE_MS ||
      (last !== undefined && now.getTime() - last.at.getTime() < VIOLATION_DEDUPE_MS);
    if (tooSoon || now >= a.deadlineAt) return { attempt: a, counted: false, max };

    const updated = await attempts.findOneAndUpdate(
      { _id: a._id, status: "in-progress", rev: a.rev },
      { $push: { violations: { type, at: now } }, $inc: { rev: 1 } },
      { returnDocument: "after" },
    );
    if (updated) {
      if (updated.violations.length >= max) {
        const submitted = await submitAttempt(updated._id, "violations");
        return submitted ? { attempt: submitted, counted: true, max } : null;
      }
      return { attempt: updated, counted: true, max };
    }
    const fresh = await attempts.findOne({ _id: a._id });
    if (!fresh) return null;
    a = fresh;
  }
  throw new Error(`Could not record violation for attempt ${a._id}`);
}

export async function resultSummary(a: AttemptDoc): Promise<ResultSummary | null> {
  if (a.status !== "submitted" || !a.result) return null;
  const { tests } = await getDb();
  const test = await tests.findOne({ code: a.testCode }, { projection: { title: 1 } });
  return {
    testCode: a.testCode,
    title: test?.title ?? a.testCode,
    submitReason: a.submitReason ?? "manual",
    submittedAt: (a.submittedAt ?? a.deadlineAt).toISOString(),
    totalMarks: a.result.totalMarks,
    overall: a.result.overall,
    subjects: a.result.subjects,
  };
}
