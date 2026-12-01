import { Container } from "@/components/ui/primitives";

/** Placeholder shown instantly while a detail page loads. */
export function PageLoading() {
  const bar = "rounded-full bg-navy/[0.07] motion-safe:animate-pulse";
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="border-b border-line">
        <Container className="pt-40 pb-14 sm:pt-44 sm:pb-16">
          <div className={`${bar} h-3 w-28`} />
          <div className={`${bar} mt-5 h-10 w-full max-w-2xl`} />
          <div className={`${bar} mt-3 h-10 w-2/3 max-w-xl`} />
          <div className={`${bar} mt-6 h-4 w-1/2 max-w-md`} />
        </Container>
      </div>
      <Container className="grid gap-4 py-16 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-48 rounded-3xl border border-line bg-ice motion-safe:animate-pulse" />
        ))}
      </Container>
    </div>
  );
}
