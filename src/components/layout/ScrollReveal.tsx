"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Scroll reveal: as the visitor scrolls down, each section and each card fades and slides
 * up into place, one after another.
 *
 * Everything is done with the Web Animations API (`element.animate`), never by adding
 * attributes, classes or styles to the page. React may still be hydrating parts of the page
 * when this runs, and any change to the HTML there would cause a hydration mismatch.
 *
 * Only content that starts below the screen is hidden, and only after the page has loaded,
 * so nothing disappears in front of the visitor and the page still works without JavaScript.
 * Skipped for visitors who prefer reduced motion and on the test, report and dashboard screens.
 * Opt out inside any element with `data-no-reveal`; opt a single element in with `data-reveal`.
 */

const SKIP_PATHS = /^\/(test|report|dashboard|admin)(\/|$)/;
/** What fades in: whole sections, cards in a grid, and anything marked `data-reveal`. */
const TARGETS = "section, .grid > article, [data-reveal]";
/** Gap between items that come into view together, and the longest wait. */
const STEP_MS = 90;
const MAX_DELAY_MS = 540;
const DURATION_MS = 800;
const EASING = "cubic-bezier(0.2, 0.7, 0.2, 1)";
/** `translate` (not `transform`), so card hover lifts that use `transform` keep working. */
const HIDDEN: Keyframe = { opacity: 0, translate: "0 36px" };
const SHOWN: Keyframe = { opacity: 1, translate: "0 0" };
/** Page changes are scanned at most this often. */
const SCAN_DEBOUNCE_MS = 150;
/** Stop watching the page once nothing is waiting and no new content has appeared for this long. */
const QUIET_MS = 4000;
/** Within this many pixels of the bottom counts as "scrolled to the end". */
const BOTTOM_SLACK_PX = 4;

function shouldSkip(el: HTMLElement) {
  if (el.closest('[aria-roledescription="carousel"], [data-no-reveal]')) return true;
  const style = getComputedStyle(el);
  // Keep sticky stacks and elements that already have their own animation as they are.
  return style.position === "sticky" || style.position === "fixed" || style.animationName !== "none";
}

export function ScrollReveal() {
  const pathname = usePathname();

  useEffect(() => {
    if (SKIP_PATHS.test(pathname)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const main = document.getElementById("main");
    if (!main) return;

    const seen = new WeakSet<Element>();
    /** Elements waiting below the screen, with the animation that holds them invisible. */
    const held = new Map<HTMLElement, Animation>();

    const show = (el: HTMLElement, delay: number) => {
      const hold = held.get(el);
      if (!hold) return;
      held.delete(el);
      io.unobserve(el);
      hold.cancel();
      // `backwards` keeps it hidden during the delay; nothing stays on the element afterwards.
      el.animate([HIDDEN, SHOWN], { duration: DURATION_MS, delay, easing: EASING, fill: "backwards" });
    };

    /** Reveal everything still waiting, top to bottom, with the usual stagger. */
    const showWaiting = () => {
      const waiting = [...held.keys()].sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
      waiting.forEach((el, i) => show(el, Math.min(i * STEP_MS, MAX_DELAY_MS)));
    };

    const showAll = () => {
      for (const [el, hold] of held) {
        hold.cancel();
        io.unobserve(el);
      }
      held.clear();
    };

    const io = new IntersectionObserver(
      (entries) => {
        const entering = entries
          .filter((e) => e.isIntersecting)
          .map((e) => e.target as HTMLElement)
          .sort((a, b) => {
            const ra = a.getBoundingClientRect();
            const rb = b.getBoundingClientRect();
            return ra.top - rb.top || ra.left - rb.left;
          });
        entering.forEach((el, i) => show(el, Math.min(i * STEP_MS, MAX_DELAY_MS)));
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0 },
    );

    /** True when something new was found (on or off screen). */
    const scan = () => {
      let found = false;
      for (const el of main.querySelectorAll<HTMLElement>(TARGETS)) {
        if (seen.has(el)) continue;
        const box = el.getBoundingClientRect();
        // Not laid out yet (e.g. inside a closed panel): look again on the next change.
        if (box.height === 0) continue;
        seen.add(el);
        found = true;
        // Leave alone anything already on screen (or scrolled past).
        if (box.top < window.innerHeight || shouldSkip(el)) continue;
        held.set(el, el.animate([HIDDEN, HIDDEN], { duration: 1, fill: "forwards" }));
        io.observe(el);
      }
      return found;
    };

    // At the very bottom a short last section may never cross the observer's line: show whatever is left.
    let scrollQueued = false;
    const atBottom = () => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - BOTTOM_SLACK_PX;
    const onScroll = () => {
      if (scrollQueued || held.size === 0) return;
      scrollQueued = true;
      requestAnimationFrame(() => {
        scrollQueued = false;
        if (atBottom()) showWaiting();
      });
    };

    // Content that streams in later (or appears after a click) is picked up too, with a debounce so a burst of
    // changes costs one scan. Once the page is quiet and nothing is waiting, stop watching altogether.
    let scanTimer: ReturnType<typeof setTimeout> | null = null;
    let quietTimer: ReturnType<typeof setTimeout> | null = null;
    let watching = true;
    const stopWatching = () => {
      watching = false;
      mo.disconnect();
      if (scanTimer) clearTimeout(scanTimer);
      if (quietTimer) clearTimeout(quietTimer);
    };
    const armQuiet = () => {
      if (quietTimer) clearTimeout(quietTimer);
      quietTimer = setTimeout(() => {
        if (held.size === 0) stopWatching();
        else armQuiet();
      }, QUIET_MS);
    };
    const mo = new MutationObserver(() => {
      if (!watching || scanTimer) return;
      scanTimer = setTimeout(() => {
        scanTimer = null;
        if (scan()) armQuiet();
      }, SCAN_DEBOUNCE_MS);
    });

    // Never keep a focused element invisible: keyboard users see it straight away.
    const onFocus = (ev: FocusEvent) => {
      const target = ev.target as Node | null;
      for (const el of held.keys()) if (target && el.contains(target)) show(el, 0);
    };

    scan();
    mo.observe(main, { childList: true, subtree: true });
    armQuiet();
    main.addEventListener("focusin", onFocus);
    window.addEventListener("scroll", onScroll, { passive: true });
    // Printing shows everything.
    window.addEventListener("beforeprint", showAll);

    return () => {
      io.disconnect();
      stopWatching();
      main.removeEventListener("focusin", onFocus);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("beforeprint", showAll);
      showAll();
    };
  }, [pathname]);

  return null;
}
