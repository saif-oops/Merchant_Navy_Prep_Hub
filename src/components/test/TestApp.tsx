"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Hourglass, CircleSlash } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { Container, panel } from "@/components/ui/primitives";
import { PageLoading } from "@/components/PageLoading";
import type { AttemptView, ResultSummary, TestOverview } from "@/lib/test-types";
import { enterFullScreen, exitFullScreen } from "./anti-cheat";
import { ExamScreen } from "./ExamScreen";
import { Instructions } from "./Instructions";
import { ResultView } from "./ResultView";

type State =
  | { kind: "loading" }
  | { kind: "message"; icon: typeof Lock; title: string; text: string; action?: { label: string; href: string } }
  | { kind: "instructions"; test: TestOverview }
  | { kind: "exam"; view: AttemptView }
  | { kind: "result"; result: ResultSummary; note?: string };

async function getJson<T>(url: string, init?: RequestInit): Promise<{ status: number; value?: T; data: Record<string, unknown> }> {
  const res = await fetch(url, { cache: "no-store", ...init });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { status: res.status, value: data.value as T | undefined, data };
}

const NOT_FOUND: State = { kind: "message", icon: CircleSlash, title: "Test not found", text: "This test does not exist or is not open yet.", action: { label: "See mock tests", href: "/mock-tests" } };
const FAILED: State = { kind: "message", icon: CircleSlash, title: "Something went wrong", text: "Could not load the test. Check your internet and refresh the page." };

/** Loads the test for the signed-in student and switches between instructions, exam and result. */
export function TestApp({ code }: { code: string }) {
  const router = useRouter();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [startError, setStartError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const toLogin = useCallback(() => router.replace(`/login?next=${encodeURIComponent(`/test/${code}`)}`), [router, code]);

  const showResult = useCallback(async (attemptId: string, note?: string) => {
    const r = await getJson<ResultSummary>(`/api/attempts/${attemptId}/result`);
    setState(r.value ? { kind: "result", result: r.value, note } : FAILED);
  }, []);

  const openAttempt = useCallback(
    async (attemptId: string) => {
      const r = await getJson<AttemptView>(`/api/attempts/${attemptId}`);
      if (r.status === 401) return toLogin();
      if (!r.value) return setState(FAILED);
      if (r.value.status === "submitted") return showResult(attemptId);
      setState({ kind: "exam", view: r.value });
    },
    [showResult, toLogin],
  );

  useEffect(() => {
    (async () => {
      const r = await getJson<TestOverview>(`/api/tests/${encodeURIComponent(code)}`);
      if (r.status === 401) return toLogin();
      if (r.status === 404) return setState(NOT_FOUND);
      const test = r.value;
      if (!test) return setState(FAILED);
      if (test.access === "buy") {
        return setState({
          kind: "message",
          icon: Lock,
          title: "Buy this test series",
          text: `${test.title} is part of a paid test series. Buy the series to take this test.`,
          action: test.productSlug ? { label: "Buy this test series", href: `/test-series/${test.productSlug}` } : undefined,
        });
      }
      if (test.access === "unavailable") {
        return setState({ kind: "message", icon: Hourglass, title: test.title, text: "This test opens soon. Its questions are being prepared." });
      }
      if (test.inProgressAttemptId) return openAttempt(test.inProgressAttemptId);
      if (test.access === "used" && test.lastSubmittedAttemptId) {
        return showResult(test.lastSubmittedAttemptId, `You have used all ${test.attemptsAllowed} attempt${test.attemptsAllowed === 1 ? "" : "s"} for this test.`);
      }
      setState({ kind: "instructions", test });
    })().catch(() => setState(FAILED));
  }, [code, openAttempt, showResult, toLogin]);

  // The exam overlay scrolls inside itself; other views start at the top of the page.
  useEffect(() => {
    if (state.kind !== "exam") window.scrollTo(0, 0);
  }, [state.kind]);

  const start = async () => {
    // Full screen must be requested inside the click, before anything is awaited.
    enterFullScreen();
    setBusy(true);
    setStartError(null);
    try {
      const r = await getJson<{ attemptId: string }>(`/api/tests/${encodeURIComponent(code)}/start`, { method: "POST" });
      if (r.status === 401) return toLogin();
      if (!r.value) {
        exitFullScreen();
        return setStartError(String(r.data.error ?? "Could not start the test. Please try again."));
      }
      await openAttempt(r.value.attemptId);
    } catch {
      exitFullScreen();
      setStartError("Could not start the test. Check your internet and try again.");
    } finally {
      setBusy(false);
    }
  };

  switch (state.kind) {
    case "loading":
      return <PageLoading />;
    case "instructions":
      return <Instructions test={state.test} busy={busy} error={startError} onStart={start} />;
    case "exam": {
      const id = state.view.id;
      return (
        <ExamScreen
          view={state.view}
          onResult={(result) => (result ? setState({ kind: "result", result }) : void showResult(id))}
          onLoggedOut={toLogin}
        />
      );
    }
    case "result":
      return (
        <>
          {state.note && (
            <Container className="pt-36 -mb-28 sm:pt-40">
              <p data-testid="attempts-used-note" className="rounded-2xl bg-ice px-4 py-3 text-sm font-medium text-steel ring-1 ring-line">{state.note}</p>
            </Container>
          )}
          <ResultView result={state.result} />
        </>
      );
    case "message": {
      const Icon = state.icon;
      return (
        <Container className="pt-36 pb-24 sm:pt-40">
          <div data-testid="test-message" className={`${panel} mx-auto max-w-xl p-8 text-center sm:p-10`}>
            <span className="icon-3d mx-auto inline-flex size-12 items-center justify-center rounded-2xl text-white">
              <Icon className="size-6" aria-hidden />
            </span>
            <h1 className="mt-4 font-display text-2xl font-semibold text-ink" data-testid="test-message-title">{state.title}</h1>
            <p className="mt-2 text-ink-muted">{state.text}</p>
            {state.action && (
              <ButtonLink href={state.action.href} variant="primary" className="mt-6" data-testid="test-message-action">
                {state.action.label}
              </ButtonLink>
            )}
          </div>
        </Container>
      );
    }
  }
}
