import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getSiteConfig } from "@/lib/site-config";
import AdminDashboardClient from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getSessionUser();
  if (!session) {
    redirect("/login?redirect=/admin");
  }
  if (session.role !== "ADMIN") {
    redirect("/dashboard");
  }

  const siteConfig = await getSiteConfig();

  return (
    <AdminDashboardClient
      adminName={session.name}
      initialSiteConfig={siteConfig}
    />
  );
}
