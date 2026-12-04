"use client";

import katex from "katex";
// Chemistry: $\ce{Fe4[Fe(CN)6]3}$, $\ce{H2SO4}$, $\ce{A -> B}$.
import "katex/contrib/mhchem";
import "katex/dist/katex.min.css";
import { Fragment } from "react";
import { cn } from "@/lib/format";

const TOKEN = /(\$[^$]+\$|\[img:[\w-]+\.(?:png|jpe?g|webp|gif|svg)\])/i;

/**
 * Text with LaTeX between $...$ (chemistry with \ce{...}) and images as [img:file.png], served through the
 * access-checked media route. Line breaks typed in the Excel cell (Alt+Enter) are kept.
 */
export function RichText({ text, testCode, className }: { text: string; testCode: string; className?: string }) {
  return (
    <span className={cn("leading-relaxed whitespace-pre-line", className)}>
      {text.split(TOKEN).map((part, i) => {
        if (part.startsWith("$") && part.endsWith("$") && part.length > 2) {
          const html = katex.renderToString(part.slice(1, -1), { throwOnError: false, output: "html" });
          return <span key={i} dangerouslySetInnerHTML={{ __html: html }} />;
        }
        const img = /^\[img:(.+)\]$/.exec(part);
        if (img) return <MediaImage key={i} testCode={testCode} file={img[1]} className="my-2 block" />;
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </span>
  );
}

export function MediaImage({ testCode, file, className }: { testCode: string; file: string; className?: string }) {
  return (
    // Served by an authenticated route, so next/image optimisation is not used.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/api/test-media/${encodeURIComponent(testCode)}/${encodeURIComponent(file)}`}
      alt=""
      className={cn("max-h-72 max-w-full rounded-xl ring-1 ring-line", className)}
      draggable={false}
    />
  );
}
