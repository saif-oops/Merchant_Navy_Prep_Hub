import { describe, expect, it } from "vitest";
import { EXAM_DEFS, markingText } from "@/lib/exam-patterns";
import { patternSummary } from "@/lib/format";
import { exams } from "@/lib/catalogue";

describe("exam patterns", () => {
  for (const { slug, pattern } of EXAM_DEFS) {
    if (!pattern) continue;
    it(`${slug}: subject counts add up to the number of questions`, () => {
      const counted = pattern.subjects.filter(([, n]) => n !== null);
      if (counted.length === pattern.subjects.length) {
        expect(counted.reduce((sum, [, n]) => sum + (n ?? 0), 0)).toBe(pattern.questions);
      } else {
        // Mixed papers give no counts at all.
        expect(counted).toHaveLength(0);
      }
    });
    it(`${slug}: total marks = questions × marks per correct answer`, () => {
      expect(pattern.questions * pattern.marksCorrect).toBe(pattern.totalMarks);
    });
  }

  it("Great Eastern: written test only, 102 questions in 120 minutes, section times add up", () => {
    const ge = EXAM_DEFS.find((e) => e.slug === "great-eastern")!.pattern!;
    expect([ge.questions, ge.minutes, ge.negative]).toEqual([102, 120, 0.25]);
    expect(ge.subjects.reduce((sum, [, , m]) => sum + (m ?? 0), 0)).toBe(ge.minutes);
  });

  it("the website shows the same numbers as the test engine", () => {
    for (const { slug, pattern } of EXAM_DEFS) {
      const shown = exams.find((e) => e.slug === slug)?.pattern ?? null;
      if (!pattern) {
        expect(shown).toBeNull();
        continue;
      }
      expect(shown?.questions).toBe(pattern.questions);
      expect(shown?.minutes).toBe(pattern.minutes);
      expect(shown?.sections.map((s) => s.name)).toEqual(pattern.subjects.map(([name]) => name));
    }
  });

  it("writes the marking scheme in words", () => {
    const imu = EXAM_DEFS.find((e) => e.slug === "imu-cet")!.pattern!;
    const fleet = EXAM_DEFS.find((e) => e.slug === "fleet")!.pattern!;
    expect(markingText(imu)).toBe("+1 for a correct answer, −0.25 for a wrong one");
    expect(markingText(fleet)).toBe("+2 for a correct answer, no negative marking");
  });

  it("summarises a pattern for page descriptions", () => {
    const imu = exams.find((e) => e.slug === "imu-cet")!.pattern!;
    const torm = exams.find((e) => e.slug === "torm")!.pattern!;
    expect(patternSummary(imu)).toBe("200 questions, 3 hours, −0.25 per wrong answer");
    expect(patternSummary(torm)).toBe("50 questions, 12 minutes, no negative marking");
  });
});
