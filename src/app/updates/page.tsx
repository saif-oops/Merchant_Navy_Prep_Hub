import type { Metadata } from "next";
import { UpdateCard } from "@/components/cards/cards";
import { Container, Notice, PageHero } from "@/components/ui/primitives";
import { getUpdates } from "@/lib/data";

export const metadata: Metadata = {
  title: "Admission Updates",
  description: "IMU-CET, sponsorship and admission updates for Merchant Navy aspirants, each checked against the official source.",
};

export default async function UpdatesPage() {
  const updates = await getUpdates();
  return (
    <>
      <PageHero
        title="Admission & sponsorship updates"
        intro="Every update links to its official source and shows the date we last checked it."
      />
      <Container className="py-16">
        <div className="grid gap-4 md:grid-cols-2">
          {updates.map((update) => (
            <UpdateCard key={update.slug} update={update} />
          ))}
        </div>
        <div className="mt-10">
          <Notice title="Always confirm with the official source">
            <p>Dates and eligibility can change. Before you apply, check the official website linked in each update.</p>
          </Notice>
        </div>
      </Container>
    </>
  );
}
