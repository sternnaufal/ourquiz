import { redirect } from "next/navigation";

import { MitraPortalClient } from "@/components/admin/mitra-portal";
import { AppShell } from "@/components/layout/app-shell";
import { getCurrentUser } from "@/lib/auth/session";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role !== "admin") {
    redirect("/dashboard");
  }

  return (
    <AppShell user={user}>
      <MitraPortalClient />
    </AppShell>
  );
}
