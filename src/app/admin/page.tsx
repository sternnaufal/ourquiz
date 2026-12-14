import { redirect } from "next/navigation";

import { AdminConsole } from "@/components/admin/admin-console";
import { AppShell } from "@/components/layout/app-shell";
import { getCurrentUser } from "@/lib/auth/session";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role !== "admin" && !(user.role === "institution_admin" && user.institutionId)) {
    redirect("/dashboard");
  }

  return (
    <AppShell user={user}>
      <AdminConsole role={user.role === "admin" ? "admin" : "institution_admin"} />
    </AppShell>
  );
}
