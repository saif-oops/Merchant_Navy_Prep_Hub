import "server-only";
import { getCartCatalogue } from "@/lib/data";
import type {
  AccuracyPoint,
  HeatLevel,
  HeatTopic,
  ReportHeatmap,
  HistoryPoint,
  ReportCutoff,
  ReportData,
  ReportSubjectRow,
  ReportTier,
  ReportTimeRow,
  StrategyFocus,
} from "@/lib/report-types";
import { getDb, type StudentDoc } from "./db";
import type { AttemptDoc, ExamDoc, TestDoc } from "./test-models";

/** Parts of the test the accuracy chart is split into. */
const INTERVALS = 6;
/** Free reports show this many subject rows of the time analysis. */
const FREE_TIME_ROWS = 2;
/** Demo only: this demo test shows the full (paid) report so both views can be checked. */
const DEMO_FULL_REPORT = "DEMO-MIXED";

const round2 = (n: number) => Math.round(n * 100) / 100;
const roundQuarter = (n: number) => Math.round(n * 4) / 4;
const minutes = (s: number) => Math.round(s / 60);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const fmt = (n: number) => String(round2(n));
const marksText = (n: number) => `${fmt(n)} mark${n === 1 ? "" : "s"}`;
/** Tests of 20 minutes or more talk in minutes; shorter ones in minutes and seconds. */
const isLong = (durationMinutes: number) => durationMinutes >= 20;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
function durText(seconds: number, long: boolean): string {
  const s = Math.max(0, Math.round(seconds));
  if (long) return plural(Math.round(s / 60), "min").replace(/mins$/, "min");
  const m = Math.floor(s / 60);
  return m ? `${m}m ${String(s % 60).padStart(2, "0")}s` : `${s}s`;
}

/** Paid product for this exam, if any (for "Upgrade Now" and for checking what the student owns). */
async function examProductSlug(examSlug: string): Promise<string | null> {
  const { tests } = await getDb();
  const paid = await tests.findOne({ examSlug, access: "paid", productSlug: { $ne: null } }, { projection: { productSlug: 1 } });
  return paid?.productSlug ?? null;
}

async function tierFor(student: StudentDoc, test: TestDoc, productSlug: string | null): Promise<ReportTier> {
  if (test.access === "paid" || test.code === DEMO_FULL_REPORT) return "full";
  if (!productSlug) return "free";
  // A student who bought the paid series for this exam gets full reports for its free tests too.
  const catalogue = await getCartCatalogue();
  const owns = student.purchases.some((slug) => catalogue.find((p) => p.slug === slug)?.covers.includes(productSlug));
  return owns ? "full" : "free";
}

function cutoffFor(exam: ExamDoc | null, test: TestDoc, marks: number): ReportCutoff | null {
  const c = exam?.expectedCutoff;
  // Cutoffs are given for the exam's full paper; skip them if this test has a different total.
  if (!c || !exam?.totalMarks || exam.totalMarks !== test.totalMarks) return null;
  const min = c.minMarks;
  const max = c.maxMarks;
  let status: ReportCutoff["status"] = null;
  if (min !== null) {
    if (marks < min) status = "below";
    else if (max !== null && marks <= max) status = "within";
    else status = "above";
  }
  return { text: c.text, minMarks: min, maxMarks: max, status };
}

function subjectOrder(test: TestDoc, a: AttemptDoc): string[] {
  const fromSections = [...test.sections].sort((x, y) => x.order - y.order).map((s) => s.subject);
  const seen = new Set(fromSections);
  for (const q of a.questionSnapshot) {
    if (!seen.has(q.subject)) {
      seen.add(q.subject);
      fromSections.push(q.subject);
    }
  }
  const used = new Set(a.questionSnapshot.map((q) => q.subject));
  return fromSections.filter((s) => used.has(s));
}

function accuracyPoints(a: AttemptDoc, durationSeconds: number, long: boolean): AccuracyPoint[] {
  const result = a.result!;
  const step = durationSeconds / INTERVALS;
  const start = a.startedAt.getTime();
  const points = Array.from({ length: INTERVALS }, (_, i) => ({
    label: long ? `${minutes(i * step)}-${minutes((i + 1) * step)} min` : `${clock(i * step)}-${clock((i + 1) * step)}`,
    correct: 0,
    answered: 0,
  }));
  for (const q of result.questions) {
    if (q.status === "skipped" || !q.lastChangedAt) continue;
    const at = (new Date(q.lastChangedAt).getTime() - start) / 1000;
    const i = Math.min(INTERVALS - 1, Math.max(0, Math.floor(at / step)));
    points[i].answered++;
    if (q.status === "correct") points[i].correct++;
  }
  return points.map((p) => ({
    label: p.label,
    answered: p.answered,
    accuracy: p.answered ? round2((p.correct / p.answered) * 100) : null,
  }));
}

async function historyFor(a: AttemptDoc, totalMarks: number): Promise<HistoryPoint[]> {
  const { attempts, tests } = await getDb();
  const list = await attempts
    .find(
      // Same exam and same total, so the scores are comparable.
      { studentId: a.studentId, examSlug: a.examSlug, status: "submitted", "result.totalMarks": totalMarks },
      { projection: { testCode: 1, submittedAt: 1, "result.overall.marks": 1, "result.totalMarks": 1 } },
    )
    .sort({ submittedAt: 1 })
    .limit(20)
    .toArray();
  const titles = new Map(
    (await tests.find({ code: { $in: list.map((x) => x.testCode) } }, { projection: { code: 1, testNo: 1, access: 1 } }).toArray()).map(
      (t) => [t.code, t.access === "free" ? `Free ${t.testNo}` : `Mock ${t.testNo}`],
    ),
  );
  const seen = new Map<string, number>();
  return list.map((x) => {
    const base = titles.get(x.testCode) ?? x.testCode;
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return {
    label: n > 1 ? `${base} (${n})` : base,
    testCode: x.testCode,
    marks: round2(x.result?.overall.marks ?? 0),
    totalMarks: x.result?.totalMarks ?? 0,
    submittedAt: (x.submittedAt ?? new Date()).toISOString(),
    };
  });
}

/** Accuracy at or above this (in %) counts as strong. */
const STRONG_ACCURACY = 60;
/** Study order: the most urgent kind of chapter first. */
const LEVEL_ORDER: HeatLevel[] = ["weak-slow", "weak-fast", "not-tried", "strong-slow", "strong-fast"];

function heatmapFor(a: AttemptDoc, test: TestDoc, order: string[]): ReportHeatmap {
  const r = a.result!;
  const results = new Map(r.questions.map((q) => [q.qNo, q]));
  const byChapter = a.questionSnapshot.some((q) => q.topic?.trim());
  const totalQs = a.questionSnapshot.length || 1;
  // Suggested time per question: the section's suggested time, else the test time shared out evenly.
  const idealPerQuestion = (subject: string) => {
    const section = test.sections.find((s) => s.subject === subject);
    const count = a.questionSnapshot.filter((q) => q.subject === subject).length || 1;
    return section?.idealTimeMinutes ? (section.idealTimeMinutes * 60) / count : (test.durationMinutes * 60) / totalQs;
  };

  const subjects = order.map((subject) => {
    const groups = new Map<string, typeof a.questionSnapshot>();
    for (const q of a.questionSnapshot.filter((x) => x.subject === subject)) {
      const name = (byChapter && q.topic?.trim()) || (byChapter ? "Other" : subject);
      groups.set(name, [...(groups.get(name) ?? []), q]);
    }
    const ideal = idealPerQuestion(subject);
    const topics: HeatTopic[] = [...groups].map(([topic, qs]) => {
      let attempted = 0, correct = 0, seconds = 0, marks = 0, maxMarks = 0, negativeLost = 0;
      for (const q of qs) {
        const res = results.get(q.qNo);
        maxMarks += q.marks;
        marks += res?.marksAwarded ?? 0;
        if (!res || res.status === "skipped") continue;
        attempted++;
        seconds += res.timeSpentSeconds;
        if (res.status === "correct") correct++;
        else negativeLost += q.negativeMarks;
      }
      const accuracy = attempted ? round2((correct / attempted) * 100) : null;
      const avgSeconds = attempted ? Math.round(seconds / attempted) : 0;
      const strong = accuracy !== null && accuracy >= STRONG_ACCURACY;
      const fast = avgSeconds <= ideal;
      const level: HeatLevel = accuracy === null ? "not-tried" : strong ? (fast ? "strong-fast" : "strong-slow") : fast ? "weak-fast" : "weak-slow";
      return {
        topic,
        subject,
        questions: qs.length,
        attempted,
        correct,
        accuracy,
        avgSeconds,
        idealSeconds: Math.round(ideal),
        marks: round2(marks),
        maxMarks: round2(maxMarks),
        negativeLost: round2(negativeLost),
        level,
      };
    });
    const line = r.subjects.find((s) => s.subject === subject);
    return { subject, negativeLost: round2(topics.reduce((t, x) => t + x.negativeLost, 0)), wrong: line?.wrong ?? 0, topics };
  });

  const all = subjects.flatMap((s) => s.topics);
  const lost = (t: HeatTopic) => t.maxMarks - t.marks;
  const priority = [...all].sort((x, y) => LEVEL_ORDER.indexOf(x.level) - LEVEL_ORDER.indexOf(y.level) || lost(y) - lost(x));
  return {
    byChapter,
    subjects,
    negativeLost: round2(subjects.reduce((t, s) => t + s.negativeLost, 0)),
    wrong: r.overall.wrong,
    priority,
  };
}

async function remainingTests(a: AttemptDoc, test: TestDoc): Promise<number> {
  const { tests, attempts } = await getDb();
  const filter = test.productSlug ? { productSlug: test.productSlug } : { examSlug: test.examSlug, access: test.access };
  const codes = (await tests.find(filter, { projection: { code: 1 } }).toArray()).map((t) => t.code);
  const done = await attempts.distinct("testCode", { studentId: a.studentId, status: "submitted", testCode: { $in: codes } });
  return Math.max(1, codes.length - done.length);
}

/** Rule-based advice, worded like the report design. */
function advice(
  rows: ReportTimeRow[],
  subjects: ReportSubjectRow[],
  points: AccuracyPoint[],
  overallAccuracy: number,
  hasNegative: boolean,
  skipped: number,
  unusedSeconds: number,
  durationSeconds: number,
  long: boolean,
) {
  const recommendations: string[] = [];
  const totalTime = rows.reduce((t, r) => t + r.seconds, 0);
  const avgRate = totalTime ? rows.reduce((t, r) => t + r.marks, 0) / (totalTime / 60) : 0;
  const acc = new Map(subjects.map((s) => [s.subject, s.accuracy]));

  for (const r of rows) {
    const diff = r.seconds - r.idealSeconds;
    const a = acc.get(r.subject);
    if (r.idealSeconds > 0 && diff > 0.2 * r.idealSeconds && r.marksPerMinute < avgRate) {
      recommendations.push(`Reduce ${r.subject} time by about ${durText(long ? Math.max(60, diff) : diff, long)}.`);
    } else if (r.idealSeconds > 0 && -diff > 0.2 * r.idealSeconds && a !== null && a !== undefined && a < 70) {
      recommendations.push(`Allocate about ${durText(long ? Math.max(60, r.idealSeconds) : r.idealSeconds, long)} to ${r.subject}.`);
    }
  }
  if (hasNegative) {
    for (const s of subjects) {
      if (s.accuracy !== null && s.accuracy < 70) recommendations.push(`Focus on accuracy in ${s.subject}; avoid guessing.`);
    }
  } else if (skipped > 0) {
    recommendations.push("There is no negative marking: attempt every question.");
  }
  if (unusedSeconds > 0.03 * durationSeconds) {
    recommendations.push(`Use the remaining ${durText(unusedSeconds, long)} to review doubtful questions.`);
  }
  const last = points.at(-1)?.accuracy;
  if (last !== null && last !== undefined && last <= overallAccuracy - 10) {
    recommendations.push("Accuracy drops at the end: practise full-length mocks for stamina.");
  }
  if (!recommendations.length) recommendations.push("Keep the same time plan and aim to attempt a few more questions with the same accuracy.");
  return recommendations.slice(0, 6);
}

/** Build the report for a submitted attempt. Returns null if the attempt is not submitted. */
export async function buildReport(a: AttemptDoc, student: StudentDoc): Promise<ReportData | null> {
  if (a.status !== "submitted" || !a.result) return null;
  const { tests, exams } = await getDb();
  const test = await tests.findOne({ code: a.testCode });
  if (!test) return null;
  const exam = await exams.findOne({ slug: test.examSlug });
  const productSlug = test.productSlug ?? (await examProductSlug(test.examSlug));
  const tier = await tierFor(student, test, productSlug);

  const r = a.result;
  const durationSeconds = test.durationMinutes * 60;
  const order = subjectOrder(test, a);

  /* Subject table */
  const subjects: ReportSubjectRow[] = order.map((subject) => {
    const line = r.subjects.find((s) => s.subject === subject);
    const maxMarks = a.questionSnapshot.filter((q) => q.subject === subject).reduce((t, q) => t + q.marks, 0);
    const attempted = (line?.correct ?? 0) + (line?.wrong ?? 0);
    return {
      subject,
      totalQuestions: line?.totalQuestions ?? 0,
      correct: line?.correct ?? 0,
      wrong: line?.wrong ?? 0,
      skipped: line?.skipped ?? 0,
      marks: round2(line?.marks ?? 0),
      maxMarks: round2(maxMarks),
      accuracy: attempted ? round2(((line?.correct ?? 0) / attempted) * 100) : null,
    };
  });

  /* Time management */
  const totalQs = a.questionSnapshot.length || 1;
  const timeRows: ReportTimeRow[] = order.map((subject) => {
    const seconds = r.questions.filter((q) => q.subject === subject).reduce((t, q) => t + q.timeSpentSeconds, 0);
    const marks = subjects.find((s) => s.subject === subject)?.marks ?? 0;
    const section = test.sections.find((s) => s.subject === subject);
    const count = a.questionSnapshot.filter((q) => q.subject === subject).length;
    const idealSeconds = section?.idealTimeMinutes ? section.idealTimeMinutes * 60 : durationSeconds * (count / totalQs);
    return {
      subject,
      seconds: Math.round(seconds),
      share: round2(durationSeconds ? (seconds / durationSeconds) * 100 : 0),
      marks,
      marksPerMinute: seconds > 0 ? round2(marks / (seconds / 60)) : 0,
      idealSeconds: Math.round(idealSeconds),
    };
  });

  const o = r.overall;
  const overall = {
    marks: round2(o.marks),
    percentage: round2(o.percentage),
    accuracy: round2(o.accuracy),
    attemptRate: round2(o.attemptRate),
    attempted: o.attempted,
    correct: o.correct,
    wrong: o.wrong,
    skipped: o.skipped,
    timeUsedSeconds: Math.round(o.timeUsedSeconds),
    unusedSeconds: Math.round(o.unusedSeconds),
  };
  const cutoff = cutoffFor(exam, test, overall.marks);
  const upgradeHref = productSlug ? `/test-series/${productSlug}` : "/test-series";

  const review = a.questionSnapshot.map((q) => {
    const res = r.questions.find((x) => x.qNo === q.qNo);
    return {
      qNo: q.qNo,
      subject: q.subject,
      text: q.text,
      image: q.image,
      options: q.options,
      selected: res?.selected ?? null,
      correctOption: q.correctOption,
      status: res?.status ?? "skipped",
      marksAwarded: res?.marksAwarded ?? 0,
      timeSpentSeconds: Math.round(res?.timeSpentSeconds ?? 0),
      solutionText: q.solutionText,
      solutionImage: q.solutionImage,
    };
  });

  const base: ReportData = {
    attemptId: String(a._id),
    tier,
    testCode: test.code,
    title: test.title,
    examName: exam?.name ?? "Demo",
    studentName: student.name,
    studentPhoneLast4: student.phone.slice(-4),
    startedAt: a.startedAt.toISOString(),
    submittedAt: (a.submittedAt ?? a.deadlineAt).toISOString(),
    submitReason: a.submitReason ?? "manual",
    durationMinutes: test.durationMinutes,
    totalQuestions: test.totalQuestions,
    totalMarks: test.totalMarks,
    overall,
    subjects,
    cutoff,
    time: {
      rows: tier === "full" ? timeRows : timeRows.slice(0, FREE_TIME_ROWS),
      lockedRows: tier === "full" ? 0 : Math.max(0, timeRows.length - FREE_TIME_ROWS),
      usedSeconds: tier === "full" ? overall.timeUsedSeconds : null,
      unusedSeconds: tier === "full" ? overall.unusedSeconds : null,
    },
    upgradeHref,
    full: null,
    review,
  };
  if (tier === "free") return base;

  /* Full report only */
  const long = isLong(test.durationMinutes);
  const points = accuracyPoints(a, durationSeconds, long);
  const withData = points.filter((p) => p.accuracy !== null);
  const lowest = withData.reduce<AccuracyPoint | null>((m, p) => (m === null || p.accuracy! < m.accuracy! ? p : m), null);
  const highest = withData.reduce<AccuracyPoint | null>((m, p) => (m === null || p.accuracy! > m.accuracy! ? p : m), null);

  const history = await historyFor(a, test.totalMarks);
  const first = history[0]?.marks;
  const last = history.at(-1)?.marks;
  const improvement = history.length > 1 && first !== undefined && last !== undefined ? round2(last - first) : null;
  const improvementPercent = improvement !== null && first ? round2((improvement / first) * 100) : null;

  const byTime = [...timeRows].sort((x, y) => y.seconds - x.seconds);
  const insights: string[] = [];
  if (byTime.length) {
    const hi = byTime[0];
    insights.push(`Highest time: ${hi.subject} (${durText(hi.seconds, long)}, ${fmt(hi.share)}%)`);
    const lo = byTime.at(-1)!;
    if (byTime.length > 1) insights.push(`Lowest time: ${lo.subject} (${durText(lo.seconds, long)}, ${fmt(lo.share)}%)`);
  }
  insights.push(
    `Effective time utilisation: ${durText(overall.timeUsedSeconds, long)} (${fmt(durationSeconds ? (overall.timeUsedSeconds / durationSeconds) * 100 : 0)}%)`,
  );
  insights.push(`Unused time: ${durText(overall.unusedSeconds, long)} (${fmt(durationSeconds ? (overall.unusedSeconds / durationSeconds) * 100 : 0)}%)`);

  const lost = subjects.map((s) => ({ subject: s.subject, marksLost: round2(s.maxMarks - s.marks) })).sort((x, y) => y.marksLost - x.marksLost);
  const bestAcc = subjects.filter((s) => s.accuracy !== null).sort((x, y) => y.accuracy! - x.accuracy!)[0];
  const takeaways: string[] = [];
  if (bestAcc) takeaways.push(`Best accuracy in ${bestAcc.subject} (${fmt(bestAcc.accuracy!)}%).`);
  if (lost[0] && lost[0].marksLost > 0) takeaways.push(`Most marks lost in ${lost[0].subject} (${marksText(lost[0].marksLost)}).`);
  takeaways.push(`Overall accuracy ${fmt(overall.accuracy)}% with ${plural(overall.attempted, "question")} attempted out of ${test.totalQuestions}.`);
  if (overall.unusedSeconds >= (long ? 60 : 10)) takeaways.push(`${durText(overall.unusedSeconds, long)} remained unused.`);
  else takeaways.push("You used almost all of the available time.");

  const hasNegative = a.questionSnapshot.some((q) => q.negativeMarks > 0);
  const recommendations = advice(timeRows, subjects, points, overall.accuracy, hasNegative, overall.skipped, overall.unusedSeconds, durationSeconds, long);

  const cutoffGap = cutoff?.minMarks !== null && cutoff?.minMarks !== undefined ? round2(Math.max(0, cutoff.minMarks - overall.marks)) : null;
  const remaining = await remainingTests(a, test);
  const step = Math.max(test.totalMarks * 0.025, cutoffGap ? cutoffGap / remaining : 0);
  const nextTarget = Math.min(test.totalMarks, roundQuarter(overall.marks + step));
  const focus: StrategyFocus[] = lost
    .filter((l) => l.marksLost > 0)
    .slice(0, 3)
    .map((l) => {
      const s = subjects.find((x) => x.subject === l.subject)!;
      const recover = Math.max(1, roundQuarter(l.marksLost / 3));
      return { subject: l.subject, marksLost: l.marksLost, target: `Recover about ${marksText(recover)}: aim for ${fmt(Math.min(s.maxMarks, s.marks + recover))}/${fmt(s.maxMarks)}` };
    });
  const plan = timeRows.map((t) => ({ subject: t.subject, minutes: Math.max(1, minutes(t.idealSeconds)) }));

  return {
    ...base,
    full: {
      insights,
      takeaways: takeaways.slice(0, 5),
      recommendations,
      accuracy: { points, average: overall.accuracy, lowest, highest },
      history: { points: history, improvement, improvementPercent },
      heatmap: heatmapFor(a, test, order),
      strategy: { cutoffGap, focus, nextTarget, plan },
    },
  };
}
