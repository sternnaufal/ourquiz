import { hashSync } from "bcryptjs";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";

import { createSessionToken, setSessionCookie } from "@/lib/auth/session";
import { db, users } from "@/lib/db";

const setupSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(80),
  email: z.string().trim().email("Format email tidak valid"),
  password: z.string().min(8, "Kata sandi minimal 8 karakter"),
});

async function hasExistingAdmin() {
  const [admin] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.role, "admin"))
    .limit(1);
  return Boolean(admin);
}

/** Cek apakah sistem belum memiliki Admin OurQuiz pertama. */
export async function GET() {
  const exists = await hasExistingAdmin();
  return NextResponse.json({ success: true, data: { needsSetup: !exists } });
}

/** Buat Admin OurQuiz pertama (hanya aktif jika belum ada admin sama sekali). */
export async function POST(request: Request) {
  if (await hasExistingAdmin()) {
    return NextResponse.json(
      { success: false, error: "Admin OurQuiz sudah tersedia. Silakan masuk lewat halaman login." },
      { status: 403 },
    );
  }

  const parsed = setupSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." },
      { status: 400 },
    );
  }

  const email = parsed.data.email.toLowerCase();
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing) {
    return NextResponse.json({ success: false, error: "Email sudah terdaftar." }, { status: 409 });
  }

  const [created] = await db
    .insert(users)
    .values({
      name: parsed.data.name,
      email,
      passwordHash: hashSync(parsed.data.password, 10),
      role: "admin",
      plan: "premium",
    })
    .returning({ id: users.id, name: users.name, email: users.email, role: users.role });

  const token = await createSessionToken({
    id: created.id,
    email: created.email,
    role: created.role,
  });
  await setSessionCookie(token);

  return NextResponse.json({ success: true, data: created }, { status: 201 });
}
