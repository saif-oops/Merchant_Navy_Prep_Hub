"use client";

import { useState } from "react";
import { Clock, Expand, FileQuestion, Info, Play, ShieldAlert, Trophy } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Container, Fact, Pill, panel } from "@/components/ui/primitives";
import type { TestOverview } from "@/lib/test-types";
import { fullScreenRequired } from "./anti-cheat";
import { fmt2 } from "./exam-utils";

export function Instructions({ test, busy, error, onStart }: { test: TestOverview; busy: boolean; error: string | null; onStart: () => void }) {
  const [agreed, setAgreed] = useState(false);
  const [fullScreen] = useState(fullScreenRequired);
  const rules = [
    ...(fullScreen ? ["The test opens in full screen. Leaving full screen (for example with the Esc key) counts as a warning."] : []),
    "Switching to another tab, window or app counts as a warning, and the questions are hidden until you come back.",
    "Pressing the screenshot key (PrintScreen) or right-clicking counts as a warning.",
    "Copying, selecting text and printing are turned off during the test.",
    `After ${test.maxViolations} warning${test.maxViolations === 1 ? "" : "s"}, your test is submitted automatically.`,
    "Every screen shows a watermark with your name, part of your phone number and the time, so any photo or screenshot can be traced back to your account.",
  ];
  return (
    <Container className="pt-36 pb-20 sm:pt-40">
      <div data-testid="test-instructions" className={`${panel} p-6 sm:p-10`}>
        <Pill tone="brand">{test.examName}</Pill>
        <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{test.title}</h1>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {[
            { icon: FileQuestion, label: "Questions", value: String(test.totalQuestions) },
            { icon: Clock, label: "Duration", value: `${test.durationMinutes} minutes` },
            { icon: Trophy, label: "Total marks", value: fmt2(test.totalMarks) },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-center gap-3 rounded-2xl bg-white/70 p-4 ring-1 ring-line">
              <span className="icon-3d inline-flex size-10 items-center justify-center rounded-xl text-white">
                <Icon className="size-5" aria-hidden />
              </span>
              <div>
                <p className="text-xs text-ink-muted">{label}</p>
                <p className="font-semibold text-ink">{value}</p>
              </div>
            </div>
          ))}
        </div>

        <h2 className="mt-8 font-display text-xl font-semibold text-ink">Marking</h2>
        <dl className="mt-2 max-w-xl">
          {test.sections.map((s) => (
            <Fact
              key={s.subject}
              label={s.questions ? `${s.subject} (${s.questions} questions)` : s.subject}
              value={`+${fmt2(s.marksCorrect)} correct · ${s.negativeMarks ? `−${fmt2(s.negativeMarks)} wrong` : "no negative marks"}`}
            />
          ))}
        </dl>

        <h2 className="mt-8 font-display text-xl font-semibold text-ink">Instructions</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-ink-muted">
          {test.instructions.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ol>
        {test.expectedCutoff && (
          <p className="mt-5 flex items-start gap-2 text-sm text-steel">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            {test.expectedCutoff.text}
          </p>
        )}

        <h2 className="mt-8 flex items-center gap-2 font-display text-xl font-semibold text-ink">
          <ShieldAlert className="size-5 text-brand" aria-hidden />
          Fair test rules
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-ink-muted" data-testid="fair-test-rules">
          {rules.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>

        <label className="mt-8 flex cursor-pointer items-start gap-3 text-ink">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-1 size-4 accent-[#0172C3]"
            data-testid="instructions-agree-checkbox"
          />
          I have read and understood the instructions
        </label>
        {error && <p role="alert" className="mt-4 text-sm font-medium text-red-600">{error}</p>}
        <Button variant="primary" size="lg" className="sheen mt-6" disabled={!agreed || busy} onClick={onStart} data-testid="start-test-button">
          {fullScreen ? <Expand className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
          {busy ? "Starting..." : fullScreen ? "Enter full screen and start" : "Start test"}
        </Button>
      </div>
    </Container>
  );
}
