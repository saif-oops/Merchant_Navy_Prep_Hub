"use client";

import Link from "next/link";
import { Lock, LogIn } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { useAuth } from "./AuthProvider";
import { useLoginHref } from "./useLoginHref";

/**
 * Free test button. Visitors must log in (or register) first.
 * The test screens are built in a later step, so signed-in students see that the test opens at launch.
 */
export function StartTestButton({ className }: { className?: string }) {
  const { user } = useAuth();
  const loginHref = useLoginHref();

  if (!user) {
    return (
      <Link href={loginHref} className={buttonClasses("navy", "md", className)}>
        <LogIn className="size-4" aria-hidden />
        Log in to start
      </Link>
    );
  }
  return (
    <Button variant="navy" size="md" className={className} disabled>
      <Lock className="size-4" aria-hidden />
      Test opens at launch
    </Button>
  );
}
