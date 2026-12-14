import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/session";
import { db, otpCodes } from "@/lib/db";
import { getActiveContract } from "@/lib/membership";
import { generateOtp, hashOtp } from "@/lib/otp";

const createSchema = z.object({
  type: z.enum(["premium_personal", "institution_join", "exclusive"]),
  /** Wajib untuk admin Startup pada tipe institution_join/exclusive; diabaikan untuk institution_admin. */
  institutionId: z.number().int().positive().optional(),
  durationDays: z.number().int().min(1).max(3650).optional(),
  maxUses: z.number().int().min(1).max(100000).default(1),
  expiresAt: z.string().datetime().nullable().optional(),
});

const forbidden = (msg = "Akses ditolak.") => NextResponse.json({ success: false, error: msg }, { status: 403 });

export async function GET() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "admin" && user.role !== "institution_admin")) return forbidden();
  if (user.role === "institution_admin" && !user.institutionId) return forbidden();

  const rows = await db
    .select()
    .from(otpCodes)
    .where(user.role === "admin" ? undefined : eq(otpCodes.institutionId, user.institutionId!))
    .orderBy(desc(otpCodes.id));
  return NextResponse.json({
    success: true,
    data: rows.map((row) => {
      const { codeHash, ...safe } = row;
      void codeHash;
      return safe;
    }),
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "admin" && user.role !== "institution_admin")) return forbidden();

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: "Data OTP tidak valid." }, { status: 400 });
  }
  const input = parsed.data;

  let institutionId: number | null = null;
  if (user.role === "institution_admin") {
    if (!user.institutionId) return forbidden();
    // OTP premium personal hanya diterbitkan Startup.
    if (input.type === "premium_personal") return forbidden("Kode premium personal hanya diterbitkan OurQuiz.");
    institutionId = user.institutionId;

    const contract = await getActiveContract(institutionId);
    if (!contract) return forbidden("Kontrak kerjasama tidak aktif.");
    // Soal eksklusif hanya untuk kerjasama Premium.
    if (input.type === "exclusive" && contract.tier !== "premium") {
      return forbidden("OTP soal eksklusif hanya untuk kerjasama Premium.");
    }
  } else if (input.type !== "premium_personal") {
    if (!input.institutionId) {
      return NextResponse.json({ success: false, error: "institutionId wajib untuk tipe ini." }, { status: 400 });
    }
    institutionId = input.institutionId;
  }

  if (input.type === "premium_personal" && !input.durationDays) {
    return NextResponse.json({ success: false, error: "durationDays wajib untuk premium personal." }, { status: 400 });
  }

  const plainCode = generateOtp();
  const [created] = await db
    .insert(otpCodes)
    .values({
      codeHash: hashOtp(plainCode),
      codeHint: plainCode.slice(-4),
      type: input.type,
      institutionId,
      durationDays: input.type === "premium_personal" ? input.durationDays : null,
      maxUses: input.maxUses,
      expiresAt: input.expiresAt ?? null,
      createdBy: user.id,
    })
    .returning();

  // Kode asli hanya dikembalikan sekali ini.
  const { codeHash, ...safe } = created;
  void codeHash;
  return NextResponse.json({ success: true, data: { ...safe, code: plainCode } }, { status: 201 });
}

/** Cabut kode OTP: ?id=123 */
export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "admin" && user.role !== "institution_admin")) return forbidden();

  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ success: false, error: "ID tidak valid." }, { status: 400 });
  }

  const where =
    user.role === "admin"
      ? eq(otpCodes.id, id)
      : and(eq(otpCodes.id, id), eq(otpCodes.institutionId, user.institutionId ?? -1));
  const updated = await db.update(otpCodes).set({ revoked: true }).where(where).returning({ id: otpCodes.id });
  if (updated.length === 0) {
    return NextResponse.json({ success: false, error: "Kode tidak ditemukan." }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
