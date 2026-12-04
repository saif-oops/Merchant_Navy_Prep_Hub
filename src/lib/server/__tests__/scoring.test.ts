import { ObjectId } from "mongodb";
import { describe, expect, it } from "vitest";
import type { AttemptDoc, QuestionDoc } from "@/lib/server/test-models";
import { scoreAttempt } from "@/lib/server/test-engine";
import type { OptionKey } from "@/lib/test-types";

const start = new Date("2026-12-01T10:00:00Z");
const at = (seconds: number) => new Date(start.getTime() + seconds * 1000);

function q(qNo: number, subject: string, correctOption: OptionKey, marks = 1, negativeMarks = 0.25): QuestionDoc {
  return { qNo, subject, correctOption, marks, negativeMarks } as unknown as QuestionDoc;
}

function attempt(questions: QuestionDoc[], answers: { qNo: number; selected: OptionKey | null; from?: number; to?: number }[]): AttemptDoc {
  return {
    _id: new ObjectId(),
    startedAt: start,
    deadlineAt: at(3600),
    questionSnapshot: questions,
    answers: answers.map((a) => ({
      qNo: a.qNo,
      selected: a.selected,
      markedForReview: false,
      visits: a.from === undefined ? [] : [{ id: `v${a.qNo}`, enteredAt: at(a.from).toISOString(), leftAt: at(a.to ?? a.from).toISOString() }],
      firstAnsweredAt: null,
      lastChangedAt: null,
    })),
  } as unknown as AttemptDoc;
}

describe("scoreAttempt", () => {
  it("adds marks for correct answers, takes off negative marks for wrong ones, skips are 0", () => {
    const a = attempt(
      [q(1, "Physics", "A"), q(2, "Physics", "B"), q(3, "Maths", "C"), q(4, "Maths", "D")],
      [
        { qNo: 1, selected: "A" },
        { qNo: 2, selected: "C" },
        { qNo: 3, selected: "C" },
        { qNo: 4, selected: null },
      ],
    );
    const r = scoreAttempt(a, { totalMarks: 4, durationMinutes: 60 }, at(600));
    expect(r.overall.marks).toBe(1.75);
    expect(r.overall.correct).toBe(2);
    expect(r.overall.wrong).toBe(1);
    expect(r.overall.skipped).toBe(1);
    expect(r.overall.attempted).toBe(3);
    expect(r.questions.map((x) => x.status)).toEqual(["correct", "wrong", "correct", "skipped"]);
    expect(r.questions[1].marksAwarded).toBe(-0.25);
  });

  it("keeps exact totals with −0.33 negatives (no floating-point drift)", () => {
    const qs = Array.from({ length: 3 }, (_, i) => q(i + 1, "English", "A", 1, 0.33));
    const a = attempt(qs, qs.map((x) => ({ qNo: x.qNo, selected: "B" as OptionKey })));
    const r = scoreAttempt(a, { totalMarks: 3, durationMinutes: 60 }, at(60));
    expect(r.overall.marks).toBe(-0.99);
  });

  it("scores +2 per correct answer with no negative marking (Fleet)", () => {
    const qs = [q(1, "Physics", "A", 2, 0), q(2, "Physics", "A", 2, 0)];
    const r = scoreAttempt(attempt(qs, [{ qNo: 1, selected: "A" }, { qNo: 2, selected: "D" }]), { totalMarks: 4, durationMinutes: 30 }, at(60));
    expect(r.overall.marks).toBe(2);
    expect(r.overall.percentage).toBe(50);
  });

  it("splits marks per subject", () => {
    const qs = [q(1, "Physics", "A"), q(2, "Maths", "A"), q(3, "Maths", "A")];
    const r = scoreAttempt(attempt(qs, [{ qNo: 1, selected: "A" }, { qNo: 2, selected: "A" }, { qNo: 3, selected: "B" }]), { totalMarks: 3, durationMinutes: 60 }, at(60));
    const bySubject = Object.fromEntries(r.subjects.map((s) => [s.subject, s.marks]));
    expect(bySubject).toEqual({ Physics: 1, Maths: 0.75 });
  });

  it("works out accuracy and attempt rate", () => {
    const qs = [q(1, "Physics", "A"), q(2, "Physics", "A"), q(3, "Physics", "A"), q(4, "Physics", "A")];
    const r = scoreAttempt(
      attempt(qs, [{ qNo: 1, selected: "A" }, { qNo: 2, selected: "A" }, { qNo: 3, selected: "B" }, { qNo: 4, selected: null }]),
      { totalMarks: 4, durationMinutes: 60 },
      at(60),
    );
    expect(r.overall.accuracy).toBeCloseTo(66.667, 2);
    expect(r.overall.attemptRate).toBe(75);
  });

  it("counts time on a question only inside the attempt window", () => {
    const qs = [q(1, "Physics", "A")];
    // Visit runs from 100 s to 900 s, but the test was submitted at 600 s.
    const r = scoreAttempt(attempt(qs, [{ qNo: 1, selected: "A", from: 100, to: 900 }]), { totalMarks: 1, durationMinutes: 60 }, at(600));
    expect(r.questions[0].timeSpentSeconds).toBe(500);
    expect(r.overall.timeUsedSeconds).toBe(600);
    expect(r.overall.unusedSeconds).toBe(3000);
  });

  it("never reports negative unused time", () => {
    const r = scoreAttempt(attempt([q(1, "Physics", "A")], []), { totalMarks: 1, durationMinutes: 1 }, at(120));
    expect(r.overall.unusedSeconds).toBe(0);
    expect(r.overall.marks).toBe(0);
  });
});
