import { Container, Notice, PageHero } from "@/components/ui/primitives";
import { getPolicy } from "@/lib/data";
import { site } from "@/lib/site";

/** Placeholder for a policy page until the legal text is written. */
export async function PolicyPage({ slug }: { slug: string }) {
  const policy = await getPolicy(slug);
  return (
    <>
      <PageHero title={policy.title} />
      <Container className="max-w-3xl py-16">
        <Notice title="Draft — final text pending legal review">
          <p>This page will be completed before launch. It will cover:</p>
          <ul className="list-disc space-y-1 pl-5">
            {policy.covers.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Notice>
        {slug === "disclaimer" && <p className="mt-8 leading-relaxed text-ink-muted">{site.disclaimer}</p>}
      </Container>
    </>
  );
}
