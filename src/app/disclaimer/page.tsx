import { PolicyPage, policyMetadata } from "@/components/PolicyPage";

export const metadata = policyMetadata("disclaimer");

export default function Page() {
  return <PolicyPage slug="disclaimer" />;
}
