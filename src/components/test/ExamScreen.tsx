"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, ArrowLeft, ArrowRight, Bookmark, Eraser, Expand, Info, Loader2, ShieldAlert, Check, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { cn } from "@/lib/format";
import { OPTION_KEYS, type AttemptView, type OptionKey, type ResultSummary, type ViolationResponse, type ViolationType } from "@/lib/test-types";
import { exitFullScreen, useAntiCheat } from "./anti-cheat";
import { AttemptSync, SubmitLoggedOutError, readBackup, type SaveStatus } from "./attempt-sync";
import { ExamHeader } from "./ExamHeader";
import { Watermark } from "./Watermark";
import { fmt2, groupsOf, type LocalAnswer } from "./exam-utils";
import { Palette } from "./Palette";
import { MediaImage, RichText } from "./RichText";
import { SubmitDialog } from "./SubmitDialog";

const VIOLATION_LABEL: Record<ViolationType, string> = {
  "tab-switch": "You left the test tab",
  "window-blur": "You switched to another window",
  "fullscreen-exit": "You left full screen",
  "print-screen": "Screenshot key pressed",
  "right-click": "Right-click is not allowed",
};

/** Printing shows only this message while the test screen is open. */
const PRINT_BLOCK_CSS = `@media print { body * { display: none !important; } body::after { content: "Printing is disabled during the test."; display: block; padding: 48px; font: 600 20px sans-serif; } }`;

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
    () =>
      new AttemptSync(view.id, view.currentQNo, backup, setSaveStatus, (r) => {
        exitFullScreen();
        if (r === "submitted") onResult(null);
        else onLoggedOut();
      }),
  );
  const [remaining, setRemaining] = useState<number | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [dialog, setDialog] = useState(false);
  const [submitting, setSubmitting] = useState<null | "manual" | "time-up">(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [violations, setViolations] = useState({ count: view.violationCount, max: view.maxViolations });
  const [violationNote, setViolationNote] = useState<string | null>(null);
  const [watermarkMissing, setWatermarkMissing] = useState(true);
  const endedByViolations = useRef(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  useFocusTrap(drawerRef, paletteOpen);
  useEffect(() => {
    if (!paletteOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setPaletteOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [paletteOpen]);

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
        const result = await sync.submit(reason);
        exitFullScreen();
        onResult(result);
      } catch (e) {
        // Logged out: AttemptSync has already sent the student to the login page; the server submits at the deadline.
        if (e instanceof SubmitLoggedOutError) return;
        // Only a time-up submit retries by itself; a manual submit needs the student to press Submit again.
        setSubmitError(
          reason === "time-up" ? "Could not submit. Check your internet; we will keep trying." : "Could not submit. Check your internet and press Submit again.",
        );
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
    sync.record({ qNo: current, selected, markedForReview: marked, changedAt: sync.serverNowIso() });
  };
  const idx = order.indexOf(current);
  const next = () => idx < order.length - 1 && go(order[idx + 1]);

  const ended = submitting !== null;
  const low = remaining !== null && remaining <= 5 * 60_000;
  const totalMs = deadline - Date.parse(view.startedAt);

  const reportViolation = useCallback(
    async (type: ViolationType) => {
      if (endedByViolations.current) return;
      try {
        const res = await fetch(`/api/attempts/${view.id}/violation`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type }),
          signal: AbortSignal.timeout(15_000),
        });
        if (res.status === 401) return onLoggedOut();
        const data = (await res.json()) as { ok: boolean; value?: ViolationResponse };
        if (!data.ok || !data.value) return;
        const v = data.value;
        setViolations({ count: v.count, max: v.max });
        if (v.status === "submitted") {
          endedByViolations.current = true;
          sync.stop();
          exitFullScreen();
          onResult(null);
          return;
        }
        if (v.counted) {
          const left = v.max - v.count;
          setViolationNote(
            `Warning ${v.count} of ${v.max}: ${VIOLATION_LABEL[type]}. ${left} more warning${left === 1 ? "" : "s"} and your test will be submitted automatically.`,
          );
        }
      } catch {
        // Offline: the warning is not counted. Autosave keeps the answers safe.
      }
    },
    [view.id, sync, onResult, onLoggedOut],
  );

  const guard = useAntiCheat({ active: !ended, onViolation: (t) => void reportViolation(t) });
  const hideQuestions = guard.away || guard.shield || watermarkMissing;

  // Keyboard: A-D choose an answer, left/right arrows move between questions.
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keyRef.current = (e: KeyboardEvent) => {
      if (ended || dialog || paletteOpen || hideQuestions || e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key.toUpperCase();
      if ((OPTION_KEYS as string[]).includes(key)) {
        e.preventDefault();
        change(key as OptionKey, answer?.marked ?? false);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft" && idx > 0) {
        e.preventDefault();
        go(order[idx - 1]);
      }
    };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div data-testid="exam-screen" className="fixed inset-0 z-[70] flex flex-col bg-surface-2 select-none">
      <style>{PRINT_BLOCK_CSS}</style>
      <Watermark name={view.studentName} phoneLast4={view.studentPhoneLast4} at={view.startedAt} onTamper={setWatermarkMissing} />
      <ExamHeader
        title={view.title}
        studentName={view.studentName}
        saveStatus={saveStatus}
        violations={violations}
        remaining={remaining}
        totalMs={totalMs}
        low={low}
        ended={ended}
        groups={groups}
        answers={answers}
        current={current}
        onOpenPalette={() => setPaletteOpen(true)}
        onSubmit={() => setDialog(true)}
      />

      {warning && (
        <div role="alert" data-testid="exam-time-warning" className="flex items-center gap-2 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 sm:px-6">
          <AlertTriangle className="size-4" aria-hidden />
          {warning}
          <button type="button" onClick={() => setWarning(null)} className="ml-auto rounded-full p-1 hover:bg-red-100" aria-label="Dismiss warning">
            <X className="size-4" />
          </button>
        </div>
      )}

      {violationNote && (
        <div role="alert" data-testid="violation-warning" className="flex items-center gap-2 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-800 sm:px-6">
          <ShieldAlert className="size-4 shrink-0" aria-hidden />
          {violationNote}
          <button type="button" onClick={() => setViolationNote(null)} className="ml-auto rounded-full p-1 hover:bg-amber-100" aria-label="Dismiss warning">
            <X className="size-4" />
          </button>
        </div>
      )}

      {guard.notice && (
        <div role="status" data-testid="away-notice" className="flex items-center gap-2 bg-ice px-4 py-2 text-sm font-semibold text-steel sm:px-6">
          <Info className="size-4 shrink-0" aria-hidden />
          {guard.notice}
          <button type="button" onClick={guard.dismissNotice} className="ml-auto rounded-full p-1 hover:bg-white" aria-label="Dismiss reminder">
            <X className="size-4" />
          </button>
        </div>
      )}

      {view.displayMode === "sectioned" && (
        <nav className="flex gap-2 overflow-x-auto border-b border-line bg-white px-4 py-2.5 sm:px-6" aria-label="Sections">
          {groups.map((g) => {
            const here = g === group;
            const done = g.qNos.filter((q) => answers[q]?.selected).length;
            return (
              <button
                key={g.label}
                type="button"
                onClick={() => go(g.qNos[0])}
                data-testid={`section-tab-${g.label}`}
                aria-current={here ? "true" : undefined}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors",
                  here ? "bg-navy text-white" : "text-steel ring-1 ring-line hover:bg-ice",
                )}
              >
                {g.label}
                <span className={cn("rounded-md px-1.5 py-0.5 text-[11px] tabular-nums", here ? "bg-white/15 text-ice" : "bg-ice text-ink-muted")}>
                  {done}/{g.qNos.length}
                </span>
              </button>
            );
          })}
        </nav>
      )}

      <div
        className={cn("flex min-h-0 flex-1 transition-[filter]", hideQuestions && "pointer-events-none blur-xl")}
        aria-hidden={hideQuestions || undefined}
        data-testid="exam-body"
        data-hidden={hideQuestions || undefined}
      >
        <main className="flex min-w-0 flex-1 flex-col">
          <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-8">
            <article className="mx-auto max-w-3xl rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgb(2_30_78/0.06),0_12px_32px_-12px_rgb(2_30_78/0.18)] ring-1 ring-line sm:p-8">
              <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
                <div className="flex items-baseline gap-2">
                  <p className="font-display text-sm font-semibold text-ink-muted" data-testid="question-number">
                    Question <span className="text-3xl text-ink tabular-nums">{current}</span>
                  </p>
                  <span className="text-sm text-ink-muted tabular-nums">of {order.length}</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
                  <span className="rounded-md bg-ice px-2 py-0.5 text-xs font-semibold text-steel">{question.subject}</span>
                  <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 tabular-nums">+{fmt2(question.marks)}</span>
                  <span className={cn("rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums", question.negativeMarks ? "bg-rose-50 text-rose-700" : "bg-ice text-ink-muted")}>
                    {question.negativeMarks ? `−${fmt2(question.negativeMarks)}` : "No negative"}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={ended}
                  onClick={() => change(answer?.selected ?? null, !answer?.marked)}
                  aria-pressed={Boolean(answer?.marked)}
                  data-testid="mark-review-toggle"
                  className={cn(
                    "ml-auto flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50",
                    answer?.marked ? "bg-violet-600 text-white" : "text-ink-muted ring-1 ring-line hover:bg-ice",
                  )}
                >
                  <Bookmark className={cn("size-3.5", answer?.marked && "fill-current")} aria-hidden />
                  {answer?.marked ? "Marked" : "Mark for review"}
                </button>
              </div>

              <div className="mt-5 border-t border-line pt-5 text-lg leading-relaxed text-ink" data-testid="question-text">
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
                        "group flex items-center gap-4 rounded-2xl p-3.5 text-left transition-[background-color,box-shadow] sm:p-4",
                        chosen ? "bg-brand/[0.07] ring-2 ring-brand" : "bg-white ring-1 ring-line hover:bg-ice/60 hover:ring-brand/40",
                      )}
                    >
                      <span
                        className={cn(
                          "inline-flex size-9 shrink-0 items-center justify-center rounded-xl font-display text-sm font-bold transition-colors",
                          chosen ? "gloss-brand text-white" : "bg-ice text-steel group-hover:bg-white group-hover:ring-1 group-hover:ring-brand/30",
                        )}
                      >
                        {k}
                      </span>
                      <RichText text={question.options[k]} testCode={view.testCode} className="min-w-0 flex-1 text-ink" />
                      <span
                        className={cn("inline-flex size-6 shrink-0 items-center justify-center rounded-full transition", chosen ? "bg-brand text-white" : "ring-1 ring-line-strong")}
                        aria-hidden
                      >
                        {chosen && <Check className="size-3.5" strokeWidth={3} />}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-5 hidden text-xs text-ink-muted lg:block">
                Keyboard: press <Kbd>A</Kbd> <Kbd>B</Kbd> <Kbd>C</Kbd> <Kbd>D</Kbd> to choose an answer, <Kbd>←</Kbd> <Kbd>→</Kbd> to move between questions.
              </p>
            </article>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 border-t border-line bg-white px-3 py-3 sm:gap-2 sm:px-6">
            <Button variant="glass" size="sm" disabled={idx <= 0} onClick={() => go(order[idx - 1])} data-testid="previous-button" aria-label="Previous question">
              <ArrowLeft className="size-4" aria-hidden />
              <span className="hidden xl:inline">Previous</span>
            </Button>
            <Button variant="outline" size="sm" disabled={ended} onClick={() => { change(answer?.selected ?? null, true); next(); }} data-testid="mark-review-next-button">
              <Bookmark className="size-4" aria-hidden />
              Mark<span className="hidden sm:inline"> for review</span> & next
            </Button>
            <button
              type="button"
              disabled={ended || !answer?.selected}
              onClick={() => change(null, false)}
              data-testid="clear-response-button"
              aria-label="Clear response"
              className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-ink-muted hover:bg-ice hover:text-ink disabled:pointer-events-none disabled:opacity-40"
            >
              <Eraser className="size-4" aria-hidden />
              <span className="hidden sm:inline">Clear response</span>
            </button>
            <Button
              variant="primary"
              size="sm"
              className="ml-auto"
              disabled={ended}
              onClick={() => {
                if (answer?.marked) change(answer.selected, false);
                next();
              }}
              data-testid="save-next-button"
            >
              <span className="sm:hidden">Save</span>
              <span className="hidden sm:inline">Save & next</span>
              <ArrowRight className="size-4" aria-hidden />
            </Button>
          </div>
        </main>

        <aside className="hidden w-[340px] shrink-0 overflow-y-auto border-l border-line bg-white p-5 lg:block">
          <Palette label={group.label} qNos={group.qNos} answers={answers} current={current} onJump={go} />
        </aside>
      </div>

      {guard.needsFullScreen && !ended && (
        <div className="fixed inset-0 z-[78] flex items-center justify-center bg-navy/70 p-4 backdrop-blur-md" role="alertdialog" aria-modal="true" data-testid="fullscreen-overlay">
          <div className="glass max-w-md rounded-3xl bg-white/95 p-8 text-center">
            <span className="icon-3d mx-auto inline-flex size-12 items-center justify-center rounded-2xl text-white">
              <Expand className="size-6" aria-hidden />
            </span>
            <p className="mt-4 font-display text-xl font-semibold text-ink">This test runs in full screen</p>
            <p className="mt-2 text-sm text-ink-muted">
              Leaving full screen counts as a warning ({violations.count} of {violations.max} used). Your timer keeps running.
            </p>
            <Button variant="primary" className="mt-6" onClick={guard.returnToFullScreen} data-testid="return-fullscreen-button">
              <Expand className="size-4" aria-hidden />
              Return to full screen
            </Button>
          </div>
        </div>
      )}
      {watermarkMissing && (
        <div className="fixed inset-0 z-[79] flex items-center justify-center p-4" role="alert" data-testid="watermark-missing">
          <p className="glass rounded-2xl bg-white/95 px-6 py-4 font-semibold text-ink">Questions are hidden until the watermark is shown.</p>
        </div>
      )}

      {paletteOpen && (
        <div className="fixed inset-0 z-[75] flex justify-end bg-navy/40 lg:hidden" onClick={() => setPaletteOpen(false)}>
          <div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Questions"
            className="h-full w-[88%] max-w-sm overflow-y-auto bg-white p-5"
            onClick={(e) => e.stopPropagation()}
            data-testid="palette-drawer"
          >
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
          remaining={remaining}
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
            {submitError && <p className="mt-2 text-sm text-danger">{submitError}</p>}
          </div>
        </div>
      )}
    </div>
  );
}

function Kbd({ children }: { children: string }) {
  return <kbd className="inline-flex min-w-5 items-center justify-center rounded-md bg-ice px-1.5 py-0.5 font-sans text-[11px] font-semibold text-steel ring-1 ring-line">{children}</kbd>;
}
