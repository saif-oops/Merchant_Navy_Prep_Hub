"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Copy, Download, Eye, FileSpreadsheet, Globe, KeyRound, Lock, RefreshCw, Search, ShieldAlert, Upload, X } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { glass } from "./admin-ui";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { MediaImage, RichText } from "@/components/test/RichText";
import type { AdminImportResponse, AdminQuestion, AdminTestRow } from "@/lib/admin-types";
import { cn } from "@/lib/format";

type Load = { kind: "loading" } | { kind: "denied" } | { kind: "error" } | { kind: "ready"; tests: AdminTestRow[] };

const STATUS_STYLE: Record<AdminTestRow["status"], string> = {
  draft: "bg-ice text-steel ring-line",
  ready: "bg-brand/10 text-[#015c9e] ring-brand/20",
  live: "bg-emerald-50 text-emerald-800 ring-emerald-200",
};
const STATUS_LABEL: Record<AdminTestRow["status"], string> = { draft: "Draft", ready: "Ready", live: "Live" };

export async function api<T>(url: string, init?: RequestInit): Promise<{ ok: true; value: T } | { ok: false; error: string; status: number }> {
  try {
    const res = await fetch(url, { cache: "no-store", ...init });
    const data = (await res.json().catch(() => ({}))) as { value?: T; error?: string };
    if (res.ok && data.value !== undefined) return { ok: true, value: data.value };
    return { ok: false, error: data.error ?? "Something went wrong. Please try again.", status: res.status };
  } catch {
    return { ok: false, error: "Could not reach the server. Check your internet.", status: 0 };
  }
}

/** Tests tab: template, upload or correct, preview and publish each mock test. */
export function TestsPanel() {
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const [loadNo, setLoadNo] = useState(0);
  const [exam, setExam] = useState("all");
  const [query, setQuery] = useState("");
  const [uploading, setUploading] = useState<AdminTestRow | null>(null);
  const [previewing, setPreviewing] = useState<AdminTestRow | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void api<AdminTestRow[]>("/api/admin/tests").then((r) => {
      if (cancelled) return;
      if (r.ok) setLoad({ kind: "ready", tests: r.value });
      // Not logged in (or the session expired): log in first, then come back here.
      else if (r.status === 401) window.location.replace("/login?next=/admin");
      else setLoad({ kind: r.status === 404 ? "denied" : "error" });
    });
    return () => {
      cancelled = true;
    };
  }, [loadNo]);

  const reload = useCallback(() => setLoadNo((n) => n + 1), []);
  const tests = useMemo(() => (load.kind === "ready" ? load.tests : []), [load]);
  const exams = useMemo(() => [...new Map(tests.map((t) => [t.examSlug, t.examName])).entries()], [tests]);
  const shown = tests.filter(
    (t) => (exam === "all" || t.examSlug === exam) && (!query || `${t.code} ${t.title}`.toLowerCase().includes(query.toLowerCase())),
  );

  const publish = async (t: AdminTestRow, live: boolean) => {
    setNotice(null);
    const r = await api<{ status: AdminTestRow["status"] }>(`/api/admin/tests/${t.code}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ live }),
    });
    if (r.ok) {
      setNotice({ tone: "ok", text: live ? `${t.code} is live. Students can take it now.` : `${t.code} is hidden from students.` });
      reload();
    } else setNotice({ tone: "error", text: r.error });
  };

  if (load.kind === "loading") return <p className="py-16 text-center text-ink-muted">Loading tests…</p>;
  if (load.kind === "denied") {
    return (
      <div className="py-16 text-center">
        <ShieldAlert className="mx-auto size-10 text-steel" aria-hidden />
        <h1 className="mt-3 font-display text-3xl font-semibold text-ink">Page not found</h1>
        <p className="mt-2 text-ink-muted">This page is only for the site&apos;s administrators. Log in with an admin number.</p>
        <ButtonLink href="/" className="mt-6">
          Back to home
        </ButtonLink>
      </div>
    );
  }
  if (load.kind === "error") {
    return (
      <div className="py-16 text-center">
        <p className="font-display text-xl font-semibold text-ink">Could not load the tests.</p>
        <Button className="mt-6" onClick={reload}>
          Try again
        </Button>
      </div>
    );
  }

  const counts = { live: tests.filter((t) => t.status === "live").length, ready: tests.filter((t) => t.status === "ready").length };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">Mock tests</h2>
          <p className="mt-1 text-sm text-ink-muted">
            {tests.length} tests · {counts.live} live · {counts.ready} ready to publish. Download a test&apos;s template, fill it, upload it
            with its images, check the preview, then publish.
          </p>
        </div>
        <Button variant="outline" onClick={reload}>
          <RefreshCw className="size-4" aria-hidden /> Refresh
        </Button>
      </div>

      {notice && (
        <p role="status" className={cn("rounded-2xl px-4 py-3 text-sm font-medium ring-1", notice.tone === "ok" ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-red-50 text-danger ring-red-200")}>
          {notice.text}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <label className="flex items-center gap-2 text-sm text-ink-muted">
          Exam
          <select value={exam} onChange={(e) => setExam(e.target.value)} className="rounded-full border border-line-strong bg-white px-3 py-2 text-ink">
            <option value="all">All exams</option>
            {exams.map(([slug, name]) => (
              <option key={slug} value={slug}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="relative flex-1">
          <span className="sr-only">Search tests</span>
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search code or title"
            className="w-full min-w-48 rounded-full border border-line-strong bg-white py-2 pr-3 pl-9 text-sm"
          />
        </label>
      </div>

      <div className={cn(glass, "overflow-x-auto rounded-[26px]")}>
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="text-ink-muted">
            <tr className="border-b border-line">
              <th scope="col" className="px-4 py-3 font-medium">Test</th>
              <th scope="col" className="px-4 py-3 font-medium">Exam</th>
              <th scope="col" className="px-4 py-3 font-medium">Questions</th>
              <th scope="col" className="px-4 py-3 font-medium">Status</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((t) => (
              <tr key={t.code} className="border-b border-line last:border-0" data-testid={`admin-row-${t.code}`}>
                <td className="px-4 py-3">
                  <p className="font-semibold text-ink">{t.title}</p>
                  <p className="text-xs text-ink-muted">
                    {t.code} · {t.access === "free" ? "Free" : "Paid"}
                    {t.isDemo && " · Demo"}
                  </p>
                </td>
                <td className="px-4 py-3 text-ink-muted">
                  {t.examName}
                  {!t.examActive && <span className="block text-xs text-steel">Pattern pending</span>}
                </td>
                <td className="px-4 py-3 tabular-nums">
                  <span className={t.questionCount === t.totalQuestions ? "font-semibold text-ink" : "text-ink-muted"}>
                    {t.questionCount} / {t.totalQuestions}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold ring-1", STATUS_STYLE[t.status])}>{STATUS_LABEL[t.status]}</span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap justify-end gap-2">
                    <a
                      href={`/api/admin/tests/${t.code}/template`}
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-brand ring-1 ring-line hover:bg-ice"
                    >
                      <Download className="size-3.5" aria-hidden /> Template
                    </a>
                    <button
                      type="button"
                      title={t.status === "live" ? "Live test: upload a corrected file (same question numbers). Past attempts are marked again." : undefined}
                      onClick={() => setUploading(t)}
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-brand ring-1 ring-line hover:bg-ice disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Upload className="size-3.5" aria-hidden /> {t.status === "live" ? "Correct" : "Upload"}
                    </button>
                    <button
                      type="button"
                      disabled={!t.questionCount}
                      onClick={() => setPreviewing(t)}
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-brand ring-1 ring-line hover:bg-ice disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Eye className="size-3.5" aria-hidden /> Preview
                    </button>
                    {t.status === "live" ? (
                      <button
                        type="button"
                        onClick={() => void publish(t, false)}
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-steel ring-1 ring-line hover:bg-ice"
                      >
                        <Lock className="size-3.5" aria-hidden /> Unpublish
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={t.status !== "ready" || !t.examActive}
                        onClick={() => void publish(t, true)}
                        className="gloss-brand inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Globe className="size-3.5" aria-hidden /> Publish
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {!shown.length && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-ink-muted">
                  No tests match.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {uploading && (
        <UploadDialog
          test={uploading}
          onClose={() => setUploading(null)}
          onSaved={(text) => {
            setNotice({ tone: "ok", text });
            reload();
          }}
        />
      )}
      {previewing && <PreviewDialog test={previewing} onClose={() => setPreviewing(null)} />}
    </div>
  );
}

/* ---------------- student password reset ---------------- */

type ResetResult = { name: string; email: string; phone: string; password: string };

/** For students whose reset email never arrives (wrong email): give a one-time password to share with them. */
export function PasswordReset() {
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ResetResult | null>(null);
  const [copied, setCopied] = useState(false);

  const reset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!window.confirm(`Give a new one-time password to +91 ${phone}? The student is logged out on every device.`)) return;
    setBusy(true);
    setError(null);
    setResult(null);
    setCopied(false);
    const r = await api<ResetResult>("/api/admin/students/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone }),
    });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setResult(r.value);
    setPhone("");
  };

  return (
    <section className={cn(glass, "rounded-[28px] p-6")} aria-labelledby="pw-reset-title">
      <h2 id="pw-reset-title" className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
        <KeyRound className="size-5 text-brand" aria-hidden /> Student password reset
      </h2>
      <p className="mt-1 max-w-2xl text-sm text-ink-muted">
        Only when a student cannot get the reset email (for example, a wrong email). Check that the request really comes from
        that student, then share the one-time password with them privately. They can change it later with &quot;Forgot password&quot;.
      </p>
      <form onSubmit={reset} className="mt-4 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-ink-muted">
          Phone
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/[^\d]/g, "").slice(0, 10))}
            inputMode="numeric"
            placeholder="10-digit number"
            className="w-44 rounded-full border border-line-strong bg-white px-3 py-2 text-ink"
          />
        </label>
        <Button type="submit" variant="outline" size="sm" disabled={busy || phone.length !== 10}>
          {busy ? "Resetting..." : "Give one-time password"}
        </Button>
      </form>
      {error && <p role="alert" className="mt-3 text-sm font-medium text-danger">{error}</p>}
      {result && (
        <div role="status" className="mt-4 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900 ring-1 ring-emerald-200">
          <p>
            New password for <strong>{result.name}</strong> (+91 {result.phone}, {result.email}):
          </p>
          <p className="mt-2 flex items-center gap-3">
            <code className="rounded-lg bg-white px-3 py-1.5 font-mono text-lg font-semibold text-ink ring-1 ring-emerald-200">{result.password}</code>
            <button
              type="button"
              onClick={() => void navigator.clipboard?.writeText(result.password).then(() => setCopied(true))}
              className="flex items-center gap-1 font-semibold text-emerald-800 hover:underline"
            >
              <Copy className="size-4" aria-hidden /> {copied ? "Copied" : "Copy"}
            </button>
          </p>
          <p className="mt-2 text-xs">It is shown only now. It is not saved anywhere in plain text.</p>
        </div>
      )}
    </section>
  );
}

/* ---------------- upload ---------------- */

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useFocusTrap(ref, true);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[80] overflow-y-auto bg-navy/50 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={title}>
      {/* min-h-full + centring: short windows sit in the middle, tall ones start at the top and scroll, never cut off. */}
      <div className="flex min-h-full items-start justify-center p-4 sm:items-center sm:p-8">
      <div ref={ref} className={cn("w-full rounded-3xl bg-white p-6 shadow-[0_40px_90px_-30px_rgb(2_30_78/0.6)] ring-1 ring-white sm:p-8", wide ? "max-w-4xl" : "max-w-2xl")}>
        <div className="flex items-start justify-between gap-4">
          <h2 className="font-display text-2xl font-semibold text-ink">{title}</h2>
          <button type="button" onClick={onClose} className="rounded-full p-1.5 text-ink-muted hover:bg-ice" aria-label="Close">
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
      </div>
    </div>
  );
}

function IssueList({ title, items, tone }: { title: string; items: { row: number | null; message: string }[]; tone: "error" | "warn" }) {
  if (!items.length) return null;
  return (
    <div className={cn("rounded-2xl p-4 ring-1", tone === "error" ? "bg-red-50 ring-red-200" : "bg-amber-50 ring-amber-200")}>
      <p className={cn("text-sm font-semibold", tone === "error" ? "text-danger" : "text-amber-900")}>
        {title} ({items.length})
      </p>
      <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto text-sm text-ink">
        {items.slice(0, 200).map((i, n) => (
          <li key={n}>
            {i.row !== null && <span className="font-semibold">Row {i.row}: </span>}
            {i.message}
          </li>
        ))}
      </ul>
    </div>
  );
}

function UploadDialog({ test, onClose, onSaved }: { test: AdminTestRow; onClose: () => void; onSaved: (text: string) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [images, setImages] = useState<File[]>([]);
  const [busy, setBusy] = useState<null | "check" | "save">(null);
  const [result, setResult] = useState<AdminImportResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const live = test.status === "live";

  const send = async (save: boolean) => {
    if (!file) return;
    setBusy(save ? "save" : "check");
    setError(null);
    const form = new FormData();
    form.set("file", file);
    images.forEach((img) => form.append("images", img));
    if (save) form.set("save", "1");
    const r = await api<AdminImportResponse>(`/api/admin/tests/${test.code}/import`, { method: "POST", body: form });
    setBusy(null);
    if (!r.ok) return setError(r.error);
    setResult(r.value);
    if (r.value.saved) {
      const u = r.value.updated;
      onSaved(
        u
          ? `${test.code}: corrections saved. ${u.attempts} attempt(s) updated, ${u.remarked} marked again, ${u.marksChanged} with changed marks.${u.skipped ? ` ${u.skipped} attempt(s) were busy and skipped: upload the same file again to finish them.` : ""}`
          : r.value.stillMissing.length
            ? `${test.code}: ${r.value.questionCount} questions saved as a draft. ${r.value.stillMissing.join(" ")}`
            : `${test.code}: all ${r.value.questionCount} questions saved. Preview it, then publish.`,
      );
      onClose();
    }
  };

  const checked = result && !result.saved;
  const canSave = checked && result.errors.length === 0 && result.questionCount > 0;

  return (
    <Modal title={`Upload questions · ${test.code}`} onClose={onClose}>
      <p className="mt-1 text-sm text-ink-muted">
        {test.title} · {test.totalQuestions} questions.{" "}
        {live
          ? "This test is live: upload the corrected file with the same question numbers and subjects. Students who already took it keep their answers and are marked again with the corrected questions."
          : "Uploading replaces all current questions of this test."}
      </p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block rounded-2xl border border-dashed border-steel/40 bg-ice/60 p-4 text-sm">
          <span className="flex items-center gap-2 font-semibold text-ink">
            <FileSpreadsheet className="size-4 text-brand" aria-hidden /> Question file (.xlsx)
          </span>
          <input
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className="mt-2 block w-full text-xs"
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              setResult(null);
            }}
          />
        </label>
        <label className="block rounded-2xl border border-dashed border-steel/40 bg-ice/60 p-4 text-sm">
          <span className="flex items-center gap-2 font-semibold text-ink">
            <Upload className="size-4 text-brand" aria-hidden /> Images (optional)
          </span>
          <input
            type="file"
            multiple
            accept=".png,.jpg,.jpeg,.webp,.gif,.svg"
            className="mt-2 block w-full text-xs"
            onChange={(e) => {
              setImages([...(e.target.files ?? [])]);
              setResult(null);
            }}
          />
          {images.length > 0 && <span className="mt-1 block text-xs text-ink-muted">{images.length} image(s) selected</span>}
        </label>
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm font-medium text-danger">
          {error}
        </p>
      )}

      {checked && (
        <div className="mt-5 space-y-3" data-testid="admin-check-result">
          <p className={cn("flex items-center gap-2 text-sm font-semibold", result.errors.length ? "text-danger" : "text-emerald-800")}>
            {result.errors.length ? <ShieldAlert className="size-4" aria-hidden /> : <CheckCircle2 className="size-4" aria-hidden />}
            {result.errors.length
              ? `${result.errors.length} problem(s) to fix before saving.`
              : `${result.questionCount} questions look good${result.images.length ? `, ${result.images.length} image(s) found` : ""}.`}
          </p>
          {result.correction && !result.errors.length && <CorrectionSummary c={result.correction} />}
          <IssueList title="Fix these" items={result.errors} tone="error" />
          <IssueList title="Check these" items={result.warnings} tone="warn" />
        </div>
      )}

      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <Button variant="outline" onClick={onClose} disabled={busy !== null}>
          Cancel
        </Button>
        <Button variant="outline" onClick={() => void send(false)} disabled={!file || busy !== null}>
          {busy === "check" ? "Checking..." : "Check file"}
        </Button>
        <Button onClick={() => void send(true)} disabled={!canSave || busy !== null} data-testid="admin-save">
          {busy === "save" ? "Saving..." : live || result?.correction ? "Save corrections" : "Save questions"}
        </Button>
      </div>
    </Modal>
  );
}

function CorrectionSummary({ c }: { c: NonNullable<AdminImportResponse["correction"]> }) {
  const nothing = !c.answerChanges.length && !c.otherChanges.length;
  return (
    <div className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
      {nothing ? (
        <p>Nothing changes: this file is the same as the questions already saved.</p>
      ) : (
        <>
          {c.answerChanges.length > 0 && (
            <p>
              <strong>Answer key changes:</strong> {c.answerChanges.map((x) => `Q${x.qNo} ${x.from} → ${x.to}`).join(", ")}
            </p>
          )}
          {c.otherChanges.length > 0 && (
            <p className="mt-1">
              <strong>Other changes</strong> (text, options, marks, images or solutions): {c.otherChanges.map((n) => `Q${n}`).join(", ")}
            </p>
          )}
          <p className="mt-2">
            {c.attempts
              ? `${c.attempts} attempt(s) will get the corrected questions; submitted ones are marked again.`
              : "No one has taken this test yet."}
          </p>
        </>
      )}
    </div>
  );
}

/* ---------------- preview ---------------- */

function PreviewDialog({ test, onClose }: { test: AdminTestRow; onClose: () => void }) {
  const [questions, setQuestions] = useState<AdminQuestion[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void api<AdminQuestion[]>(`/api/admin/tests/${test.code}/questions`).then((r) => {
      if (cancelled) return;
      if (r.ok) setQuestions(r.value);
      else setError(r.error);
    });
    return () => {
      cancelled = true;
    };
  }, [test.code]);

  return (
    <Modal title={`Preview · ${test.code}`} onClose={onClose} wide>
      <p className="mt-1 text-sm text-ink-muted">Exactly as students will see the questions, with the answer and solution marked for you.</p>
      {error && <p className="mt-4 text-sm text-danger">{error}</p>}
      {!questions && !error && <p className="mt-6 text-sm text-ink-muted">Loading questions…</p>}
      <ol className="mt-5 space-y-5">
        {questions?.map((q) => (
          <li key={q.qNo} className="rounded-2xl p-4 ring-1 ring-line">
            <p className="text-xs font-semibold text-steel">
              Q{q.qNo} · {q.subject}
              {q.topic && ` · ${q.topic}`}
              {q.difficulty && ` · ${q.difficulty}`} · +{q.marks} / −{q.negativeMarks}
            </p>
            <div className="mt-2 text-ink">
              <RichText text={q.text} testCode={test.code} />
            </div>
            {q.image && <MediaImage testCode={test.code} file={q.image} className="my-2" />}
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {(["A", "B", "C", "D"] as const).map((k) => (
                <li
                  key={k}
                  className={cn("flex gap-2 rounded-xl px-3 py-2 text-sm ring-1", q.correctOption === k ? "bg-emerald-50 ring-emerald-300" : "ring-line")}
                >
                  <span className="font-bold text-steel">{k}</span>
                  <RichText text={q.options[k]} testCode={test.code} />
                </li>
              ))}
            </ul>
            {(q.solutionText || q.solutionImage) && (
              <div className="mt-3 rounded-xl bg-ice/70 px-3 py-2 text-sm text-ink">
                <span className="font-semibold">Solution: </span>
                {q.solutionText && <RichText text={q.solutionText} testCode={test.code} />}
                {q.solutionImage && <MediaImage testCode={test.code} file={q.solutionImage} className="my-2" />}
              </div>
            )}
          </li>
        ))}
      </ol>
    </Modal>
  );
}
