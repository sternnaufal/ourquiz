import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/session";
import { db, users } from "@/lib/db";

const upgradeSchema = z.object({
  plan: z.enum(["free", "premium"]),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = upgradeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: "Paket tidak valid." }, { status: 400 });
  }

  await db.update(users).set({ plan: parsed.data.plan }).where(eq(users.id, user.id));

  return NextResponse.json({
    success: true,
    data: { plan: parsed.data.plan },
  });
}
