import "server-only";
import { ObjectId } from "mongodb";
import { courseLabel, normalisePhone, validatePhone } from "@/lib/auth";
import type {
  AdminAttention,
  AdminOrderRow,
  AdminOrdersData,
  AdminOverview,
  AdminRange,
  AdminRevenue,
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

const DAY = 24 * 60 * 60 * 1000;
const TZ = "Asia/Kolkata";

async function revenueSummary(): Promise<AdminRevenue> {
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

/** The chosen period and the one just before it, as [from, to) in UTC. "all" has no period before. */
function rangeWindows(range: AdminRange, now = new Date()) {
  const { today, week, month } = indiaStarts(now);
  if (range === "today") return { from: today, to: now, prevFrom: new Date(today.getTime() - DAY), prevTo: today };
  if (range === "week") return { from: week, to: now, prevFrom: new Date(week.getTime() - 7 * DAY), prevTo: week };
  if (range === "month") {
    const ist = new Date(month.getTime() + IST_MS);
    const prevFrom = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth() - 1, 1) - IST_MS);
    // The same number of days into last month, so a month just begun is compared fairly.
    const prevTo = new Date(Math.min(month.getTime(), prevFrom.getTime() + (now.getTime() - month.getTime())));
    return { from: month, to: now, prevFrom, prevTo };
  }
  return { from: new Date(0), to: now, prevFrom: null, prevTo: null };
}

/** "YYYY-MM-DD" (India time) of each of the last 7 days, oldest first. */
function last7Days(now = new Date()): string[] {
  const { today } = indiaStarts(now);
  return Array.from({ length: 7 }, (_, i) => new Date(today.getTime() - (6 - i) * DAY + IST_MS).toISOString().slice(0, 10));
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export async function adminOverview(range: AdminRange): Promise<AdminOverview> {
  const { students, attempts, tests, orders } = await getDb();
  const now = new Date();
  const w = rangeWindows(range, now);
  const { today } = indiaStarts(now);
  const days = last7Days(now);
  const sparkFrom = new Date(today.getTime() - 6 * DAY);
  const realPaid = { status: "paid" as const, testMode: false };
  const between = (from: Date, to: Date) => ({ $gte: from, $lt: to });

  const ist = new Date(now.getTime() + IST_MS);
  const monthsFrom = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth() - 5, 1) - IST_MS);

  const earningsIn = async (from: Date, to: Date) =>
    ((await orders.aggregate<{ t: number }>([{ $match: { ...realPaid, paidAt: between(from, to) } }, { $group: { _id: null, t: { $sum: "$amountPaise" } } }]).next())?.t ?? 0) / 100;
  const buyersIn = async (from: Date, to: Date) => (await orders.distinct("studentId", { ...realPaid, paidAt: between(from, to) })).length;
  const perDay = async <T>(coll: "orders" | "students" | "attempts", match: object, dateField: string, value: unknown) => {
    const c = { orders, students, attempts }[coll] as unknown as { aggregate: (p: object[]) => { toArray: () => Promise<T[]> } };
    return c
      .aggregate([
        { $match: { ...match, [dateField]: { $gte: sparkFrom } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: `$${dateField}`, timezone: TZ } }, v: { $sum: value } } },
      ])
      .toArray() as Promise<T[]>;
  };
  const spread = (rows: { _id: string; v: number }[], div = 1) => {
    const m = new Map(rows.map((r) => [r._id, r.v / div]));
    return days.map((d) => m.get(d) ?? 0);
  };

  const [
    earnings, earningsPrev, newStudents, newStudentsPrev, taken, takenPrev, buyers, buyersPrev,
    paidOrders, studentsToday, inProgress, sparkEarn, sparkStudents, sparkTests, sparkBuyers,
    monthEarn, monthStudents, series, latest, live, allTests, readyTests, emptyPaid, unpaidToday,
  ] = await Promise.all([
    earningsIn(w.from, w.to),
    w.prevFrom ? earningsIn(w.prevFrom, w.prevTo!) : null,
    students.countDocuments({ createdAt: between(w.from, w.to) }),
    w.prevFrom ? students.countDocuments({ createdAt: between(w.prevFrom, w.prevTo!) }) : null,
    attempts.countDocuments({ status: "submitted", submittedAt: between(w.from, w.to) }),
    w.prevFrom ? attempts.countDocuments({ status: "submitted", submittedAt: between(w.prevFrom, w.prevTo!) }) : null,
    buyersIn(w.from, w.to),
    w.prevFrom ? buyersIn(w.prevFrom, w.prevTo!) : null,
    orders.countDocuments({ ...realPaid, paidAt: between(w.from, w.to) }),
    students.countDocuments({ createdAt: { $gte: today } }),
    attempts.countDocuments({ status: "in-progress" }),
    perDay<{ _id: string; v: number }>("orders", realPaid, "paidAt", "$amountPaise"),
    perDay<{ _id: string; v: number }>("students", {}, "createdAt", 1),
    perDay<{ _id: string; v: number }>("attempts", { status: "submitted" }, "submittedAt", 1),
    orders
      .aggregate<{ _id: string; v: number }>([
        { $match: { ...realPaid, paidAt: { $gte: sparkFrom } } },
        { $group: { _id: { d: { $dateToString: { format: "%Y-%m-%d", date: "$paidAt", timezone: TZ } }, s: "$studentId" } } },
        { $group: { _id: "$_id.d", v: { $sum: 1 } } },
      ])
      .toArray(),
    orders
      .aggregate<{ _id: string; v: number }>([
        { $match: { ...realPaid, paidAt: { $gte: monthsFrom } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$paidAt", timezone: TZ } }, v: { $sum: "$amountPaise" } } },
      ])
      .toArray(),
    students
      .aggregate<{ _id: string; v: number }>([
        { $match: { createdAt: { $gte: monthsFrom } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$createdAt", timezone: TZ } }, v: { $sum: 1 } } },
      ])
      .toArray(),
    orders
      .aggregate<{ _id: string; title: string; v: number }>([
        { $match: { ...realPaid, paidAt: between(w.from, w.to) } },
        { $unwind: "$items" },
        { $group: { _id: "$items.slug", title: { $first: "$items.title" }, v: { $sum: "$items.priceInr" } } },
        { $sort: { v: -1 } },
      ])
      .toArray(),
    students.find({}, { projection: { name: 1, phone: 1, course: 1, purchases: 1, createdAt: 1 } }).sort({ createdAt: -1 }).limit(5).toArray(),
    tests.countDocuments({ status: "live", isDemo: { $ne: true } }),
    tests.countDocuments({ isDemo: { $ne: true } }),
    tests.countDocuments({ status: "ready", isDemo: { $ne: true } }),
    tests.countDocuments({ status: "draft", access: "paid", isDemo: { $ne: true } }),
    orders.countDocuments({ status: "created", createdAt: { $gte: today } }),
  ]);

  const catalogue = await getCartCatalogue();
  const titleOf = (slug: string) => catalogue.find((p) => p.slug === slug)?.title ?? slug;

  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth() - 5 + i, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    return {
      key,
      label: MONTHS[d.getUTCMonth()],
      earningsInr: (monthEarn.find((m) => m._id === key)?.v ?? 0) / 100,
      students: monthStudents.find((m) => m._id === key)?.v ?? 0,
    };
  });

  const top = series.slice(0, 4).map((s) => ({ slug: s._id, title: titleOf(s._id), amountInr: s.v }));
  const rest = series.slice(4).reduce((t, s) => t + s.v, 0);
  const bySeries = rest > 0 ? [...top, { slug: "others", title: "Others", amountInr: rest }] : top;

  const attention: AdminAttention[] = [];
  for (const q of await suspectQuestions()) {
    attention.push({ tone: "red", badge: "!", title: `Check Q${q.qNo} of ${q.code}.`, text: `Only ${q.percent}% of ${q.attempted} students got it right: the answer key may be wrong.`, tab: "results" });
  }
  if (readyTests) attention.push({ tone: "blue", badge: String(readyTests), title: `${readyTests} test${readyTests === 1 ? " is" : "s are"} ready to publish.`, text: "All questions are uploaded. Preview and publish them on the Tests tab.", tab: "tests" });
  if (emptyPaid) attention.push({ tone: "amber", badge: String(emptyPaid), title: `${emptyPaid} paid test${emptyPaid === 1 ? " has" : "s have"} no questions yet.`, text: 'Students who bought the series see these as "coming soon".', tab: "tests" });
  if (unpaidToday) attention.push({ tone: "blue", badge: String(unpaidToday), title: `${unpaidToday} payment${unpaidToday === 1 ? " was" : "s were"} not completed today.`, text: "These students reached the payment window but did not pay. They may need a call.", tab: "orders" });

  const from30 = new Date(today.getTime() - 29 * DAY);
  const [totalStudents, totalBuyers, daily30, courses] = await Promise.all([
    students.countDocuments({}),
    orders.distinct("studentId", realPaid).then((x) => x.length),
    orders
      .aggregate<{ _id: string; v: number; n: number }>([
        { $match: { ...realPaid, paidAt: { $gte: from30 } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$paidAt", timezone: TZ } }, v: { $sum: "$amountPaise" }, n: { $sum: 1 } } },
      ])
      .toArray(),
    students.aggregate<{ _id: string | null; n: number }>([{ $group: { _id: "$course", n: { $sum: 1 } } }, { $sort: { n: -1 } }]).toArray(),
  ]);
  const dayLabel = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
  const daily = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(from30.getTime() + i * DAY + IST_MS).toISOString().slice(0, 10);
    const row = daily30.find((r) => r._id === d);
    return { day: d, label: dayLabel(d), earningsInr: (row?.v ?? 0) / 100, orders: row?.n ?? 0 };
  });
  const byCourse = courses.map((c) => ({ course: c._id ? courseLabel(c._id as Parameters<typeof courseLabel>[0]) : "Not given", students: c.n }));

  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 1000) / 10 : 0);
  return {
    range,
    kpis: {
      earnings: { value: earnings, previous: earningsPrev, spark: spread(sparkEarn, 100), sub: `${paidOrders} paid order${paidOrders === 1 ? "" : "s"}` },
      students: { value: newStudents, previous: newStudentsPrev, spark: spread(sparkStudents), sub: `${studentsToday} today` },
      tests: { value: taken, previous: takenPrev, spark: spread(sparkTests), sub: `${inProgress} in progress now` },
      buyers: { value: buyers, previous: buyersPrev, spark: spread(sparkBuyers), sub: newStudents ? `${pct(buyers, newStudents)}% of new students` : "No new students in this period" },
    },
    months,
    bySeries,
    latestStudents: latest.map((s) => ({
      name: s.name,
      phone: s.phone,
      course: courseLabel(s.course),
      bought: s.purchases.map((p) => titleOf(p).replace(" Mock Test Series", "")),
      createdAt: s.createdAt.toISOString(),
    })),
    attention,
    tests: { live, total: allTests },
    totals: { students: totalStudents, buyers: totalBuyers },
    daily,
    sparkDays: days.map(dayLabel),
    byCourse,
  };
}

/** Questions of live tests that fewer than 25% get right, after at least 5 attempts (worst first, at most 3). */
async function suspectQuestions(): Promise<{ code: string; qNo: number; percent: number; attempted: number }[]> {
  const { attempts, tests } = await getDb();
  const live = (await tests.find({ status: "live", isDemo: { $ne: true } }, { projection: { code: 1 } }).toArray()).map((t) => t.code);
  if (!live.length) return [];
  const list = await attempts
    .find({ testCode: { $in: live }, status: "submitted" }, { projection: { testCode: 1, answers: 1, "questionSnapshot.qNo": 1, "questionSnapshot.correctOption": 1 } })
    .sort({ submittedAt: -1 })
    .limit(3000)
    .toArray();
  const stats = new Map<string, { code: string; qNo: number; attempted: number; correct: number }>();
  for (const a of list) {
    const picked = new Map(a.answers.map((x) => [x.qNo, x.selected]));
    for (const q of a.questionSnapshot) {
      const sel = picked.get(q.qNo);
      if (!sel) continue;
      const key = `${a.testCode}#${q.qNo}`;
      const s = stats.get(key) ?? { code: a.testCode, qNo: q.qNo, attempted: 0, correct: 0 };
      s.attempted++;
      if (sel === q.correctOption) s.correct++;
      stats.set(key, s);
    }
  }
  return [...stats.values()]
    .filter((s) => s.attempted >= 5 && s.correct / s.attempted < 0.25)
    .map((s) => ({ code: s.code, qNo: s.qNo, attempted: s.attempted, percent: Math.round((s.correct / s.attempted) * 100) }))
    .sort((a, b) => a.percent - b.percent)
    .slice(0, 3);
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

export const csvCell = (v: string | number) => {
  const s = sheetText(String(v)); // a cell starting with = + - @ would run as a formula in Excel
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/**
 * Phone for the CSV: digits only ("919876543210"), so it never starts with "+" and never gets the formula-guard
 * apostrophe ("'+91 …") that csvCell adds to cells starting with = + - @.
 */
export const csvPhone = (phone: string) => {
  const digits = phone.replace(/\D/g, "");
  return digits.length === 10 ? `91${digits}` : digits;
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
    [r.name, csvPhone(r.phone), r.email, r.emailVerified ? "Yes" : "No", r.course, r.purchases.map((p) => p.title).join("; "), r.testsTaken, india(r.createdAt), india(r.lastLoginAt)]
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

  const already = { ok: false as const, status: 400, error: `${student.name} already has ${product.title}.` };
  if (student.purchases.includes(product.slug)) return already;
  // Atomic: of two clicks at once only one adds the product, and only that one writes the manual order.
  const added = await students.updateOne({ _id: student._id, purchases: { $ne: product.slug } }, { $addToSet: { purchases: product.slug } });
  if (added.modifiedCount !== 1) return already;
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
  return { ok: true as const, value: { name: student.name, title: product.title, action: "give" as const } };
}

/* ----------------------------------- Orders ----------------------------------- */

/**
 * Orders, newest first, 50 a page. "paid" (and the earnings) never include refunded orders; "all" lists them
 * marked as refunded; "test" is test-mode payments.
 */
export async function adminOrders(filter: "paid" | "all" | "test", page = 1): Promise<AdminOrdersData> {
  const { orders, students } = await getDb();
  const where = filter === "paid" ? { status: "paid" as const, testMode: false } : filter === "test" ? { testMode: true } : {};
  const p = Math.max(1, Math.min(10_000, Math.floor(page) || 1));
  const [total, list] = await Promise.all([
    orders.countDocuments(where),
    orders.find(where).sort({ createdAt: -1 }).skip((p - 1) * PAGE_SIZE).limit(PAGE_SIZE).toArray(),
  ]);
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
  return { rows, revenue: await revenueSummary(), total, page: p, pageSize: PAGE_SIZE };
}

/* ---------------------------------- Results ----------------------------------- */

interface AttemptTotals {
  _id: string;
  submitted: number;
  inProgress: number;
  students: number;
  sumMarks: number;
  sumPercent: number;
  maxMarks: number | null;
}

/** Per test, counted in the database: submitted attempts (with a result), students, in progress, marks. */
async function attemptTotals(code?: string): Promise<Map<string, AttemptTotals>> {
  const { attempts } = await getDb();
  const done = { $and: [{ $eq: ["$status", "submitted"] }, { $eq: [{ $type: "$result" }, "object"] }] };
  const rows = await attempts
    .aggregate<AttemptTotals>([
      { $match: code ? { testCode: code } : {} },
      {
        $group: {
          _id: "$testCode",
          submitted: { $sum: { $cond: [done, 1, 0] } },
          inProgress: { $sum: { $cond: [{ $eq: ["$status", "in-progress"] }, 1, 0] } },
          students: { $addToSet: { $cond: [done, "$studentId", null] } },
          sumMarks: { $sum: { $cond: [done, "$result.overall.marks", 0] } },
          sumPercent: { $sum: { $cond: [done, "$result.overall.percentage", 0] } },
          maxMarks: { $max: { $cond: [done, "$result.overall.marks", null] } },
        },
      },
      { $project: { submitted: 1, inProgress: 1, sumMarks: 1, sumPercent: 1, maxMarks: 1, students: { $size: { $setDifference: ["$students", [null]] } } } },
    ])
    .toArray();
  return new Map(rows.map((r) => [r._id, r]));
}

async function resultRows(code?: string): Promise<AdminResultRow[]> {
  const { tests, exams } = await getDb();
  const projection = { code: 1, title: 1, examSlug: 1, status: 1, totalMarks: 1, isDemo: 1, testNo: 1, access: 1 };
  const [allTests, allExams, totals] = await Promise.all([
    tests.find(code ? { code } : {}, { projection }).toArray(),
    exams.find({}, { projection: { slug: 1, name: 1 } }).toArray(),
    attemptTotals(code),
  ]);
  const examName = new Map(allExams.map((e) => [e.slug, e.name]));
  return allTests
    .map((t) => {
      const a = totals.get(t.code);
      const n = a?.submitted ?? 0;
      return {
        code: t.code,
        title: t.title,
        examName: t.isDemo ? "Demo" : (examName.get(t.examSlug) ?? t.examSlug),
        status: t.status,
        totalMarks: t.totalMarks,
        submitted: n,
        students: a?.students ?? 0,
        inProgress: a?.inProgress ?? 0,
        averageMarks: n ? round2(a!.sumMarks / n) : null,
        averagePercent: n ? round2(a!.sumPercent / n) : null,
        highestMarks: n && a!.maxMarks !== null ? round2(a!.maxMarks) : null,
      };
    })
    .sort((x, y) => y.submitted - x.submitted || x.code.localeCompare(y.code));
}

export async function adminResults(): Promise<AdminResultRow[]> {
  return resultRows();
}

/** Question by question: how many got it right, wrong or skipped, and the wrong option picked most. */
export async function adminTestResults(code: string): Promise<AdminTestResults | null> {
  if (!/^[A-Z0-9-]{3,40}$/.test(code)) return null;
  const [test] = await resultRows(code);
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
