import { NextResponse } from "next/server";

/** Dinonaktifkan: premium kini hanya lewat kontrak institusi atau kode OTP (/api/membership/redeem). */
export async function POST() {
  return NextResponse.json(
    { success: false, error: "Upgrade langsung dinonaktifkan. Gunakan kode OTP di halaman Membership." },
    { status: 410 },
  );
}
