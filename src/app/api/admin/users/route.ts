import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";
import { db, institutions, users } from "@/lib/db";
import { resolveMembership } from "@/lib/membership";

/** Daftar user + status Premium/Biasa + sumbernya. Admin = semua; institution_admin = hanya institusinya. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "admin" && user.role !== "institution_admin") ||
      (user.role === "institution_admin" && !user.institutionId)) {
    return NextResponse.json({ success: false, error: "Akses ditolak." }, { status: 403 });
  }

  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      institutionId: users.institutionId,
      institutionName: institutions.name,
      premiumUntil: users.premiumUntil,
      createdAt: users.createdAt,
    })
    .from(users)
    .leftJoin(institutions, eq(users.institutionId, institutions.id))
    .where(user.role === "admin" ? undefined : eq(users.institutionId, user.institutionId!))
    .orderBy(desc(users.id));

  const data = await Promise.all(
    rows.map(async (row) => {
      const m = await resolveMembership(row);
      return {
        id: row.id,
        name: row.name,
        email: row.email,
        role: row.role,
        institutionId: row.institutionId,
        institutionName: row.institutionName,
        status: m.isPremium ? "Premium" : "Biasa",
        source: m.source,
        expiresAt: m.premiumExpiresAt,
        createdAt: row.createdAt,
      };
    }),
  );

  return NextResponse.json({ success: true, data });
}
