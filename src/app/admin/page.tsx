import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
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

  return <AdminDashboardClient adminName={session.name} />;
}
