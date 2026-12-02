"use client";

import Link from "next/link";
import { Play } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import { useAuth } from "./AuthProvider";

/** "Start Free" button for a free mock test. Opens /test/<code>; visitors log in (or register) first. */
export function StartTestButton({ testCode, className }: { testCode: string; className?: string }) {
  const { user } = useAuth();
  const testHref = `/test/${testCode}`;
  const href = user ? testHref : `/login?next=${encodeURIComponent(testHref)}`;
  return (
    <Link href={href} className={buttonClasses("navy", "md", className)} data-testid={`start-test-${testCode}`}>
      <Play className="size-4" aria-hidden />
      Start Free
    </Link>
  );
}
