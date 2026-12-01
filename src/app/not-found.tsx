import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/primitives";

export default function NotFound() {
  return (
    <div className="bg-mesh relative overflow-hidden">
      <div className="bg-chart-grid absolute inset-0" aria-hidden />
      <Container className="relative flex flex-col items-center pt-48 pb-28 text-center">
        <h1 className="font-display text-4xl font-semibold text-ink sm:text-5xl">Page not found</h1>
        <p className="mt-3 text-ink-muted">The page you are looking for does not exist or has moved.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/">Back to home</ButtonLink>
          <ButtonLink href="/mock-tests" variant="outline">
            Free mock tests
          </ButtonLink>
        </div>
      </Container>
    </div>
  );
}
