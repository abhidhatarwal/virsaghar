import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { UnifiedPortalClient } from "@/components/UnifiedPortalClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Unified Team & Department Portal | VIRSA GHAR",
  robots: { index: false, follow: false },
};

export default async function UnifiedPortalPage() {
  const user = await getCurrentUser();
  return (
    <UnifiedPortalClient
      initialUser={
        user
          ? {
              id: user.id,
              email: user.email,
              phone: user.phone,
              full_name: user.full_name,
              role: user.role,
              department: user.department,
              job_title: user.job_title,
              reports_to_email: user.reports_to_email,
              capabilities: user.capabilities,
            }
          : null
      }
    />
  );
}
