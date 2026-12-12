import type { Metadata } from "next";
import { getSiteSettings } from "@/lib/settings";
import { PolicyPageView } from "@/components/PolicyPageView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Shipping Policy" };

export default async function ShippingPolicyPage() {
  const settings = await getSiteSettings();
  return (
    <PolicyPageView
      eyebrow="VIRSA GHAR Policies"
      title="Shipping Policy"
      content={settings.policies.shipping}
    />
  );
}
