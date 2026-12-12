import type { Metadata } from "next";
import { getSiteSettings } from "@/lib/settings";
import { PolicyPageView } from "@/components/PolicyPageView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Privacy Policy" };

export default async function PrivacyPolicyPage() {
  const settings = await getSiteSettings();
  return (
    <PolicyPageView
      eyebrow="VIRSA GHAR Legal"
      title="Privacy Policy"
      content={settings.policies.privacy}
    />
  );
}
