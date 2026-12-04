import { Clock, FileQuestion, Target, Trophy } from "lucide-react";
import { panel } from "@/components/ui/primitives";
import type { ExamPattern } from "@/lib/types";

function hours(minutes: number) {
  if (minutes < 60) return `${minutes} minutes`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h} hour${h === 1 ? "" : "s"}${m ? ` ${m} min` : ""}`;
}

/** Exam pattern: questions, time, marks, marking scheme, subjects and the expected cut-off. */
export function ExamPatternCard({ name, pattern }: { name: string; pattern: ExamPattern }) {
  const counted = pattern.sections.every((s) => s.questions !== null);
  const facts = [
    { icon: FileQuestion, label: "Questions", value: String(pattern.questions) },
    { icon: Clock, label: "Time", value: hours(pattern.minutes) },
    { icon: Trophy, label: "Total marks", value: String(pattern.totalMarks) },
  ];
  return (
    <section className={`${panel} p-6 sm:p-8`} aria-labelledby="pattern-title">
      <h2 id="pattern-title" className="font-display text-2xl font-semibold text-ink">
        {name} exam pattern
      </h2>
      <dl className="mt-6 grid grid-cols-3 gap-3">
        {facts.map(({ icon: Icon, label, value }) => (
          <div key={label} className="rounded-2xl bg-ice/80 p-4">
            <dt className="flex items-center gap-1.5 text-xs text-ink-muted">
              <Icon className="size-4 text-brand" aria-hidden /> {label}
            </dt>
            <dd className="mt-1 font-display text-xl font-semibold text-ink tabular-nums sm:text-2xl">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm text-ink-muted">
        <span className="font-semibold text-ink">Marking:</span> {pattern.marking}.
      </p>

      <h3 className="mt-6 font-display text-lg font-semibold text-ink">{counted ? "Subjects" : "Subjects (mixed through the paper)"}</h3>
      {counted ? (
        <table className="mt-3 w-full text-sm">
          <caption className="sr-only">Questions per subject in the {name}</caption>
          <thead>
            <tr className="border-b border-line text-left text-ink-muted">
              <th scope="col" className="py-2 font-medium">Subject</th>
              <th scope="col" className="py-2 text-right font-medium">Questions</th>
            </tr>
          </thead>
          <tbody>
            {pattern.sections.map((s) => (
              <tr key={s.name} className="border-b border-line last:border-0">
                <td className="py-2.5 text-ink">{s.name}</td>
                <td className="py-2.5 text-right font-semibold text-ink tabular-nums">{s.questions}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <ul className="mt-3 flex flex-wrap gap-2">
          {pattern.sections.map((s) => (
            <li key={s.name} className="rounded-full bg-ice px-3 py-1 text-sm text-ink">
              {s.name}
            </li>
          ))}
        </ul>
      )}

      {pattern.cutoff && (
        <p className="mt-6 flex items-start gap-2 rounded-2xl border border-line p-4 text-sm text-ink-muted">
          <Target className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
          <span>
            <span className="font-semibold text-ink">Expected cut-off: {pattern.cutoff}.</span> Based on past years; the actual
            cut-off can change every year.
          </span>
        </p>
      )}
    </section>
  );
}
