import type { Metadata } from "next";
import Link from "next/link";
import { Container, Fact, Notice, PageHero, panel } from "@/components/ui/primitives";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Contact Us" };

export default function ContactPage() {
  const { email, phone, whatsapp, address } = site.contact;
  const hasContact = email || phone || whatsapp || address;
  return (
    <>
      <PageHero title="Contact us" intro="Questions about mock tests, purchases or your account." />
      <Container className="max-w-3xl space-y-6 py-16">
        {hasContact ? (
          <dl className={`${panel} p-6`}>
            {email && <Fact label="Email" value={email} />}
            {phone && <Fact label="Phone" value={phone} />}
            {whatsapp && <Fact label="WhatsApp" value={whatsapp} />}
            {address && <Fact label="Address" value={address} />}
          </dl>
        ) : (
          <Notice title="Contact details coming soon">
            <p>Our support email, WhatsApp number and business address will be published before launch.</p>
          </Notice>
        )}
        <p className="text-sm text-ink-muted">
          For complaints, see{" "}
          <Link href="/grievance" className="font-semibold text-brand hover:underline">
            Grievance Redressal
          </Link>
          .
        </p>
      </Container>
    </>
  );
}
