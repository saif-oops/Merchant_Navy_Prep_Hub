import type { Metadata } from "next";
import Image from "next/image";
import { ButtonLink } from "@/components/ui/Button";
import { Container, Framed, Notice, PageHero } from "@/components/ui/primitives";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About Us",
  description: "Merchant Navy Prep Hub helps Indian aspirants prepare for IMU-CET and sponsorship selection tests.",
};

export default function AboutPage() {
  return (
    <>
      <PageHero
        title={
          <>
            Helping aspirants reach a career at <Framed>sea</Framed>
          </>
        }
      />
      <Container className="grid gap-10 py-16 lg:grid-cols-[1.2fr_1fr] lg:items-start">
        <div className="space-y-6 text-base leading-relaxed text-ink-muted sm:text-lg">
          <p className="text-ink">
            Merchant Navy Prep Hub is your one-stop platform for Merchant Navy updates, expert guidance, quality study
            material and mock tests. Our mission is to help every aspirant achieve their dream of a career at sea.
          </p>
          <Notice title="Team details coming soon">
            <p>
              The people behind the platform, their maritime and teaching experience, and how every question is reviewed
              will be described here before launch.
            </p>
          </Notice>
          <p className="text-sm">{site.disclaimer}</p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/mock-tests">Take a free mock test</ButtonLink>
            <ButtonLink href="/contact" variant="outline">
              Contact us
            </ButtonLink>
          </div>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-line">
          <Image src="/images/hero-ship.jpg" alt="" fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
        </div>
      </Container>
    </>
  );
}
