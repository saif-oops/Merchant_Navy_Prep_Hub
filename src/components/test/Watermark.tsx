"use client";

import { useEffect, useRef } from "react";

export interface WatermarkProps {
  /** Student's name as registered. */
  name: string;
  /** Last 4 digits of the student's phone. */
  phoneLast4: string;
  /** When the attempt started (ISO); shown in India time. */
  at: string;
  /** Called with true while the watermark is missing or hidden, and false once it is restored. */
  onTamper?: (tampered: boolean) => void;
}

const TILE_W = 300;
const TILE_H = 170;
const OPACITY = "0.13";
const CHECK_EVERY_MS = 1500;

/** "02-12-2026 21:40" in India time. */
export function indiaStamp(iso: string): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date(iso))
      .map((x) => [x.type, x.value]),
  );
  return `${p.day}-${p.month}-${p.year} ${p.hour}:${p.minute}`;
}

function loadLogo(): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    const done = (ok: boolean) => resolve(ok ? img : null);
    img.onload = () => done(true);
    img.onerror = () => done(false);
    setTimeout(() => done(img.complete && img.naturalWidth > 0), 4000);
    img.src = "/brand/logo.png";
  });
}

/** One diagonal tile: logo, then name with masked phone, then the date and time. */
async function makeTile(lines: [string, string]): Promise<string> {
  const scale = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  const canvas = document.createElement("canvas");
  canvas.width = TILE_W * scale;
  canvas.height = TILE_H * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.scale(scale, scale);
  ctx.translate(TILE_W / 2, TILE_H / 2);
  ctx.rotate((-30 * Math.PI) / 180);
  const logo = await loadLogo();
  let y = -18;
  if (logo) {
    const w = 104;
    const h = (logo.naturalHeight / logo.naturalWidth) * w;
    ctx.drawImage(logo, -w / 2, -h - 8, w, h);
    y = 6;
  }
  ctx.fillStyle = "#021E4E";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '600 13px Inter, "Segoe UI", Arial, sans-serif';
  ctx.fillText(lines[0], 0, y);
  ctx.font = '500 11px Inter, "Segoe UI", Arial, sans-serif';
  ctx.fillText(lines[1], 0, y + 17);
  return canvas.toDataURL("image/png");
}

/** Styles applied inline with !important, so page CSS cannot override them. */
function styleFor(tile: string): Record<string, string> {
  return {
    position: "fixed",
    inset: "0",
    width: "100vw",
    height: "100vh",
    "z-index": "2147483000",
    "pointer-events": "none",
    "background-image": `url("${tile}")`,
    "background-repeat": "repeat",
    "background-size": `${TILE_W}px ${TILE_H}px`,
    opacity: OPACITY,
    display: "block",
    visibility: "visible",
    transform: "none",
    filter: "none",
    "clip-path": "none",
    "mix-blend-mode": "normal",
    // Print the watermark in "Save as PDF" even when background graphics are off.
    "-webkit-print-color-adjust": "exact",
    "print-color-adjust": "exact",
  };
}

function isIntact(el: HTMLElement, tile: string): boolean {
  if (!el.isConnected || el.parentElement !== document.body) return false;
  const cs = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  return (
    cs.display !== "none" &&
    cs.visibility === "visible" &&
    Number(cs.opacity) >= 0.08 &&
    cs.backgroundImage.includes(tile.slice(0, 64)) &&
    (cs.transform === "none" || cs.transform === "") &&
    (cs.filter === "none" || cs.filter === "") &&
    (cs.clipPath === "none" || cs.clipPath === "") &&
    cs.position === "fixed" &&
    r.width >= window.innerWidth * 0.9 &&
    r.height >= window.innerHeight * 0.9 &&
    Number(cs.zIndex) >= 2147483000
  );
}

/**
 * Tiled, diagonal, see-through watermark with the site logo, the student's name, masked phone and attempt time.
 * It lives directly on <body>, outside React, and is re-created if it is removed, hidden or restyled.
 * Shown on the test screen and reused later by the report pages.
 */
export function Watermark({ name, phoneLast4, at, onTamper }: WatermarkProps) {
  const onTamperRef = useRef(onTamper);
  useEffect(() => {
    onTamperRef.current = onTamper;
  }, [onTamper]);

  useEffect(() => {
    let disposed = false;
    let el: HTMLElement | null = null;
    let tile = "";
    // Start as "missing" so the questions stay hidden until the first watermark is confirmed.
    let tampered = true;
    // A random attribute name per mount makes the overlay harder to target with a saved CSS rule.
    const attr = `data-w${Math.random().toString(36).slice(2, 8)}`;
    const elementObserver = new MutationObserver(() => check());
    const bodyObserver = new MutationObserver(() => check());

    const setTampered = (v: boolean) => {
      if (tampered === v) return;
      tampered = v;
      onTamperRef.current?.(v);
    };

    const create = () => {
      elementObserver.disconnect();
      if (el?.isConnected) el.remove();
      el = document.createElement("div");
      el.setAttribute(attr, "");
      el.setAttribute("aria-hidden", "true");
      for (const [k, v] of Object.entries(styleFor(tile))) el.style.setProperty(k, v, "important");
      document.body.appendChild(el);
      elementObserver.observe(el, { attributes: true });
    };

    const check = () => {
      if (disposed || !tile) return;
      if (el && isIntact(el, tile)) {
        setTampered(false);
        return;
      }
      setTampered(true);
      create();
      // Hide the questions until the restored watermark is confirmed on the next check.
    };

    (async () => {
      tile = await makeTile([`${name} · xxxxxx${phoneLast4}`, indiaStamp(at)]);
      if (disposed || !tile) return;
      create();
      bodyObserver.observe(document.body, { childList: true });
      check();
    })();
    const interval = setInterval(check, CHECK_EVERY_MS);

    return () => {
      disposed = true;
      clearInterval(interval);
      elementObserver.disconnect();
      bodyObserver.disconnect();
      if (el?.isConnected) el.remove();
      onTamperRef.current?.(false);
    };
  }, [name, phoneLast4, at]);

  return null;
}
