"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleSlash, Download, LayoutDashboard } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container, panel } from "@/components/ui/primitives";
import { PageLoading } from "@/components/PageLoading";
import { Watermark } from "@/components/test/Watermark";
import type { ReportData } from "@/lib/report-types";
import { ReportView } from "./ReportView";

/**
 * "Download PDF" prints only the report pages, one A4 sheet each, with backgrounds and the watermark.
 * The site header, footer and the question review are left out.
 */
const PRINT_CSS = `
@media print {
  @page { size: A4; margin: 8mm; }
  html, body { background: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body > *:not(main):not([aria-hidden="true"]) { display: none !important; }
  .no-print, .report-review { display: none !important; }
  .report-shell { padding: 0 !important; max-width: none !important; }
  .report-sheet { break-inside: avoid-page; box-shadow: none !important; border-radius: 0 !important; }
  .report-sheet + .report-sheet { break-before: page; }
}`;

type State = { kind: "loading" } | { kind: "error"; text: string } | { kind: "ready"; report: ReportData };

export function ReportApp({ attemptId, usedNote }: { attemptId: string; usedNote: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<State>({ kind: "loading" });
  /** Bumped by "Try again" to load the report again. */
  const [loadNo, setLoadNo] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch(`/api/attempts/${attemptId}/report`, { cache: "no-store" });
      if (res.status === 401) return router.replace(`/login?next=${encodeURIComponent(`/report/${attemptId}`)}`);
      const data = (await res.json().catch(() => ({}))) as { value?: ReportData; error?: string };
      if (cancelled) return;
      if (data.value) setState({ kind: "ready", report: data.value });
      else setState({ kind: "error", text: data.error ?? "Could not load the report. Check your internet and try again." });
    })().catch(() => !cancelled && setState({ kind: "error", text: "Could not load the report. Check your internet and try again." }));
    return () => {
      cancelled = true;
    };
  }, [attemptId, router, loadNo]);

  if (state.kind === "loading") return <PageLoading />;
  if (state.kind === "error") {
    return (
      <Container className="pt-36 pb-24 sm:pt-40">
        <div className={`${panel} mx-auto max-w-xl p-8 text-center`} data-testid="report-error">
          <CircleSlash className="mx-auto size-10 text-steel" aria-hidden />
          <p className="mt-3 font-display text-xl font-semibold text-ink">{state.text}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button
              variant="primary"
              onClick={() => {
                setState({ kind: "loading" });
                setLoadNo((n) => n + 1);
              }}
            >
              Try again
            </Button>
            <ButtonLink href="/dashboard" variant="outline">Go to my dashboard</ButtonLink>
          </div>
        </div>
      </Container>
    );
  }

  const r = state.report;
  return (
    <div className="report-shell mx-auto max-w-5xl px-3 pt-32 pb-20 sm:px-6 sm:pt-36">
      <style>{PRINT_CSS}</style>
      <Watermark name={r.studentName} phoneLast4={r.studentPhoneLast4} at={r.startedAt} />
      <div className="no-print mb-6 flex flex-wrap items-center gap-3">
        <Button variant="primary" onClick={() => window.print()} data-testid="report-download-pdf">
          <Download className="size-4" aria-hidden />
          Download PDF
        </Button>
        <ButtonLink href="/dashboard" variant="outline" data-testid="report-dashboard-link">
          <LayoutDashboard className="size-4" aria-hidden />
          My dashboard
        </ButtonLink>
        <p className="text-xs text-ink-muted">In the print window, choose &ldquo;Save as PDF&rdquo;.</p>
      </div>
      {usedNote && (
        <p className="no-print mb-6 rounded-2xl bg-ice px-4 py-3 text-sm font-medium text-steel ring-1 ring-line" data-testid="attempts-used-note">
          You have used all attempts for this test. Here is your report.
        </p>
      )}
      <ReportView r={r} />
    </div>
  );
}
