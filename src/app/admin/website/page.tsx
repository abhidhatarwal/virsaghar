import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { AdminWebsiteClient } from "@/components/AdminWebsiteClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Website Content Editor | VIRSA GHAR Admin",
  robots: { index: false, follow: false },
};

export default async function AdminWebsitePage() {
  const user = await getCurrentUser();
  return (
    <AdminWebsiteClient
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
