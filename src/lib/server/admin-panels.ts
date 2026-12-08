import "server-only";
import { ObjectId } from "mongodb";
import { courseLabel, normalisePhone, validatePhone } from "@/lib/auth";
import type {
  AdminOrderRow,
  AdminOrdersData,
  AdminOverview,
  AdminQuestionStat,
  AdminResultRow,
  AdminStudentRow,
  AdminStudentsPage,
  AdminTestResults,
} from "@/lib/admin-panel-types";
import { getCartCatalogue } from "@/lib/data";
import { getDb, type OrderDoc, type StudentDoc } from "./db";
import { sheetText } from "./sheet-sync";
import type { OptionKey } from "@/lib/test-types";
import type { AttemptDoc } from "./test-models";

const IST_MS = 5.5 * 60 * 60 * 1000;
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Midnight today and the first of this month, India time, as UTC dates. */
function indiaStarts(now = new Date()) {
  const ist = new Date(now.getTime() + IST_MS);
  const day = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()) - IST_MS;
  const month = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), 1) - IST_MS;
  return { today: new Date(day), week: new Date(day - 6 * 24 * 60 * 60 * 1000), month: new Date(month) };
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/* ---------------------------------- Overview ---------------------------------- */

async function revenueSummary(): Promise<AdminOverview["revenue"]> {
  const { orders } = await getDb();
  const { today, month } = indiaStarts();
  const real = { status: "paid" as const, testMode: false };
  const sum = async (extra: object) =>
    ((await orders.aggregate<{ t: number }>([{ $match: { ...real, ...extra } }, { $group: { _id: null, t: { $sum: "$amountPaise" } } }]).next())?.t ?? 0) / 100;
  const [todayInr, monthInr, totalInr, paidOrders, testOrders] = await Promise.all([
    sum({ paidAt: { $gte: today } }),
    sum({ paidAt: { $gte: month } }),
    sum({}),
    orders.countDocuments(real),
    orders.countDocuments({ status: "paid", testMode: true }),
  ]);
  return { todayInr, monthInr, totalInr, paidOrders, testOrders };
}

export async function adminOverview(): Promise<AdminOverview> {
  const { students, attempts, tests } = await getDb();
  const { today, week } = indiaStarts();
  const [total, newToday, newWeek, submitted, submittedToday, inProgress, live, allTests, revenue, latest] = await Promise.all([
    students.countDocuments({}),
    students.countDocuments({ createdAt: { $gte: today } }),
    students.countDocuments({ createdAt: { $gte: week } }),
    attempts.countDocuments({ status: "submitted" }),
    attempts.countDocuments({ status: "submitted", submittedAt: { $gte: today } }),
    attempts.countDocuments({ status: "in-progress" }),
    tests.countDocuments({ status: "live", isDemo: { $ne: true } }),
    tests.countDocuments({ isDemo: { $ne: true } }),
    revenueSummary(),
    students.find({}, { projection: { name: 1, phone: 1, course: 1, createdAt: 1 } }).sort({ createdAt: -1 }).limit(6).toArray(),
  ]);
  return {
    students: { total, today: newToday, week: newWeek },
    attempts: { total: submitted, today: submittedToday, inProgress },
    tests: { live, total: allTests },
    revenue,
    latestStudents: latest.map((s) => ({ name: s.name, phone: s.phone, course: courseLabel(s.course), createdAt: s.createdAt.toISOString() })),
  };
}

/* ---------------------------------- Students ---------------------------------- */

const PAGE_SIZE = 50;

function studentFilter(query: string) {
  const q = query.trim().slice(0, 80);
  if (!q) return {};
  const rx = new RegExp(escapeRegex(q), "i");
  return { $or: [{ name: rx }, { email: rx }, { phone: rx }] };
}

async function toRows(list: StudentDoc[]): Promise<AdminStudentRow[]> {
  const { attempts } = await getDb();
  const catalogue = await getCartCatalogue();
  const taken = await attempts
    .aggregate<{ _id: ObjectId; n: number }>([
      { $match: { studentId: { $in: list.map((s) => s._id) }, status: "submitted" } },
      { $group: { _id: "$studentId", n: { $sum: 1 } } },
    ])
    .toArray();
  const takenBy = new Map(taken.map((t) => [String(t._id), t.n]));
  return list.map((s) => ({
    id: String(s._id),
    name: s.name,
    phone: s.phone,
    email: s.email,
    emailVerified: s.emailVerified === true,
    course: courseLabel(s.course),
    role: s.role,
    purchases: s.purchases.map((slug) => ({ slug, title: catalogue.find((p) => p.slug === slug)?.title ?? slug })),
    testsTaken: takenBy.get(String(s._id)) ?? 0,
    createdAt: s.createdAt.toISOString(),
    lastLoginAt: s.lastLoginAt.toISOString(),
  }));
}

export async function adminStudents(query: string, page: number, filter: "all" | "buyers"): Promise<AdminStudentsPage> {
  const { students } = await getDb();
  const where = { ...studentFilter(query), ...(filter === "buyers" ? { "purchases.0": { $exists: true } } : {}) };
  const p = Math.max(1, Math.min(10_000, Math.floor(page) || 1));
  const [total, list] = await Promise.all([
    students.countDocuments(where),
    students.find(where).sort({ createdAt: -1 }).skip((p - 1) * PAGE_SIZE).limit(PAGE_SIZE).toArray(),
  ]);
  return { rows: await toRows(list), total, page: p, pageSize: PAGE_SIZE };
}

const csvCell = (v: string | number) => {
  const s = sheetText(String(v)); // a cell starting with = + - @ would run as a formula in Excel
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Every student (or every buyer) as CSV, newest first, for Excel or Google Sheets. */
export async function studentsCsv(query: string, filter: "all" | "buyers"): Promise<string> {
  const { students } = await getDb();
  const where = { ...studentFilter(query), ...(filter === "buyers" ? { "purchases.0": { $exists: true } } : {}) };
  const list = await students.find(where).sort({ createdAt: -1 }).limit(50_000).toArray();
  const rows = await toRows(list);
  const india = (iso: string) => new Date(new Date(iso).getTime() + IST_MS).toISOString().slice(0, 16).replace("T", " ");
  const head = ["Name", "Phone", "Email", "Email verified", "Course", "Bought", "Tests taken", "Registered (IST)", "Last login (IST)"];
  const lines = rows.map((r) =>
    [r.name, `+91 ${r.phone}`, r.email, r.emailVerified ? "Yes" : "No", r.course, r.purchases.map((p) => p.title).join("; "), r.testsTaken, india(r.createdAt), india(r.lastLoginAt)]
      .map(csvCell)
      .join(","),
  );
  // BOM so Excel opens the file as UTF-8 (names in Hindi keep their letters).
  return "﻿" + [head.join(","), ...lines].join("\r\n");
}

/**
 * Give a student a product (offline payment or free access), or take it away. A given product is also written
 * as a manual order, so it shows in Orders and in the student's "My orders".
 */
export async function changeAccess(input: { phone: string; slug: string; action: "give" | "remove"; amountInr: number; note: string }) {
  const phoneError = validatePhone(input.phone);
  if (phoneError) return { ok: false as const, status: 400, error: phoneError };
  const catalogue = await getCartCatalogue();
  const product = catalogue.find((p) => p.slug === input.slug);
  if (!product) return { ok: false as const, status: 400, error: "Choose a test series." };
  const amount = Math.round(Number(input.amountInr) || 0);
  if (amount < 0 || amount > 100_000) return { ok: false as const, status: 400, error: "Enter an amount between ₹0 and ₹1,00,000." };

  const { students, orders } = await getDb();
  const student = await students.findOne({ phone: normalisePhone(input.phone) });
  if (!student) return { ok: false as const, status: 404, error: "No student uses this phone number." };

  if (input.action === "remove") {
    if (!student.purchases.includes(product.slug)) return { ok: false as const, status: 400, error: `${student.name} does not have ${product.title} on its own.` };
    await students.updateOne({ _id: student._id }, { $pull: { purchases: product.slug } });
    return { ok: true as const, value: { name: student.name, title: product.title, action: "remove" as const } };
  }

  if (student.purchases.includes(product.slug)) return { ok: false as const, status: 400, error: `${student.name} already has ${product.title}.` };
  const id = new ObjectId();
  const now = new Date();
  const order: OrderDoc = {
    _id: id,
    studentId: student._id,
    razorpayOrderId: `manual_${id}`,
    receipt: `manual_${id.toHexString().slice(-8)}`,
    items: [{ slug: product.slug, title: product.title, priceInr: amount }],
    amountPaise: amount * 100,
    currency: "INR",
    status: "paid",
    paymentId: null,
    testMode: false,
    source: "manual",
    note: input.note.trim().slice(0, 200) || undefined,
    createdAt: now,
    paidAt: now,
  };
  await orders.insertOne(order);
  await students.updateOne({ _id: student._id }, { $addToSet: { purchases: product.slug } });
  return { ok: true as const, value: { name: student.name, title: product.title, action: "give" as const } };
}

/* ----------------------------------- Orders ----------------------------------- */

export async function adminOrders(filter: "paid" | "all" | "test"): Promise<AdminOrdersData> {
  const { orders, students } = await getDb();
  const where = filter === "paid" ? { status: "paid" as const, testMode: false } : filter === "test" ? { testMode: true } : {};
  const list = await orders.find(where).sort({ createdAt: -1 }).limit(300).toArray();
  const people = await students
    .find({ _id: { $in: [...new Set(list.map((o) => String(o.studentId)))].map((s) => new ObjectId(s)) } }, { projection: { name: 1, phone: 1, email: 1 } })
    .toArray();
  const byId = new Map(people.map((p) => [String(p._id), p]));
  const rows: AdminOrderRow[] = list.map((o) => {
    const s = byId.get(String(o.studentId));
    return {
      id: String(o._id),
      student: s ? { name: s.name, phone: s.phone, email: s.email } : null,
      items: o.items,
      amountInr: o.amountPaise / 100,
      status: o.status,
      source: o.source ?? "razorpay",
      testMode: o.testMode,
      receipt: o.receipt,
      paymentId: o.paymentId,
      note: o.note ?? null,
      createdAt: o.createdAt.toISOString(),
      paidAt: o.paidAt ? o.paidAt.toISOString() : null,
    };
  });
  return { rows, revenue: await revenueSummary() };
}

/* ---------------------------------- Results ----------------------------------- */

type AttemptLite = Pick<AttemptDoc, "studentId" | "testCode" | "status"> & { result: { overall: { marks: number; percentage: number } } | null };

export async function adminResults(): Promise<AdminResultRow[]> {
  const { tests, exams, attempts } = await getDb();
  const [allTests, allExams, list] = await Promise.all([
    tests.find({}, { projection: { code: 1, title: 1, examSlug: 1, status: 1, totalMarks: 1, isDemo: 1, testNo: 1, access: 1 } }).toArray(),
    exams.find({}, { projection: { slug: 1, name: 1 } }).toArray(),
    attempts
      .find({}, { projection: { studentId: 1, testCode: 1, status: 1, "result.overall.marks": 1, "result.overall.percentage": 1 } })
      .toArray() as Promise<AttemptLite[]>,
  ]);
  const examName = new Map(allExams.map((e) => [e.slug, e.name]));
  const byTest = new Map<string, AttemptLite[]>();
  for (const a of list) byTest.set(a.testCode, [...(byTest.get(a.testCode) ?? []), a]);

  return allTests
    .map((t) => {
      const all = byTest.get(t.code) ?? [];
      const done = all.filter((a) => a.status === "submitted" && a.result);
      const marks = done.map((a) => a.result!.overall.marks);
      return {
        code: t.code,
        title: t.title,
        examName: t.isDemo ? "Demo" : (examName.get(t.examSlug) ?? t.examSlug),
        status: t.status,
        totalMarks: t.totalMarks,
        submitted: done.length,
        students: new Set(done.map((a) => String(a.studentId))).size,
        inProgress: all.filter((a) => a.status === "in-progress").length,
        averageMarks: marks.length ? round2(marks.reduce((x, y) => x + y, 0) / marks.length) : null,
        averagePercent: done.length ? round2(done.reduce((x, a) => x + a.result!.overall.percentage, 0) / done.length) : null,
        highestMarks: marks.length ? round2(Math.max(...marks)) : null,
      };
    })
    .sort((x, y) => y.submitted - x.submitted || x.code.localeCompare(y.code));
}

/** Question by question: how many got it right, wrong or skipped, and the wrong option picked most. */
export async function adminTestResults(code: string): Promise<AdminTestResults | null> {
  const rows = await adminResults();
  const test = rows.find((r) => r.code === code);
  if (!test) return null;
  const { attempts } = await getDb();
  const done = await attempts
    .find({ testCode: code, status: "submitted" }, { projection: { answers: 1, questionSnapshot: 1 } })
    .limit(5000)
    .toArray();

  const stats = new Map<number, AdminQuestionStat & { wrongBy: Record<string, number> }>();
  for (const a of done) {
    const picked = new Map(a.answers.map((x) => [x.qNo, x.selected]));
    for (const q of a.questionSnapshot) {
      const s =
        stats.get(q.qNo) ??
        ({ qNo: q.qNo, subject: q.subject, topic: q.topic, answerKey: q.correctOption, attempted: 0, correct: 0, wrong: 0, skipped: 0, correctPercent: null, topWrong: null, wrongBy: {} } as AdminQuestionStat & {
          wrongBy: Record<string, number>;
        });
      // The newest key wins if a correction changed it.
      s.answerKey = q.correctOption;
      const sel: OptionKey | null | undefined = picked.get(q.qNo);
      if (!sel) s.skipped++;
      else {
        s.attempted++;
        if (sel === q.correctOption) s.correct++;
        else {
          s.wrong++;
          s.wrongBy[sel] = (s.wrongBy[sel] ?? 0) + 1;
        }
      }
      stats.set(q.qNo, s);
    }
  }
  const questions = [...stats.values()]
    .sort((x, y) => x.qNo - y.qNo)
    .map(({ wrongBy, ...s }) => {
      const top = Object.entries(wrongBy).sort((x, y) => y[1] - x[1])[0];
      return { ...s, correctPercent: s.attempted ? round2((s.correct / s.attempted) * 100) : null, topWrong: top ? { option: top[0], count: top[1] } : null };
    });
  return { test, questions };
}
