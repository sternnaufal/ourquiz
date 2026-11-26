import { redirect } from "next/navigation";

import { PracticeArena } from "@/components/practice/practice-arena";
import { getCurrentUser } from "@/lib/auth/session";

export default async function PracticeSessionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  return <PracticeArena sessionId={id} />;
}
