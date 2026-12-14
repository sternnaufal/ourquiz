import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/session";
import { contracts, db, institutions, users } from "@/lib/db";
import { getActiveContract } from "@/lib/membership";

const bodySchema = z.object({
  institutionId: z.number().int().positive().optional(),
  name: z.string().trim().min(2).max(120).optional(),
  type: z.enum(["institution", "bimbel"]).default("institution"),
  tier: z.enum(["biasa", "premium"]),
  startsAt: z.string().datetime().optional(),
  endsAt: z.string().datetime().nullable().optional(),
  basePrice: z.number().int().min(0).nullable().optional(),
  resalePrice: z.number().int().min(0).nullable().optional(),
});

async function requireStaff() {
  const user = await getCurrentUser();
  return user && user.role === "admin" ? user : null;
}

/** Daftar institusi + kontrak aktif (khusus Startup/admin). */
export async function GET() {
  if (!(await requireStaff())) {
    return NextResponse.json({ success: false, error: "Akses khusus admin OurQuiz." }, { status: 403 });
  }

  const all = await db.select().from(institutions).orderBy(desc(institutions.id));
  const allContracts = await db.select().from(contracts).orderBy(desc(contracts.id));

  const data = await Promise.all(
    all.map(async (inst) => {
      const active = await getActiveContract(inst.id);
      const members = await db.select({ id: users.id }).from(users).where(eq(users.institutionId, inst.id));
      const instContracts = allContracts.filter((c) => c.institutionId === inst.id);
      return {
        ...inst,
        activeTier: active?.tier ?? null,
        contractEndsAt: active?.endsAt ?? null,
        memberCount: members.length,
        contracts: instContracts,
      };
    }),
  );
  return NextResponse.json({ success: true, data });
}

/** Buat institusi baru + kontrak, atau tambah kontrak baru ke institusi yang ada. */
export async function POST(request: Request) {
  if (!(await requireStaff())) {
    return NextResponse.json({ success: false, error: "Akses khusus admin OurQuiz." }, { status: 403 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: "Data kontrak tidak valid." }, { status: 400 });
  }
  const input = parsed.data;

  let institutionId = input.institutionId;
  if (!institutionId) {
    if (!input.name) {
      return NextResponse.json({ success: false, error: "Nama institusi wajib diisi." }, { status: 400 });
    }
    const [inst] = await db.insert(institutions).values({ name: input.name, type: input.type }).returning();
    institutionId = inst.id;
  } else {
    const [exists] = await db.select({ id: institutions.id }).from(institutions).where(eq(institutions.id, institutionId));
    if (!exists) {
      return NextResponse.json({ success: false, error: "Institusi tidak ditemukan." }, { status: 404 });
    }
  }

  const [contract] = await db
    .insert(contracts)
    .values({
      institutionId,
      tier: input.tier,
      startsAt: input.startsAt ?? new Date().toISOString(),
      endsAt: input.endsAt ?? null,
      basePrice: input.basePrice ?? null,
      resalePrice: input.resalePrice ?? null,
    })
    .returning();

  return NextResponse.json({ success: true, data: { institutionId, contract } }, { status: 201 });
}
