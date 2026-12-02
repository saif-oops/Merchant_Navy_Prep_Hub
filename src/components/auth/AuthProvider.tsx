"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { StudentProfile } from "@/lib/auth";

interface AuthState {
  user: StudentProfile | null;
  /** False until the session has been checked with the server. */
  ready: boolean;
  signIn: (user: StudentProfile) => void;
  /** Resolves false when the server could not end the session; the student then stays signed in. */
  signOut: () => Promise<boolean>;
}

const AuthContext = createContext<AuthState | null>(null);

/** Signed-in student, read from the server session (http-only cookie "mnph_session"). */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<StudentProfile | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me", { credentials: "same-origin", cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { value?: StudentProfile } | null) => {
        if (!cancelled) setUser(data?.value ?? null);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback((u: StudentProfile) => setUser(u), []);
  const signOut = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
      if (!res.ok) return false;
    } catch {
      return false;
    }
    setUser(null);
    return true;
  }, []);

  return <AuthContext.Provider value={{ user, ready, signIn, signOut }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
