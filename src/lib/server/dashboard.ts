import "server-only";
import { courseLabel } from "@/lib/auth";
import { getCartCatalogue, getProducts } from "@/lib/data";
import type { DashboardChapter, DashboardData, DashboardProgress, DashboardSubject, DashboardTest } from "@/lib/dashboard-types";
import { getDb, type StudentDoc } from "./db";
import { listOrders } from "./orders";
import { demoTestsEnabled, finalizeExpired } from "./test-engine";
import type { AttemptDoc, TestDoc } from "./test-models";

const round2 = (n: number) => Math.round(n * 100) / 100;

type AttemptLite = Pick<AttemptDoc, "_id" | "testCode" | "status" | "deadlineAt" | "submittedAt" | "examSlug"> & {
  result: {
    overall: { marks: number; percentage: number; correct: number; wrong: number; skipped: number; accuracy: number };
    totalMarks: number;
    subjects: { subject: string; totalQuestions: number; attempted: number; correct: number }[];
  } | null;
};

/** Everything the student dashboard shows, read in a few queries. */
export async function buildDashboard(student: StudentDoc): Promise<DashboardData> {
  const { tests, exams, questions, attempts } = await getDb();
  await finalizeExpired(student._id);

  const catalogue = await getCartCatalogue();
  // Single series the student owns, directly or through a bundle, in catalogue order.
  const ownedLeaves = new Set(student.purchases.flatMap((slug) => catalogue.find((p) => p.slug === slug)?.covers ?? []));
  const seriesProducts = catalogue.filter((p) => p.kind === "test-series" && ownedLeaves.has(p.slug));

  const [allTests, activeExams, attemptList] = await Promise.all([
    tests
      .find({ $or: [{ productSlug: { $in: [...ownedLeaves] } }, { access: "free" }] })
      .sort({ examSlug: 1, testNo: 1 })
      .toArray(),
    exams.find({}, { projection: { slug: 1, name: 1, status: 1, expectedCutoff: 1, totalMarks: 1 } }).toArray(),
    attempts
      .find(
        { studentId: student._id },
        { projection: { testCode: 1, status: 1, deadlineAt: 1, submittedAt: 1, examSlug: 1, "result.overall": 1, "result.totalMarks": 1, "result.subjects": 1 } },
      )
      .sort({ startedAt: 1 })
      .toArray() as Promise<AttemptLite[]>,
  ]);

  const examBySlug = new Map(activeExams.map((e) => [e.slug, e]));
  const visible = allTests.filter((t) => (t.isDemo ? demoTestsEnabled() : examBySlug.get(t.examSlug)?.status === "active"));
  const withQuestions = new Set(await questions.distinct("testCode", { testCode: { $in: visible.map((t) => t.code) } }));

  const latest = new Map<string, AttemptLite>();
  for (const a of attemptList) latest.set(a.testCode, a);

  const stateOf = (t: TestDoc): DashboardTest => {
    const a = latest.get(t.code);
    const live = t.status === "live" && withQuestions.has(t.code);
    const submitted = attemptList.filter((x) => x.testCode === t.code && x.status === "submitted").at(-1);
    return {
      code: t.code,
      title: t.title,
      state: a?.status === "in-progress" ? "in-progress" : submitted ? "submitted" : live ? "not-started" : "coming-soon",
      durationMinutes: t.durationMinutes,
      totalMarks: t.totalMarks,
      deadlineAt: a?.status === "in-progress" ? a.deadlineAt.toISOString() : null,
      attemptId: a?.status === "in-progress" ? String(a._id) : submitted ? String(submitted._id) : null,
      marks: submitted?.result ? round2(submitted.result.overall.marks) : null,
    };
  };

  const series = seriesProducts.map((p) => ({
    slug: p.slug,
    title: p.title,
    tests: visible.filter((t) => t.productSlug === p.slug).sort((x, y) => x.testNo - y.testNo).map(stateOf),
  }));
  // IMU-CET first, then other exams, demo tests last.
  const rank = (t: TestDoc) => (t.isDemo ? 2 : t.examSlug === "imu-cet" ? 0 : 1);
  const freeTests = visible
    .filter((t) => t.access === "free")
    .sort((x, y) => rank(x) - rank(y) || x.examSlug.localeCompare(y.examSlug) || x.testNo - y.testNo)
    .map(stateOf);

  const titleOf = new Map(allTests.map((t) => [t.code, t]));
  const submittedList = attemptList.filter((a) => a.status === "submitted" && a.result);
  const reports = [...submittedList]
    .reverse()
    .map((a) => ({
      attemptId: String(a._id),
      testCode: a.testCode,
      title: titleOf.get(a.testCode)?.title ?? a.testCode,
      submittedAt: (a.submittedAt ?? a.deadlineAt).toISOString(),
      marks: round2(a.result!.overall.marks),
      totalMarks: a.result!.totalMarks,
      percentage: round2(a.result!.overall.percentage),
      correct: a.result!.overall.correct ?? 0,
      wrong: a.result!.overall.wrong ?? 0,
      skipped: a.result!.overall.skipped ?? 0,
      accuracy: round2(a.result!.overall.accuracy ?? 0),
    }));

  const subjectMap = new Map<string, DashboardSubject>();
  for (const a of submittedList) {
    for (const s of a.result!.subjects ?? []) {
      const x = subjectMap.get(s.subject) ?? { subject: s.subject, questions: 0, attempted: 0, correct: 0, accuracy: 0, attemptRate: 0 };
      x.questions += s.totalQuestions;
      x.attempted += s.attempted;
      x.correct += s.correct;
      subjectMap.set(s.subject, x);
    }
  }
  const subjects = [...subjectMap.values()].map((x) => ({
    ...x,
    accuracy: x.attempted ? round2((x.correct / x.attempted) * 100) : 0,
    attemptRate: x.questions ? round2((x.attempted / x.questions) * 100) : 0,
  }));

  // One chart per exam and paper size, oldest first.
  const groups = new Map<string, DashboardProgress>();
  for (const a of submittedList) {
    const exam = examBySlug.get(a.examSlug);
    const total = a.result!.totalMarks;
    const key = `${a.examSlug}:${total}`;
    const t = titleOf.get(a.testCode);
    const cut = exam?.expectedCutoff?.minMarks ?? null;
    const g = groups.get(key) ?? {
      examName: exam?.name ?? "Demo",
      totalMarks: total,
      cutoffMarks: exam?.totalMarks === total ? cut : null,
      points: [],
    };
    g.points.push({ label: t ? (t.access === "free" ? `Free ${t.testNo}` : `Mock ${t.testNo}`) : a.testCode, marks: round2(a.result!.overall.marks) });
    groups.set(key, g);
  }

  return {
    profile: { name: student.name, email: student.email, course: courseLabel(student.course), phoneLast4: student.phone.slice(-4) },
    series,
    freeTests,
    reports,
    progress: [...groups.values()],
    orders: await ordersWithLogos(student),
    chapters: await chapterSummary(student),
    subjects,
  };
}

/** Accuracy per chapter over the student's submitted tests (latest 200), from the questions as they were taken. */
async function chapterSummary(student: StudentDoc): Promise<DashboardChapter[]> {
  const { attempts } = await getDb();
  const list = await attempts
    .find(
      { studentId: student._id, status: "submitted" },
      { projection: { answers: 1, "questionSnapshot.qNo": 1, "questionSnapshot.subject": 1, "questionSnapshot.topic": 1, "questionSnapshot.correctOption": 1 } },
    )
    .sort({ submittedAt: -1 })
    .limit(200)
    .toArray();
  const by = new Map<string, DashboardChapter>();
  for (const a of list) {
    const picked = new Map(a.answers.map((x) => [x.qNo, x.selected]));
    for (const q of a.questionSnapshot) {
      const sel = picked.get(q.qNo);
      const topic = q.topic?.trim();
      if (!sel || !topic) continue;
      const key = `${q.subject}#${topic}`;
      const c = by.get(key) ?? { subject: q.subject, topic, attempted: 0, correct: 0, accuracy: 0 };
      c.attempted++;
      if (sel === q.correctOption) c.correct++;
      by.set(key, c);
    }
  }
  return [...by.values()]
    .map((c) => ({ ...c, accuracy: Math.round((c.correct / c.attempted) * 100) }))
    .sort((x, y) => x.accuracy - y.accuracy || y.attempted - x.attempted);
}

/** The student's orders with the logos of everything each order covers (a package shows all its companies). */
async function ordersWithLogos(student: StudentDoc) {
  const [orders, products] = await Promise.all([listOrders(student._id), getProducts()]);
  const logosOf = new Map(products.map((p) => [p.slug, p.logos]));
  return orders.map((o) => {
    const seen = new Set<string>();
    const logos = o.items
      .flatMap((i) => logosOf.get(i.slug) ?? [])
      .filter((l) => (seen.has(l.src) ? false : (seen.add(l.src), true)));
    return { ...o, logos };
  });
}
