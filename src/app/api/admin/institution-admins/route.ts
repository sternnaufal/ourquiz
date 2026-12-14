import { hashSync } from "bcryptjs";
import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/session";
import { db, institutions, users } from "@/lib/db";

const createSchema = z.object({
  institutionId: z.number().int().positive(),
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email("Format email tidak valid"),
  password: z.string().min(8, "Kata sandi minimal 8 karakter"),
});

const deny = () => NextResponse.json({ success: false, error: "Akses khusus admin OurQuiz." }, { status: 403 });

/** Daftar akun admin institusi. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return deny();

  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      institutionId: users.institutionId,
      institutionName: institutions.name,
    })
    .from(users)
    .leftJoin(institutions, eq(users.institutionId, institutions.id))
    .where(eq(users.role, "institution_admin"))
    .orderBy(desc(users.id));
  return NextResponse.json({ success: true, data: rows });
}

/** Buat akun admin institusi (hanya admin OurQuiz). */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return deny();

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." },
      { status: 400 },
    );
  }

  const [inst] = await db.select({ id: institutions.id }).from(institutions).where(eq(institutions.id, parsed.data.institutionId));
  if (!inst) return NextResponse.json({ success: false, error: "Institusi tidak ditemukan." }, { status: 404 });

  const email = parsed.data.email.toLowerCase();
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing) return NextResponse.json({ success: false, error: "Email sudah terdaftar." }, { status: 409 });

  const [created] = await db
    .insert(users)
    .values({
      name: parsed.data.name,
      email,
      passwordHash: hashSync(parsed.data.password, 10),
      role: "institution_admin",
      institutionId: parsed.data.institutionId,
    })
    .returning({ id: users.id, name: users.name, email: users.email });

  return NextResponse.json({ success: true, data: created }, { status: 201 });
}
