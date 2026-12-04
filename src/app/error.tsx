"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/primitives";

/** Shown when a page throws (for example, the database cannot be reached). Header and footer stay. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="bg-mesh relative overflow-hidden">
      <div className="bg-chart-grid absolute inset-0" aria-hidden />
      <Container className="relative flex flex-col items-center pt-48 pb-28 text-center">
        <h1 className="font-display text-4xl font-semibold text-ink sm:text-5xl">Something went wrong</h1>
        <p className="mt-3 max-w-md text-ink-muted">
          This page could not load just now. Please try again in a moment. If it keeps happening, contact us.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button onClick={() => retry()}>Try again</Button>
          <ButtonLink href="/" variant="outline">
            Back to home
          </ButtonLink>
        </div>
      </Container>
    </div>
  );
}
