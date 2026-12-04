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

    const scan = () => {
      for (const el of main.querySelectorAll<HTMLElement>(TARGETS)) {
        if (seen.has(el)) continue;
        const box = el.getBoundingClientRect();
        // Not laid out yet (e.g. inside a closed panel): look again on the next change.
        if (box.height === 0) continue;
        seen.add(el);
        // Leave alone anything already on screen (or scrolled past).
        if (box.top < window.innerHeight || shouldSkip(el)) continue;
        held.set(el, el.animate([HIDDEN, HIDDEN], { duration: 1, fill: "forwards" }));
        io.observe(el);
      }
    };

    // Content that streams in later (or appears after a click) is picked up too.
    let queued = false;
    const mo = new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        scan();
      });
    });

    // Never keep a focused element invisible: keyboard users see it straight away.
    const onFocus = (ev: FocusEvent) => {
      const target = ev.target as Node | null;
      for (const el of held.keys()) if (target && el.contains(target)) show(el, 0);
    };

    scan();
    mo.observe(main, { childList: true, subtree: true });
    main.addEventListener("focusin", onFocus);
    // Printing shows everything.
    window.addEventListener("beforeprint", showAll);

    return () => {
      io.disconnect();
      mo.disconnect();
      main.removeEventListener("focusin", onFocus);
      window.removeEventListener("beforeprint", showAll);
      showAll();
    };
  }, [pathname]);

  return null;
}
