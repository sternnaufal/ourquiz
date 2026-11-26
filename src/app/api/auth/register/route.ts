import { hashSync } from "bcryptjs";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";

import { createSessionToken, setSessionCookie } from "@/lib/auth/session";
import { db, users } from "@/lib/db";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(80),
  email: z.string().trim().email("Format email tidak valid"),
  password: z.string().min(6, "Kata sandi minimal 6 karakter"),
  targetExam: z.string().trim().min(2).max(60).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message ?? "Input tidak valid" },
        { status: 400 },
      );
    }

    const email = parsed.data.email.toLowerCase();
    const [existing] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existing) {
      return NextResponse.json(
        { success: false, error: "Email sudah terdaftar. Silakan masuk." },
        { status: 409 },
      );
    }

    const [created] = await db
      .insert(users)
      .values({
        name: parsed.data.name,
        email,
        passwordHash: hashSync(parsed.data.password, 10),
        role: "student",
        plan: "free",
        targetExam: parsed.data.targetExam || "UTBK-SNBT",
        streakDays: 1,
      })
      .returning();

    const token = await createSessionToken({
      id: created.id,
      email: created.email,
      role: created.role,
    });
    await setSessionCookie(token);

    return NextResponse.json({
      success: true,
      data: {
        id: created.id,
        name: created.name,
        email: created.email,
        role: created.role,
        plan: created.plan,
        targetExam: created.targetExam,
        streakDays: created.streakDays,
      },
    });
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { success: false, error: "Gagal mendaftarkan akun." },
      { status: 500 },
    );
  }
}
