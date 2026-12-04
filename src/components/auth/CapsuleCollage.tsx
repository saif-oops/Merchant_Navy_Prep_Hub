import Image from "next/image";
import { Globe } from "@/components/ui/Globe";
import { cn } from "@/lib/format";

/** Solid capsule backdrops, all from the logo palette. */
const tones = {
  brand: "bg-brand",
  bright: "bg-brand-bright",
  sky: "bg-sky",
  steel: "bg-steel",
  navy: "bg-navy",
} as const;
type Tone = keyof typeof tones;

interface Capsule {
  src: string;
  alt: string;
  tone: Tone;
  /** Capsule height in px (width is fixed). */
  h: number;
  /** CSS object-position for the photo inside the capsule. */
  pos: string;
}

/**
 * Owner-supplied photos (officers, cadets and students), background removed, each on a solid logo colour.
 * Three columns of two, the middle column raised, like the reference design.
 */
const columns: { top: number; items: Capsule[] }[] = [
  {
    top: 140,
    items: [
      { src: "/images/login/cut-officer-woman.webp", alt: "Smiling woman officer in white uniform with epaulettes", tone: "steel", h: 360, pos: "50% 0%" },
      { src: "/images/login/cut-school-girl.webp", alt: "School student holding a notebook", tone: "sky", h: 330, pos: "50% 0%" },
    ],
  },
  {
    top: 0,
    items: [
      { src: "/images/login/cut-officer-lookout.webp", alt: "Ship's officer keeping lookout with binoculars", tone: "brand", h: 330, pos: "50% 0%" },
      { src: "/images/login/cut-campus-boy.webp", alt: "Smiling student holding books", tone: "bright", h: 300, pos: "50% 0%" },
    ],
  },
  {
    top: 100,
    items: [
      { src: "/images/login/cut-cadet-woman.webp", alt: "Smiling woman cadet in coveralls", tone: "sky", h: 390, pos: "50% 0%" },
      { src: "/images/login/cut-cadet-man.webp", alt: "Smiling cadet in orange coveralls", tone: "navy", h: 330, pos: "50% 0%" },
    ],
  },
];

const GAP = 22;

function CapsulePhoto({ c, className, sizes }: { c: Capsule; className?: string; sizes: string }) {
  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-full shadow-[0_22px_36px_-16px_rgb(2_30_78/0.5)] ring-[5px] ring-white/80",
        tones[c.tone],
        className,
      )}
    >
      {/* Leave colour above the head, like the reference */}
      <div className="absolute inset-x-0 top-[12%] bottom-0">
        <Image src={c.src} alt={c.alt} fill sizes={sizes} className="object-cover" style={{ objectPosition: c.pos }} />
      </div>
      {/* Glass highlight */}
      <div className="absolute inset-0 rounded-full bg-[linear-gradient(155deg,rgb(255_255_255/0.32)_0%,rgb(255_255_255/0)_32%)]" aria-hidden />
    </div>
  );
}

/** Total height of the collage, so the card can reserve room for it. */
export const COLLAGE_HEIGHT = Math.max(...columns.map((c) => c.top + c.items.reduce((s, i) => s + i.h, 0) + GAP * (c.items.length - 1)));

/** Fixed-size collage: it never moves when the form beside it changes height. */
export function CapsuleCollage() {
  return (
    <div className="relative mx-auto flex w-max gap-[22px]" style={{ height: COLLAGE_HEIGHT }}>
      {/* Dark globe spinning slowly behind the photos */}
      <Globe
        tone="dark"
        id="login-globe"
        className="pointer-events-none absolute top-[46%] left-1/2 size-[560px] -translate-x-1/2 -translate-y-1/2 opacity-90 [--globe-turn:36s]"
      />
      {/* Decorative dots */}
      <span className="absolute top-[4%] -left-8 size-4 rounded-full bg-brand-bright shadow-[0_0_0_6px_rgb(43_147_222/0.15)]" aria-hidden />
      <span className="absolute top-[46%] left-[31%] size-3 rounded-full bg-sky" aria-hidden />
      <span className="absolute -right-7 bottom-[22%] size-4 rounded-full bg-steel" aria-hidden />
      <span className="absolute top-[1%] right-[12%] size-3 rounded-full bg-navy" aria-hidden />

      {columns.map((col, i) => (
        <div key={i} className="relative flex w-[118px] shrink-0 flex-col" style={{ paddingTop: col.top, gap: GAP }}>
          {col.items.map((c) => (
            <div key={c.src} style={{ height: c.h }}>
              <CapsulePhoto c={c} className="h-full" sizes="120px" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Compact row of all six capsules for phones and tablets. */
export function CapsuleStrip() {
  const all = columns.flatMap((c) => c.items);
  return (
    <div className="grid grid-cols-6 items-end gap-2 sm:gap-3" aria-hidden>
      {all.map((c, i) => (
        <div key={c.src} className={i % 2 ? "pb-0" : "pb-4"}>
          <CapsulePhoto c={c} className="h-28 sm:h-40" sizes="80px" />
        </div>
      ))}
    </div>
  );
}
