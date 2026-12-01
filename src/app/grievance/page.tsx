import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";

export const metadata: Metadata = { title: "Grievance Redressal" };

export default function Page() {
  return <PolicyPage slug="grievance" />;
}
