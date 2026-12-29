"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ViolationType } from "@/lib/test-types";

/** Same event reported twice within this window counts once (e.g. Alt+Tab fires blur and hidden). */
const DEDUPE_MS = 1500;
/** Ignore events right after the screen opens (switching to full screen can fire a blur). */
const START_GRACE_MS = 2000;
/** How long the screen stays blurred after PrintScreen. */
const PRINT_SHIELD_MS = 1500;
/**
 * Phones and tablets only: a hide (or blur) shorter than this is not counted.
 * Pressing the power button turns the screen off and fires the same "hidden" event as switching apps, and the
 * browser gives no reliable way to tell a screen lock from an app switch. So on touch devices we wait until the
 * page is shown again and count it only if it was away for at least this long. The first short hide shows a
 * friendly reminder instead of a warning; later short hides are ignored. Desktop behaviour is unchanged.
 */
const TOUCH_AWAY_MIN_MS = 3000;

function isTouchDevice(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
}

/** How long to wait for full screen before treating it as unavailable in this browser. */
const FULL_SCREEN_TIMEOUT_MS = 1500;
const FS_UNAVAILABLE_EVENT = "mnph:fullscreen-unavailable";
/** Set when this browser claims full screen support but refuses it (some in-app and embedded browsers). */
let fullScreenUnavailable = false;

function markFullScreenUnavailable() {
  if (fullScreenUnavailable) return;
  fullScreenUnavailable = true;
  window.dispatchEvent(new Event(FS_UNAVAILABLE_EVENT));
}

/** Full screen is required only where it works and the device is not a phone or tablet. */
export function fullScreenRequired(): boolean {
  if (typeof document === "undefined" || fullScreenUnavailable) return false;
  const coarse = typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
  return Boolean(document.fullscreenEnabled) && !coarse;
}

/**
 * Ask for full screen. Must be called directly inside a click handler. Never throws.
 * If the browser refuses or ignores the request, full screen stops being required for this visit,
 * so the student is never locked out; the other checks and the watermark still apply.
 */
export function enterFullScreen(): void {
  if (!fullScreenRequired() || document.fullscreenElement) return;
  const request = document.documentElement.requestFullscreen?.();
  if (!request) return markFullScreenUnavailable();
  // Once the browser grants full screen it works here, even if the student presses Esc straight away.
  let granted = false;
  const onChange = () => {
    if (document.fullscreenElement) granted = true;
  };
  document.addEventListener("fullscreenchange", onChange);
  request.then(
    () => {
      granted = true;
    },
    () => markFullScreenUnavailable(),
  );
  setTimeout(() => {
    document.removeEventListener("fullscreenchange", onChange);
    if (!granted && !document.fullscreenElement) markFullScreenUnavailable();
  }, FULL_SCREEN_TIMEOUT_MS);
}

export function exitFullScreen(): void {
  if (typeof document !== "undefined" && document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
}

const BLOCKED_WITH_CTRL = new Set(["c", "x", "v", "p", "s", "u", "a"]);
const BLOCKED_WITH_CTRL_SHIFT = new Set(["i", "j", "c", "k"]);

function isBlockedShortcut(e: KeyboardEvent): boolean {
  if (e.key === "F12") return true;
  const mod = e.ctrlKey || e.metaKey;
  if (!mod) return false;
  const k = e.key.toLowerCase();
  if (e.shiftKey && BLOCKED_WITH_CTRL_SHIFT.has(k)) return true;
  // Cmd+Option+I / J / C on Mac opens developer tools.
  if (e.metaKey && e.altKey && BLOCKED_WITH_CTRL_SHIFT.has(k)) return true;
  return BLOCKED_WITH_CTRL.has(k);
}

export interface AntiCheatState {
  /** The student is on another tab or window: questions are blurred. */
  away: boolean;
  /** PrintScreen was just pressed: questions are blurred for a moment. */
  shield: boolean;
  /** Full screen is required but not active (left it, or the page was reloaded). */
  needsFullScreen: boolean;
  returnToFullScreen: () => void;
  /** Friendly reminder (not a warning) shown once on phones after a short screen-off. */
  notice: string | null;
  dismissNotice: () => void;
}

/**
 * Anti-cheating measures for the test screen. Events are reported through `onViolation` while `active` is true
 * (pass false once the test is ending). Copy, paste, selection, right-click and
 * common shortcuts are blocked only while this hook is mounted.
 */
export function useAntiCheat({ active, onViolation }: { active: boolean; onViolation: (type: ViolationType) => void }): AntiCheatState {
  const [away, setAway] = useState(false);
  const [shield, setShield] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [requireFs, setRequireFs] = useState(fullScreenRequired);
  const [needsFullScreen, setNeedsFullScreen] = useState(() => requireFs && !document.fullscreenElement);

  useEffect(() => {
    const unavailable = () => {
      setRequireFs(false);
      setNeedsFullScreen(false);
    };
    window.addEventListener(FS_UNAVAILABLE_EVENT, unavailable);
    return () => window.removeEventListener(FS_UNAVAILABLE_EVENT, unavailable);
  }, []);

  const activeRef = useRef(active);
  const reportRef = useRef(onViolation);
  useEffect(() => {
    activeRef.current = active;
    reportRef.current = onViolation;
  }, [active, onViolation]);

  useEffect(() => {
    const mountedAt = Date.now();
    let lastAt = 0;
    let shieldTimer: ReturnType<typeof setTimeout> | null = null;
    const touch = isTouchDevice();
    // Touch devices: when the page was hidden / lost focus (null while present), and whether a hide happened since the blur.
    let hiddenAt: number | null = null;
    let blurredAt: number | null = null;
    let hidSinceBlur = false;
    let shortHideNoticed = false;

    const report = (type: ViolationType) => {
      const now = Date.now();
      if (!activeRef.current || now - mountedAt < START_GRACE_MS || now - lastAt < DEDUPE_MS) return;
      lastAt = now;
      reportRef.current(type);
    };

    /** Touch devices: decide after the student is back whether the time away counts (see TOUCH_AWAY_MIN_MS). */
    const touchReturn = (since: number | null, type: ViolationType) => {
      if (since === null) return;
      if (Date.now() - since >= TOUCH_AWAY_MIN_MS) {
        report(type);
      } else if (!shortHideNoticed && activeRef.current) {
        shortHideNoticed = true;
        setNotice("Please keep this test open and the screen on until you submit. Leaving the test can count as a warning.");
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        setAway(true);
        if (touch) {
          hiddenAt ??= Date.now();
          hidSinceBlur = true;
        } else {
          report("tab-switch");
        }
      } else {
        if (touch) {
          touchReturn(hiddenAt, "tab-switch");
          hiddenAt = null;
        }
        if (document.hasFocus()) setAway(false);
      }
    };
    const onBlur = () => {
      setAway(true);
      if (touch) {
        blurredAt ??= Date.now();
        hidSinceBlur = false;
      } else {
        report("window-blur");
      }
    };
    const onFocus = () => {
      setAway(false);
      if (touch) {
        // A hide during the blur is already handled by onVisibility.
        if (!hidSinceBlur) touchReturn(blurredAt, "window-blur");
        blurredAt = null;
        hidSinceBlur = false;
      }
    };

    const onFullScreenChange = () => {
      if (!requireFs) return;
      if (document.fullscreenElement) {
        setNeedsFullScreen(false);
      } else {
        setNeedsFullScreen(true);
        report("fullscreen-exit");
      }
    };

    const printScreen = () => {
      setShield(true);
      if (shieldTimer) clearTimeout(shieldTimer);
      shieldTimer = setTimeout(() => setShield(false), PRINT_SHIELD_MS);
      // Best effort: replace what the screenshot put on the clipboard.
      navigator.clipboard?.writeText(" ").catch(() => {});
      report("print-screen");
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "PrintScreen") {
        e.preventDefault();
        printScreen();
        return;
      }
      if (isBlockedShortcut(e)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    // Windows sends only keyup for PrintScreen.
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "PrintScreen") printScreen();
    };
    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      report("right-click");
    };
    const block = (e: Event) => e.preventDefault();

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    document.addEventListener("fullscreenchange", onFullScreenChange);
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    document.addEventListener("contextmenu", onContextMenu, true);
    for (const t of ["copy", "cut", "paste", "dragstart", "selectstart"]) document.addEventListener(t, block, true);

    return () => {
      if (shieldTimer) clearTimeout(shieldTimer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("fullscreenchange", onFullScreenChange);
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
      document.removeEventListener("contextmenu", onContextMenu, true);
      for (const t of ["copy", "cut", "paste", "dragstart", "selectstart"]) document.removeEventListener(t, block, true);
    };
  }, [requireFs]);

  // Keep the screen awake during the test, so a phone locking itself is not counted as leaving.
  useEffect(() => {
    type WakeLock = { release: () => Promise<void> };
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<WakeLock> } };
    if (!nav.wakeLock) return;
    let lock: WakeLock | null = null;
    let done = false;
    const acquire = () => {
      if (done || document.visibilityState !== "visible") return;
      nav.wakeLock!
        .request("screen")
        .then((l) => {
          if (done) void l.release().catch(() => {});
          else lock = l;
        })
        .catch(() => {});
    };
    acquire();
    // The browser drops the lock when the page is hidden; take it again on return.
    document.addEventListener("visibilitychange", acquire);
    return () => {
      done = true;
      document.removeEventListener("visibilitychange", acquire);
      void lock?.release().catch(() => {});
    };
  }, []);

  const returnToFullScreen = useCallback(() => enterFullScreen(), []);
  const dismissNotice = useCallback(() => setNotice(null), []);

  return { away, shield, needsFullScreen, returnToFullScreen, notice, dismissNotice };
}
