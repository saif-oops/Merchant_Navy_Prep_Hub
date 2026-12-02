"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, ArrowLeft, ArrowRight, Bookmark, Clock, CloudOff, Eraser, LayoutGrid, Loader2, Send, Check, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Pill } from "@/components/ui/primitives";
import { cn } from "@/lib/format";
import { OPTION_KEYS, type AttemptView, type OptionKey, type ResultSummary } from "@/lib/test-types";
import { AttemptSync, readBackup, type SaveStatus } from "./attempt-sync";
import { fmt2, formatClock, groupsOf, type LocalAnswer } from "./exam-utils";
import { Palette } from "./Palette";
import { MediaImage, RichText } from "./RichText";
import { SubmitDialog } from "./SubmitDialog";

const WARNINGS = [
  { at: 60_000, text: "1 minute left. The test will be submitted automatically." },
  { at: 5 * 60_000, text: "5 minutes left." },
];

function initialAnswers(view: AttemptView, backup: ReturnType<typeof readBackup>): Record<number, LocalAnswer> {
  const out: Record<number, LocalAnswer> = {};
  for (const a of view.answers) out[a.qNo] = { selected: a.selected, marked: a.markedForReview, visited: a.visits.length > 0 };
  // The question the student is on counts as visited from the moment it is shown.
  out[view.currentQNo] = { ...out[view.currentQNo], visited: true };
  for (const c of backup?.changes ?? []) {
    const server = view.answers.find((a) => a.qNo === c.qNo);
    if (server && (!server.lastChangedAt || Date.parse(c.changedAt) > Date.parse(server.lastChangedAt))) {
      out[c.qNo] = { ...out[c.qNo], selected: c.selected, marked: c.markedForReview, visited: true };
    }
  }
  return out;
}

export function ExamScreen({
  view,
  onResult,
  onLoggedOut,
}: {
  view: AttemptView;
  onResult: (r: ResultSummary | null) => void;
  onLoggedOut: () => void;
}) {
  const [backup] = useState(() => readBackup(view.id));
  const [answers, setAnswers] = useState(() => initialAnswers(view, backup));
  const [current, setCurrent] = useState(view.currentQNo);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [sync] = useState(
    () => new AttemptSync(view.id, view.currentQNo, backup, setSaveStatus, (r) => (r === "submitted" ? onResult(null) : onLoggedOut())),
  );
  const [remaining, setRemaining] = useState<number | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [dialog, setDialog] = useState(false);
  const [submitting, setSubmitting] = useState<null | "manual" | "time-up">(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const groups = useMemo(() => groupsOf(view), [view]);
  const order = useMemo(() => groups.flatMap((g) => g.qNos), [groups]);
  const question = view.questions.find((q) => q.qNo === current)!;
  const group = groups.find((g) => g.qNos.includes(current)) ?? groups[0];
  const answer = answers[current];
  const deadline = Date.parse(view.deadlineAt);

  const submitRef = useRef<(reason: "manual" | "time-up") => Promise<void>>(async () => {});
  const submit = useCallback(
    async (reason: "manual" | "time-up") => {
      setSubmitting(reason);
      setSubmitError(null);
      try {
        onResult(await sync.submit(reason));
      } catch {
        setSubmitError("Could not submit. Check your internet; we will keep trying.");
        setSubmitting(reason === "time-up" ? "time-up" : null);
        if (reason === "time-up") setTimeout(() => void submitRef.current("time-up"), 5000);
      }
    },
    [onResult, sync],
  );
  const submittingRef = useRef(false);
  const warned = useRef(new Set<number>());
  useEffect(() => {
    submitRef.current = submit;
  }, [submit]);

  useEffect(() => {
    sync.start();
    sync.setServerNow(view.serverNow);
    sync.enter(view.currentQNo);
    let startLeft: number | null = null;
    const tick = () => {
      const left = deadline - (Date.now() + sync.offsetMs);
      setRemaining(left);
      // Warn only when a threshold is crossed during this session (a 5-minute test gets no "5 minutes left").
      if (startLeft === null) {
        startLeft = left;
        WARNINGS.filter((w) => w.at >= left - 1000).forEach((w) => warned.current.add(w.at));
      }
      for (const w of WARNINGS) {
        if (left <= w.at && left > 0 && !warned.current.has(w.at)) {
          WARNINGS.filter((x) => x.at >= w.at).forEach((x) => warned.current.add(x.at));
          setWarning(w.text);
        }
      }
      if (left <= 0 && !submittingRef.current) {
        submittingRef.current = true;
        void submitRef.current("time-up");
      }
    };
    tick();
    const timer = setInterval(tick, 500);
    const heartbeat = setInterval(() => void sync.flush(), 20_000);
    const online = () => void sync.flush();
    const hidden = () => document.visibilityState === "hidden" && void sync.flush();
    window.addEventListener("online", online);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      clearInterval(timer);
      clearInterval(heartbeat);
      window.removeEventListener("online", online);
      document.removeEventListener("visibilitychange", hidden);
      sync.stop();
    };
  }, [sync, view.serverNow, view.currentQNo, deadline]);

  const go = (qNo: number) => {
    setPaletteOpen(false);
    if (qNo === current) return;
    setCurrent(qNo);
    setAnswers((prev) => ({ ...prev, [qNo]: { ...prev[qNo], visited: true } }));
    sync.enter(qNo);
  };
  const change = (selected: OptionKey | null, marked: boolean) => {
    setAnswers((prev) => ({ ...prev, [current]: { ...prev[current], selected, marked, visited: true } }));
    sync.record({ qNo: current, selected, markedForReview: marked, changedAt: new Date().toISOString() });
  };
  const idx = order.indexOf(current);
  const next = () => idx < order.length - 1 && go(order[idx + 1]);

  const ended = submitting !== null;
  const low = remaining !== null && remaining <= 5 * 60_000;

  return (
    <div data-testid="exam-screen" className="fixed inset-0 z-[70] flex flex-col bg-[#f3f7fb] select-none">
      <header className="gloss-navy flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-white sm:px-6">
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-base font-semibold sm:text-lg" data-testid="exam-title">{view.title}</p>
          <p className="truncate text-xs text-ice/80" data-testid="exam-student-name">{view.studentName}</p>
        </div>
        <SaveIndicator status={saveStatus} />
        <div
          data-testid="exam-countdown"
          className={cn("flex items-center gap-1.5 rounded-full px-3 py-1.5 font-display text-lg font-semibold tabular-nums", low ? "bg-red-600" : "bg-white/15")}
          aria-label="Time left"
        >
          <Clock className="size-4" aria-hidden />
          {remaining === null ? "--:--" : formatClock(remaining)}
        </div>
        <button type="button" onClick={() => setPaletteOpen(true)} className="rounded-full bg-white/15 p-2 lg:hidden" aria-label="Open question palette" data-testid="palette-open-button">
          <LayoutGrid className="size-5" />
        </button>
        <Button variant="white" size="sm" onClick={() => setDialog(true)} disabled={ended} data-testid="exam-submit-button">
          <Send className="size-4" aria-hidden />
          Submit
        </Button>
      </header>

      {warning && (
        <div role="alert" data-testid="exam-time-warning" className="flex items-center gap-2 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 sm:px-6">
          <AlertTriangle className="size-4" aria-hidden />
          {warning}
          <button type="button" onClick={() => setWarning(null)} className="ml-auto rounded-full p-1 hover:bg-red-100" aria-label="Dismiss warning">
            <X className="size-4" />
          </button>
        </div>
      )}

      {view.displayMode === "sectioned" && (
        <nav className="flex gap-2 overflow-x-auto border-b border-line bg-white/70 px-4 py-2 sm:px-6" aria-label="Sections">
          {groups.map((g) => (
            <button
              key={g.label}
              type="button"
              onClick={() => go(g.qNos[0])}
              data-testid={`section-tab-${g.label}`}
              aria-current={g === group ? "true" : undefined}
              className={cn(
                "shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors",
                g === group ? "gloss-brand text-white" : "text-steel hover:bg-ice",
              )}
            >
              {g.label}
            </button>
          ))}
        </nav>
      )}

      <div className="flex min-h-0 flex-1">
        <main className="flex min-w-0 flex-1 flex-col">
          <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
            <div className="mx-auto max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-display text-lg font-semibold text-ink" data-testid="question-number">Question {current}</p>
                <Pill tone="outline">{question.subject}</Pill>
                <span className="text-xs text-ink-muted">
                  +{fmt2(question.marks)} · {question.negativeMarks ? `−${fmt2(question.negativeMarks)}` : "no negative"}
                </span>
              </div>
              <div className="mt-4 text-[17px] text-ink" data-testid="question-text">
                <RichText text={question.text} testCode={view.testCode} />
              </div>
              {question.image && <MediaImage testCode={view.testCode} file={question.image} className="mt-4" />}
              <div className="mt-6 grid gap-3" role="radiogroup" aria-label="Options">
                {OPTION_KEYS.map((k) => {
                  const chosen = answer?.selected === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      role="radio"
                      aria-checked={chosen}
                      disabled={ended}
                      onClick={() => change(k, answer?.marked ?? false)}
                      data-testid={`option-${k}`}
                      className={cn(
                        "lift flex items-start gap-3 rounded-2xl p-4 text-left transition-colors",
                        chosen ? "bg-brand/10 ring-2 ring-brand" : "bg-white ring-1 ring-line hover:ring-brand/50",
                      )}
                    >
                      <span className={cn("inline-flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold", chosen ? "gloss-brand text-white" : "bg-ice text-steel")}>
                        {chosen ? <Check className="size-4" aria-hidden /> : k}
                      </span>
                      <RichText text={question.options[k]} testCode={view.testCode} className="pt-1 text-ink" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-line bg-white/90 px-4 py-3 backdrop-blur sm:px-8">
            <Button variant="outline" size="sm" disabled={ended} onClick={() => { change(answer?.selected ?? null, true); next(); }} data-testid="mark-review-next-button">
              <Bookmark className="size-4" aria-hidden />
              Mark for Review & Next
            </Button>
            <Button variant="outline" size="sm" disabled={ended || !answer?.selected} onClick={() => change(null, false)} data-testid="clear-response-button">
              <Eraser className="size-4" aria-hidden />
              Clear Response
            </Button>
            <div className="ml-auto flex gap-2">
              <Button variant="glass" size="sm" disabled={idx <= 0} onClick={() => go(order[idx - 1])} data-testid="previous-button">
                <ArrowLeft className="size-4" aria-hidden />
                Previous
              </Button>
              <Button
                variant="primary"
                size="sm"
                disabled={ended}
                onClick={() => {
                  if (answer?.marked) change(answer.selected, false);
                  next();
                }}
                data-testid="save-next-button"
              >
                Save & Next
                <ArrowRight className="size-4" aria-hidden />
              </Button>
            </div>
          </div>
        </main>

        <aside className="hidden w-[340px] shrink-0 overflow-y-auto border-l border-line bg-white/80 p-5 lg:block">
          <Palette label={group.label} qNos={group.qNos} answers={answers} current={current} onJump={go} />
        </aside>
      </div>

      {paletteOpen && (
        <div className="fixed inset-0 z-[75] flex justify-end bg-navy/40 lg:hidden" onClick={() => setPaletteOpen(false)}>
          <div className="h-full w-[88%] max-w-sm overflow-y-auto bg-white p-5" onClick={(e) => e.stopPropagation()} data-testid="palette-drawer">
            <div className="mb-4 flex items-center justify-between">
              <p className="font-display text-lg font-semibold text-ink">Questions</p>
              <button type="button" onClick={() => setPaletteOpen(false)} className="rounded-full p-1.5 hover:bg-ice" aria-label="Close palette" data-testid="palette-close-button">
                <X className="size-5" />
              </button>
            </div>
            <Palette label={group.label} qNos={group.qNos} answers={answers} current={current} onJump={go} />
          </div>
        </div>
      )}

      {dialog && submitting !== "time-up" && (
        <SubmitDialog
          groups={groups}
          answers={answers}
          busy={submitting === "manual"}
          error={submitError}
          onCancel={() => setDialog(false)}
          onConfirm={() => void submit("manual")}
        />
      )}
      {submitting === "time-up" && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-navy/60 p-4 backdrop-blur-sm" role="alertdialog" aria-live="assertive">
          <div className="glass rounded-3xl bg-white/95 p-8 text-center" data-testid="time-up-overlay">
            <Loader2 className="mx-auto size-8 animate-spin text-brand" aria-hidden />
            <p className="mt-3 font-display text-xl font-semibold text-ink">Time is up. Submitting your test...</p>
            {submitError && <p className="mt-2 text-sm text-red-600">{submitError}</p>}
          </div>
        </div>
      )}
    </div>
  );
}

function SaveIndicator({ status }: { status: SaveStatus }) {
  const map = {
    saved: { icon: Check, text: "Saved" },
    saving: { icon: Loader2, text: "Saving..." },
    offline: { icon: CloudOff, text: "Offline, will retry" },
  } as const;
  const { icon: Icon, text } = map[status];
  return (
    <p data-testid="save-status" data-status={status} className={cn("flex items-center gap-1.5 text-xs", status === "offline" ? "text-red-200" : "text-ice/80")} aria-live="polite">
      <Icon className={cn("size-3.5", status === "saving" && "animate-spin")} aria-hidden />
      {text}
    </p>
  );
}
