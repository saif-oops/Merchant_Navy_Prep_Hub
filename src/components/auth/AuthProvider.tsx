"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";
import type { StudentProfile } from "@/lib/auth";

const SESSION_KEY = "mnph-session-v1";
const CHANGE_EVENT = "mnph-session-change";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}
function readRaw(): string {
  try {
    return localStorage.getItem(SESSION_KEY) ?? "";
  } catch {
    return "";
  }
}
function writeRaw(value: string) {
  try {
    if (value) localStorage.setItem(SESSION_KEY, value);
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

interface AuthState {
  user: StudentProfile | null;
  /** False during server render and the first client paint. */
  ready: boolean;
  signIn: (user: StudentProfile) => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

/**
 * Signed-in student for the preview build, kept in this browser.
 * The backend phase replaces this with a secure, http-only session cookie.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const raw = useSyncExternalStore(subscribe, readRaw, () => "\u0000server");
  const ready = raw !== "\u0000server";

  const user = useMemo<StudentProfile | null>(() => {
    if (!ready || !raw) return null;
    try {
      return JSON.parse(raw) as StudentProfile;
    } catch {
      return null;
    }
  }, [raw, ready]);

  const signIn = useCallback((u: StudentProfile) => writeRaw(JSON.stringify(u)), []);
  const signOut = useCallback(() => writeRaw(""), []);

  return <AuthContext.Provider value={{ user, ready, signIn, signOut }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
