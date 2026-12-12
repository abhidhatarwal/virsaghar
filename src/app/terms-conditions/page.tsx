import type { Metadata } from "next";
import { getSiteSettings } from "@/lib/settings";
import { PolicyPageView } from "@/components/PolicyPageView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Terms & Conditions" };

export default async function TermsConditionsPage() {
  const settings = await getSiteSettings();
  return (
    <PolicyPageView
      eyebrow="VIRSA GHAR Legal"
      title="Terms & Conditions"
      content={settings.policies.terms}
    />
  );
}
