import { and, eq, gt, isNull, or, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/session";
import { db, exclusiveAccess, institutions, otpCodes, otpRedemptions, users } from "@/lib/db";
import { clearOtpFailures, getOtpLockSeconds, hashOtp, recordOtpFailure } from "@/lib/otp";

const redeemSchema = z.object({
  code: z.string().trim().min(4).max(40),
});

const fail = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status });

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("Silakan masuk terlebih dahulu.", 401);

  const parsed = redeemSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("Kode OTP tidak valid.");

  const lockSeconds = await getOtpLockSeconds(user.id);
  if (lockSeconds > 0) {
    return fail(`Terlalu banyak percobaan salah. Coba lagi dalam ${Math.ceil(lockSeconds / 60)} menit.`, 429);
  }

  const now = new Date();
  const nowIso = now.toISOString();

  const [otp] = await db.select().from(otpCodes).where(eq(otpCodes.codeHash, hashOtp(parsed.data.code))).limit(1);
  if (!otp || otp.revoked) {
    await recordOtpFailure(user.id);
    return fail("Kode OTP tidak ditemukan atau sudah dicabut.", 404);
  }
  if (otp.expiresAt && otp.expiresAt < nowIso) {
    await recordOtpFailure(user.id);
    return fail("Kode OTP sudah kedaluwarsa.", 410);
  }
  if (otp.usedCount >= otp.maxUses) {
    await recordOtpFailure(user.id);
    return fail("Kuota pemakaian kode OTP sudah habis.", 409);
  }

  const [dup] = await db
    .select({ id: otpRedemptions.id })
    .from(otpRedemptions)
    .where(and(eq(otpRedemptions.otpId, otp.id), eq(otpRedemptions.userId, user.id)))
    .limit(1);
  if (dup) return fail("Kode ini sudah pernah Anda gunakan.", 409);

  // Validasi sebelum mengklaim kode
  if (otp.type === "institution_join") {
    if (!otp.institutionId) return fail("Kode OTP tidak valid.");
    if (user.role !== "student") return fail("Hanya akun siswa yang dapat bergabung ke institusi.", 403);
    if (user.institutionId && user.institutionId !== otp.institutionId) {
      return fail("Akun Anda sudah tergabung di institusi lain.", 409);
    }
  }
  if (otp.type === "exclusive" && !otp.institutionId) return fail("Kode OTP tidak valid.");
  if (otp.type === "premium_personal" && !(otp.durationDays && otp.durationDays > 0)) {
    return fail("Kode OTP tidak valid.");
  }
  if (otp.institutionId) {
    const [inst] = await db
      .select({ status: institutions.status })
      .from(institutions)
      .where(eq(institutions.id, otp.institutionId))
      .limit(1);
    if (!inst || inst.status !== "active") return fail("Institusi penerbit kode tidak aktif.", 403);
  }

  // Klaim atomik: mencegah pemakaian melebihi kuota saat request bersamaan
  const claimed = await db
    .update(otpCodes)
    .set({ usedCount: sql`${otpCodes.usedCount} + 1` })
    .where(
      and(
        eq(otpCodes.id, otp.id),
        eq(otpCodes.revoked, false),
        sql`${otpCodes.usedCount} < ${otpCodes.maxUses}`,
        or(isNull(otpCodes.expiresAt), gt(otpCodes.expiresAt, nowIso)),
      ),
    )
    .returning({ id: otpCodes.id });
  if (claimed.length === 0) return fail("Kuota pemakaian kode OTP sudah habis.", 409);

  await db.insert(otpRedemptions).values({ otpId: otp.id, userId: user.id });
  await clearOtpFailures(user.id);

  let message = "";
  if (otp.type === "premium_personal") {
    const [row] = await db.select({ premiumUntil: users.premiumUntil }).from(users).where(eq(users.id, user.id));
    const baseTime = row?.premiumUntil && row.premiumUntil > nowIso ? new Date(row.premiumUntil) : now;
    const until = new Date(baseTime.getTime() + (otp.durationDays ?? 0) * 86_400_000).toISOString();
    await db.update(users).set({ premiumUntil: until }).where(eq(users.id, user.id));
    message = `Premium personal aktif sampai ${until.slice(0, 10)}.`;
  } else if (otp.type === "institution_join") {
    await db.update(users).set({ institutionId: otp.institutionId }).where(eq(users.id, user.id));
    message = "Berhasil bergabung ke institusi. Status Premium mengikuti kontrak institusi.";
  } else {
    await db
      .insert(exclusiveAccess)
      .values({ userId: user.id, institutionId: otp.institutionId! })
      .onConflictDoNothing();
    message = "Akses soal eksklusif institusi telah dibuka.";
  }

  return NextResponse.json({ success: true, data: { type: otp.type, message } });
}
