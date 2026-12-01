import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";

export const metadata: Metadata = { title: "Disclaimer" };

export default function Page() {
  return <PolicyPage slug="disclaimer" />;
}
