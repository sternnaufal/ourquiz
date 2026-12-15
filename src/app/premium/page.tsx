import { redirect } from "next/navigation";

import { AppShell } from "@/components/layout/app-shell";
import { PremiumClient } from "@/components/premium/premium-client";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function PremiumPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role === "admin" || user.role === "institution_admin") {
    redirect("/admin");
  }

  return (
    <AppShell user={user}>
      <PremiumClient
        membership={{
          plan: user.plan,
          source: user.premiumSource,
          institutionName: user.institutionName,
          expiresAt: user.premiumExpiresAt,
        }}
      />
    </AppShell>
  );
}
