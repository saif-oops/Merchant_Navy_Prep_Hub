"use client";

import Link from "next/link";
import { useState } from "react";
import { Play } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { useAuth } from "./AuthProvider";
import { useLoginHref } from "./useLoginHref";

/**
 * "Start Free" button for a free mock test. Visitors log in (or register) first.
 * The test screens are built in a later step, so signed-in students are told the test opens at launch.
 */
export function StartTestButton({ className }: { className?: string }) {
  const { user } = useAuth();
  const loginHref = useLoginHref();
  const [note, setNote] = useState<string | null>(null);

  if (!user) {
    return (
      <Link href={loginHref} className={buttonClasses("navy", "md", className)}>
        <Play className="size-4" aria-hidden />
        Start Free
      </Link>
    );
  }
  return (
    <div className={className}>
      <Button variant="navy" size="md" className="w-full" onClick={() => setNote("Free tests open at launch.")}>
        <Play className="size-4" aria-hidden />
        Start Free
      </Button>
      <p className="mt-2 text-center text-sm text-ink-muted empty:hidden" aria-live="polite">
        {note}
      </p>
    </div>
  );
}
