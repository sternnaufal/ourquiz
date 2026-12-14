import { redirect } from "next/navigation";

import { BankSoalClient } from "@/components/bank-soal/bank-soal-client";
import { AppShell } from "@/components/layout/app-shell";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function BankSoalPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <AppShell user={user}>
      <BankSoalClient initialUserPlan={user.plan} />
    </AppShell>
  );
}
