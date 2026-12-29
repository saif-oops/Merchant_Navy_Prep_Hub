import Image from "next/image";
import { Container, SectionIntro } from "@/components/ui/primitives";
import type { Video } from "@/lib/types";

/**
 * YouTube-style cover: a vivid photo, a light fade only behind the text,
 * a small channel name and a solid, heavy two-line headline.
 */
function Thumbnail({ video, soon }: { video: Video; soon: boolean }) {
  return (
    <div className="relative aspect-video overflow-hidden rounded-lg bg-navy">
      <Image
        src={video.thumbnail}
        alt=""
        fill
        sizes="(min-width: 1024px) 560px, 80vw"
        quality={85}
        className="object-cover saturate-[1.15] contrast-[1.08]"
      />
      {/* Fade only where the text sits, so the photo stays bright. */}
      <div className="absolute inset-y-0 left-0 w-[70%] bg-gradient-to-r from-deep/80 via-deep/40 to-transparent" aria-hidden />

      <p className="absolute top-4 left-5 text-[9px] font-extrabold tracking-[0.22em] text-white uppercase drop-shadow sm:text-[10px]">
        Merchant Navy Prep Hub
      </p>

      <p className="absolute bottom-[13%] left-5 max-w-[78%] leading-[1.02] [text-shadow:0_2px_10px_rgb(0_0_0/0.55)]">
        <span className="block font-display text-[1.75rem] font-bold tracking-tight text-white sm:text-[2.5rem]">
          {video.thumbnailText.line}
        </span>
        <span className="mt-1 block font-display text-lg font-semibold text-sky sm:text-[1.65rem]">
          {video.thumbnailText.highlight}
        </span>
      </p>

      {soon && (
        <span className="absolute top-3 right-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold tracking-wide text-navy uppercase shadow-sm">
          Coming soon
        </span>
      )}

      {video.duration && (
        <span className="absolute right-3 bottom-3 rounded bg-deep/85 px-1.5 py-0.5 text-xs font-semibold text-white">
          {video.duration}
        </span>
      )}
    </div>
  );
}

function VideoCard({ video, duplicate }: { video: Video; duplicate: boolean }) {
  const soon = video.status !== "published";
  const href = soon ? null : video.youtubeUrl;
  const meta = [video.duration, ...video.tags].filter(Boolean) as string[];

  const inner = (
    <>
      <Thumbnail video={video} soon={soon} />
      <h3 className="mt-5 font-display text-lg leading-snug font-medium text-white sm:text-[1.3rem]">{video.title}</h3>
      <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm text-ice/75">
        {meta.map((m, i) => (
          <span key={m} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden>•</span>}
            {m}
          </span>
        ))}
      </p>
    </>
  );

  return (
    // The second copy only makes the loop seamless; hide it from assistive tech and the tab order.
    // Unpublished videos are not links and get no hover lift (data-soon turns the hover effects off in globals.css).
    <li
      className="video-card mr-8 w-[78vw] shrink-0 sm:w-[460px] lg:w-[560px]"
      data-soon={soon || undefined}
      aria-hidden={duplicate || undefined}
    >
      <article className="glass-card h-full rounded-2xl p-5 pb-8 sm:p-7 sm:pb-9">
        {/* Content sits above the card's corner shine so thumbnails stay crisp. */}
        <div className="relative z-[2]">
          {href ? (
            <a href={href} target="_blank" rel="noopener noreferrer" tabIndex={duplicate ? -1 : undefined} className="block">
              {inner}
            </a>
          ) : (
            inner
          )}
        </div>
      </article>
    </li>
  );
}

/** Dark navy band with an endless right-to-left row. Hovering stops it and blurs the other cards. */
export function VideoSection({ videos }: { videos: Video[] }) {
  return (
    <section
      aria-labelledby="videos-title"
      className="relative overflow-x-clip bg-[radial-gradient(70%_60%_at_50%_0%,rgb(22_79_136/0.35),transparent_70%),linear-gradient(180deg,#021a45_0%,#010b1f_100%)] py-14 sm:py-20"
    >
      <Container>
        <SectionIntro
          id="videos-title"
          tone="dark"
          title="Watch and learn"
          text="Short video guides on joining the Merchant Navy, choosing a course and preparing for sponsorship."
          align="left"
        />
      </Container>

      <div className="relative pt-2 pb-6 motion-reduce:overflow-x-auto">
        <ul aria-label="Video guides" className="video-track flex w-max">
          {[false, true].flatMap((duplicate) =>
            videos.map((v) => <VideoCard key={`${v.slug}-${duplicate}`} video={v} duplicate={duplicate} />),
          )}
        </ul>
      </div>
    </section>
  );
}
