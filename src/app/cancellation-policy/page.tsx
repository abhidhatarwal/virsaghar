import type { Metadata } from "next";
import { getSiteSettings } from "@/lib/settings";
import { PolicyPageView } from "@/components/PolicyPageView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Cancellation Policy" };

export default function CancellationPolicyPage() {
  const settings = getSiteSettings();
  return (
    <PolicyPageView
      eyebrow="VIRSA GHAR Policies"
      title="Cancellation Policy"
      content={settings.policies.cancellation}
    />
  );
}
