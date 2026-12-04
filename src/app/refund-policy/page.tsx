import { PolicyPage, policyMetadata } from "@/components/PolicyPage";

export const metadata = policyMetadata("refund-policy");

export default function Page() {
  return <PolicyPage slug="refund-policy" />;
}
