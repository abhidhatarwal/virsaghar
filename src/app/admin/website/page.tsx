import { redirect } from "next/navigation";

export default function AdminWebsiteRedirectPage() {
  redirect("/admin?tab=website");
}
