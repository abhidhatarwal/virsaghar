import type { Metadata } from "next";
import { getSiteSettings } from "@/lib/settings";
import { PolicyPageView } from "@/components/PolicyPageView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Return & Exchange Policy" };

export default async function ReturnExchangePolicyPage() {
  const settings = await getSiteSettings();
  return (
    <PolicyPageView
      eyebrow="VIRSA GHAR Policies"
      title="Return & Exchange Policy"
      content={settings.policies.returns}
    />
  );
}
