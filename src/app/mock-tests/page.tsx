import type { Metadata } from "next";
import { FreeTestCard } from "@/components/cards/cards";
import { ButtonLink } from "@/components/ui/Button";
import { Container, Framed, Notice, PageHero, panel } from "@/components/ui/primitives";
import { getFreeTests } from "@/lib/data";

export const metadata: Metadata = {
  title: "Free Mock Tests",
  description: "Two free IMU-CET mock tests and one free Anglo-Eastern mock test. Register once to take all three.",
};

export default async function MockTestsPage() {
  const tests = await getFreeTests();
  return (
    <>
      <PageHero
        title={
          <>
            Three <Framed>free</Framed> mock tests
          </>
        }
        intro="Register once with your mobile number to take all three: two for IMU-CET and one for Anglo-Eastern."
      />
      <Container className="py-16">
        <div className="grid gap-4 md:grid-cols-3">
          {tests.map((test) => (
            <FreeTestCard key={test.slug} test={test} />
          ))}
        </div>

        <div className="mt-10 grid gap-4 lg:grid-cols-[2fr_1fr]">
          <Notice title="How the free tests work">
            <ol className="list-decimal space-y-1 pl-5">
              <li>Register with your name, mobile number, email and preferred course.</li>
              <li>Read the instructions, then take the test against the timer.</li>
              <li>See your score, section-wise analysis and worked solutions.</li>
            </ol>
          </Notice>
          <div className={`${panel} p-6`}>
            <p className="font-display text-lg font-semibold text-ink">Want more practice?</p>
            <p className="mt-1 text-sm text-ink-muted">Full series for IMU-CET and six sponsorship companies.</p>
            <ButtonLink href="/test-series" variant="navy" size="sm" className="mt-4">
              View test series
            </ButtonLink>
          </div>
        </div>
      </Container>
    </>
  );
}
