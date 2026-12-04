import type { Metadata } from "next";
import Image from "next/image";
import { BarChart3, BookOpen, ClipboardCheck, Compass, Mail, Phone, ShieldCheck, Timer } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { Container, Framed, PageHero, SectionIntro, panel } from "@/components/ui/primitives";
import { mailtoHref, site, telHref } from "@/lib/site";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Merchant Navy Prep Hub helps Indian aspirants prepare for IMU-CET and shipping-company sponsorship tests with exam-pattern mock tests, detailed reports and checked admission updates.",
};

const offers = [
  {
    icon: ClipboardCheck,
    title: "Exam-pattern mock tests",
    text: "Full-length tests for IMU-CET and the sponsorship tests of Fleet, MSC, Anglo-Eastern, TORM, Synergy and Great Eastern, with the same number of questions, time and marking as the real exam.",
  },
  {
    icon: BarChart3,
    title: "Reports that show what to fix",
    text: "Subject-wise scores, accuracy, time spent on every question, progress across tests and a clear plan for what to study next.",
  },
  {
    icon: Compass,
    title: "Updates and guidance",
    text: "Admission news checked against official sources, and plain answers on courses, eligibility, sponsorship and life at sea.",
  },
  {
    icon: BookOpen,
    title: "IMU-CET book",
    text: "A printed IMU-CET preparation book, written chapter by chapter to the syllabus, is launching soon.",
  },
];

const rules = [
  { icon: Timer, title: "Real exam conditions", text: "A server-side timer, full-screen mode and automatic submission when time runs out." },
  { icon: ShieldCheck, title: "Fair for everyone", text: "Fair-test warnings and a personal watermark on every test, so results reflect real preparation." },
];

export default function AboutPage() {
  const { email, phone } = site.contact;
  return (
    <>
      <PageHero
        title={
          <>
            Helping aspirants reach a career at <Framed>sea</Framed>
          </>
        }
        intro="One place to practise, track your progress and stay updated on your way into the Merchant Navy."
      />

      <Container className="space-y-20 py-16">
        <section className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-center" aria-labelledby="who-title">
          <div className="space-y-5 text-base leading-relaxed text-ink-muted sm:text-lg">
            <h2 id="who-title" className="font-display text-3xl font-semibold text-ink">
              Who we are
            </h2>
            <p className="text-ink">
              {site.name} is an online preparation platform for Indian students who want to join the Merchant Navy.
            </p>
            <p>
              Getting in means clearing IMU-CET for a university seat, or a shipping company&apos;s own selection test for a
              sponsored seat. Each test has its own pattern, and good practice material is hard to find. We bring mock tests,
              performance reports, admission updates and guidance together in one place, so you can prepare for the exams
              that matter to you and see exactly where you stand.
            </p>
            <p>Our mission is simple: help every aspirant walk into the exam hall prepared.</p>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-line">
            <Image src="/images/hero-ship.jpg" alt="" fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
          </div>
        </section>

        <section aria-labelledby="offer-title">
          <SectionIntro id="offer-title" title="What we offer" align="left" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {offers.map(({ icon: Icon, title, text }) => (
              <article key={title} className={`${panel} p-6`}>
                <Icon className="size-7 text-brand" aria-hidden />
                <h3 className="mt-4 font-display text-lg font-semibold text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="grid gap-8 lg:grid-cols-[1fr_1.2fr] lg:items-start" aria-labelledby="how-title">
          <div>
            <h2 id="how-title" className="font-display text-3xl font-semibold text-ink">
              How our tests work
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink-muted">
              Every test follows the latest known pattern of its exam. Practising under the same conditions as the real
              paper builds the speed and calm you need on the day.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {rules.map(({ icon: Icon, title, text }) => (
              <article key={title} className={`${panel} p-6`}>
                <Icon className="size-7 text-brand" aria-hidden />
                <h3 className="mt-4 font-display text-lg font-semibold text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="gloss-navy sheen relative overflow-hidden rounded-[2rem] p-8 sm:p-10" aria-labelledby="talk-title">
          <div className="relative grid gap-8 lg:grid-cols-[1.3fr_1fr] lg:items-center">
            <div>
              <h2 id="talk-title" className="font-display text-2xl font-semibold text-white sm:text-3xl">
                Start with a free mock test
              </h2>
              <p className="mt-3 max-w-xl text-ice/85">
                Register with your mobile number, take a full free test and get your report. Questions? We are happy to help.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <ButtonLink href="/mock-tests" variant="white">
                  Take a free mock test
                </ButtonLink>
                <ButtonLink href="/contact" variant="glass">
                  Contact us
                </ButtonLink>
              </div>
            </div>
            <ul className="space-y-3 text-sm">
              {email && (
                <li>
                  <a href={mailtoHref(email)} className="flex items-center gap-3 font-semibold text-white hover:underline">
                    <Mail className="size-5" aria-hidden /> {email}
                  </a>
                </li>
              )}
              {phone && (
                <li>
                  <a href={telHref(phone)} className="flex items-center gap-3 font-semibold text-white hover:underline">
                    <Phone className="size-5" aria-hidden /> {phone}
                  </a>
                </li>
              )}
            </ul>
          </div>
        </section>

        <p className="max-w-4xl text-sm leading-relaxed text-ink-muted">{site.disclaimer}</p>
      </Container>
    </>
  );
}
