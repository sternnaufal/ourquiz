import { createHmac, randomBytes } from "node:crypto";

import { eq } from "drizzle-orm";

import { db, otpAttempts } from "@/lib/db";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function normalizeOtp(input: string) {
  return input.trim().toUpperCase();
}

export function hashOtp(code: string) {
  const secret = process.env.AUTH_SECRET?.trim() || "ourquiz-cbt-adaptive-secret-2026";
  return createHmac("sha256", secret).update(normalizeOtp(code)).digest("hex");
}

export function generateOtp() {
  const bytes = randomBytes(10);
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
  return `OQ-${chars.slice(0, 5)}-${chars.slice(5)}`;
}

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;
const LOCK_MS = 15 * 60 * 1000;

/** Mengembalikan sisa detik terkunci, atau 0 jika boleh mencoba. */
export async function getOtpLockSeconds(userId: number, now = new Date()) {
  const [row] = await db.select().from(otpAttempts).where(eq(otpAttempts.userId, userId)).limit(1);
  if (row?.lockedUntil && new Date(row.lockedUntil) > now) {
    return Math.ceil((new Date(row.lockedUntil).getTime() - now.getTime()) / 1000);
  }
  return 0;
}

export async function recordOtpFailure(userId: number, now = new Date()) {
  const [row] = await db.select().from(otpAttempts).where(eq(otpAttempts.userId, userId)).limit(1);
  const windowExpired = !row || now.getTime() - new Date(row.windowStartedAt).getTime() > WINDOW_MS;
  const failedCount = windowExpired ? 1 : row.failedCount + 1;
  const windowStartedAt = windowExpired ? now.toISOString() : row.windowStartedAt;
  const lockedUntil = failedCount >= MAX_FAILURES ? new Date(now.getTime() + LOCK_MS).toISOString() : null;

  await db
    .insert(otpAttempts)
    .values({ userId, failedCount, windowStartedAt, lockedUntil })
    .onConflictDoUpdate({ target: otpAttempts.userId, set: { failedCount, windowStartedAt, lockedUntil } });
}

export async function clearOtpFailures(userId: number) {
  await db.delete(otpAttempts).where(eq(otpAttempts.userId, userId));
}
