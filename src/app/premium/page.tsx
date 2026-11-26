import { redirect } from "next/navigation";

import { AppShell } from "@/components/layout/app-shell";
import { PremiumClient } from "@/components/premium/premium-client";
import { getCurrentUser } from "@/lib/auth/session";

export default async function PremiumPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <AppShell user={user}>
      <PremiumClient currentPlan={user.plan} />
    </AppShell>
  );
}
